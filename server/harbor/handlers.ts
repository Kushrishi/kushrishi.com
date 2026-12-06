import {
  publicMode,
  clientKey,
  pageTotal,
  recordPage,
  hold,
  finish,
} from "./deployment";
import { createHash } from "node:crypto";
import { retrieve, type RecordEntry } from "./retrieval";
import { release, reserve, totals, visit } from "./store";
const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
const model = "openai/gpt-5-mini";
const loopback = (s: string) =>
  s === "127.0.0.1" || s === "localhost" || s === "[::1]";
function privateMode(req: Request) {
  return (
    !process.env.VERCEL &&
    !process.env.VERCEL_ENV &&
    process.env.HARBOR_MODE === "local-contract" &&
    loopback(new URL(req.url).hostname)
  );
}
function requestOrigin(req: Request) {
  const origin = req.headers.get("origin") ?? "";
  try {
    const u = new URL(origin);
    if (origin !== u.origin || u.host !== req.headers.get("host")) return false;
    return (
      origin === "https://kushrishi.com" ||
      (process.env.VERCEL_ENV === "preview" &&
        u.protocol === "https:" &&
        [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL].includes(u.host)) ||
      (loopback(u.hostname) && u.protocol === "http:")
    );
  } catch {
    return false;
  }
}
function eligible(req: Request) {
  return (
    requestOrigin(req) &&
    !/prefetch/i.test(
      (req.headers.get("purpose") ?? "") +
        (req.headers.get("sec-purpose") ?? ""),
    ) &&
    !/bot|crawler|spider/i.test(req.headers.get("user-agent") ?? "")
  );
}
async function fields(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    throw Error("Expected JSON");
  const reader = req.body?.getReader();
  if (!reader) throw Error("Empty request");
  let text = "",
    bytes = 0;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 1600) {
      await reader.cancel();
      throw Error("Too large");
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}
export async function views(req: Request) {
  const live = publicMode() && process.env.HARBOR_COUNT === "enabled";
  if (!privateMode(req) && !live) return reply({ mode: "off" });
  try {
    if (req.method === "GET")
      return live
        ? Response.json(
            { mode: "production", ...(await pageTotal()) },
            {
              headers: {
                "Cache-Control": "public, s-maxage=15",
                "X-Robots-Tag": "noindex",
              },
            },
          )
        : reply({ mode: "private-test", ...totals() });
    if (!eligible(req)) return reply({ mode: "ineligible" }, 403);
    let b;
    try {
      b = await fields(req);
    } catch {
      return reply({ mode: "invalid" }, 400);
    }
    if (
      !b ||
      Object.keys(b).sort().join() !== "event,path" ||
      b.path !== "/" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        b.event,
      )
    )
      return reply({ mode: "invalid" }, 400);
    if (live) {
      const ref = new URL(req.headers.get("referer") ?? "about:blank");
      if (ref.origin !== req.headers.get("origin") || ref.pathname !== "/")
        return reply({ mode: "ineligible" }, 403);
      return reply({
        mode: "production",
        ...(await recordPage(b.event, clientKey(req))),
      });
    }
    return reply({ mode: "private-test", ...visit(b.event) });
  } catch {
    return reply({ mode: "unavailable" }, 503);
  }
}
export function validated(value: unknown, sources: RecordEntry[]) {
  if (
    !value ||
    typeof value !== "object" ||
    !("claims" in value) ||
    !Array.isArray(value.claims) ||
    value.claims.length < 1 ||
    value.claims.length > 3
  )
    return null;
  const result = [];
  for (const claim of value.claims) {
    const src = sources.find((s) => s.id === claim?.source);
    if (!src || !src.facts.includes(claim.text)) return null;
    result.push({ text: claim.text, href: src.href, title: src.title });
  }
  return result;
}
// Same one-shot OpenAI-compatible request for a loopback test transport and a future approved gateway.
// Public routing is locked behind the deployment approval gate.
export async function completion(
  endpoint: URL,
  sources: RecordEntry[],
  query: string,
  signal: AbortSignal,
  token?: string,
) {
  const messages = [
    {
      role: "system",
      content:
        "Select relevant verbatim facts from the records. Return JSON {claims:[{source,text}]}. No other material.",
    },
    {
      role: "user",
      content: JSON.stringify({
        records: sources.map((s) => ({ id: s.id, facts: s.facts })),
        question: query,
      }),
    },
  ];
  if (Buffer.byteLength(JSON.stringify(messages)) + 200 > 2500)
    throw Error("Input budget");
  const r = await fetch(endpoint, {
    method: "POST",
    redirect: "error",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify({
      model,
      messages,
      max_completion_tokens: 500,
      stream: false,
      response_format: { type: "json_object" },
    }),
    signal,
  });
  if (!r.ok) throw Error("Provider unavailable");
  const reader = r.body?.getReader();
  if (!reader) throw Error("No response");
  const blocks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 12000) {
      await reader.cancel();
      throw Error("Response budget");
    }
    blocks.push(value);
  }
  const data = JSON.parse(Buffer.concat(blocks).toString());
  return validated(JSON.parse(data.choices[0].message.content), sources);
}
export async function ask(req: Request) {
  if (!eligible(req)) return reply({ mode: "ineligible" }, 403);
  let b;
  try {
    b = await fields(req);
  } catch {
    return reply({ mode: "invalid" }, 400);
  }
  if (
    !b ||
    Object.keys(b).join() !== "query" ||
    typeof b.query !== "string" ||
    !b.query.trim() ||
    b.query.length > 320
  )
    return reply({ mode: "invalid" }, 400);
  const sources = retrieve(b.query);
  if (!sources.length) return reply({ mode: "no-match" });
  const hits = sources.map(({ title, href, facts }) => ({
    title,
    href,
    text: facts.join(" "),
  }));
  const live =
    publicMode() &&
    process.env.HARBOR_AI === "approved-free-only" &&
    !!process.env.HARBOR_GATEWAY_TOKEN;
  if (!live && (!privateMode(req) || !process.env.HARBOR_TEST_PROVIDER))
    return reply({ mode: "local-sources", hits });
  let lease: string | null = null;
  try {
    const endpoint = new URL(
      live
        ? "https://ai-gateway.vercel.sh/v1/chat/completions"
        : process.env.HARBOR_TEST_PROVIDER!,
    );
    if (
      !live &&
      (endpoint.protocol !== "http:" ||
        endpoint.hostname !== "127.0.0.1" ||
        endpoint.username ||
        endpoint.password)
    )
      throw Error("Local transport required");
    // The entire private harness shares a client limit; never trust a forwarded IP header.
    lease = live
      ? await hold(clientKey(req))
      : reserve(
          createHash("sha256")
            .update("private-loopback")
            .digest("hex")
            .slice(0, 12),
        );
    if (!lease) return reply({ mode: "quota", hits }, 429);
    const claims = await completion(
      endpoint,
      sources,
      b.query,
      AbortSignal.any([req.signal, AbortSignal.timeout(2200)]),
      live ? process.env.HARBOR_GATEWAY_TOKEN : undefined,
    );
    if (!claims) throw Error("Ungrounded result");
    return reply({
      mode: live ? "grounded-guide" : "contract-test",
      claims,
      hits,
    });
  } catch {
    return reply({ mode: "unavailable", hits }, 503);
  } finally {
    if (lease) {
      try {
        if (live) await finish(lease);
        else release(lease);
      } catch {
        /* Leases independently expire. */
      }
    }
  }
}
