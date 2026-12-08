import {
  publicMode,
  clientKey,
  pageTotal,
  recordPage,
  hold,
  finish,
} from "./deployment";
import { createHash } from "node:crypto";
import { findAnswer, validContext } from "./retrieval";
import { groundedCompletion, reservation } from "./gateway";
import { release, reserve, totals, visit } from "./store";
const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });

const loopback = (s: string) =>
  s === "127.0.0.1" || s === "localhost" || s === "[::1]";
function localRuntime(req: Request) {
  return (
    !process.env.VERCEL &&
    !process.env.VERCEL_ENV &&
    loopback(new URL(req.url).hostname)
  );
}
function privateMode(req: Request) {
  return localRuntime(req) && process.env.HARBOR_MODE === "local-contract";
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
        [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL].includes(
          u.host,
        )) ||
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
const noAnswer = {
  mode: "no-match",
  answer: "I couldn’t find that in Kush’s public portfolio.",
  claims: [],
  context: [],
  hits: [],
};
export async function ask(req: Request) {
  if (!eligible(req)) return reply({ mode: "ineligible" }, 403);
  const live =
    publicMode() &&
    process.env.HARBOR_AI === "approved-free-only" &&
    process.env.OBSERVATORY_GATEWAY_APPROVED === "1" &&
    !!process.env.AI_GATEWAY_API_KEY;
  const localGuide = localRuntime(req) && loopback(new URL(req.headers.get("origin")!).hostname);
  if (!localGuide && !live) return reply({ mode: "off" }, 404);
  let b;
  try {
    b = await fields(req);
  } catch {
    return reply({ mode: "invalid" }, 400);
  }
  if (
    !b ||
    typeof b !== "object" ||
    Object.keys(b).some((k) => !["query", "context"].includes(k)) ||
    typeof b.query !== "string" ||
    !b.query.trim() ||
    b.query.length > 320 ||
    ("context" in b && !validContext(b.context))
  )
    return reply({ mode: "invalid" }, 400);
  const { records, hits, context, intent } = findAnswer(b.query, b.context);
  if (!records.length) return reply(noAnswer);
  const claims = records.flatMap((s) =>
    s.facts.map((text) => ({ title: s.title, href: s.href, text })),
  );
  const local = {
    hits,
    context,
    claims,
    answer: claims.map((c) => c.text).join(" "),
  };
  if (!live && (!privateMode(req) || !process.env.HARBOR_TEST_PROVIDER))
    return reply({ mode: "local-sources", ...local });
  const cap = Number(
    live
      ? process.env.OBSERVATORY_MONTHLY_NANOUSD
      : (process.env.HARBOR_TEST_MONTHLY_NANOUSD ?? 1000000000),
  );
  if (!Number.isSafeInteger(cap) || cap <= 0 || cap > 1000000000000)
    return reply({ mode: "unavailable", ...local }, 503);
  let lease: string | null = null,
    refund = 0;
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
      throw Error("Local fixture required");
    lease = live
      ? await hold(clientKey(req), reservation, cap)
      : reserve(
          createHash("sha256")
            .update("private-loopback")
            .digest("hex")
            .slice(0, 12),
          reservation,
          cap,
        );
    if (!lease) return reply({ mode: "quota", ...local }, 429);
    const generated = await groundedCompletion(
      endpoint,
      live ? process.env.AI_GATEWAY_API_KEY : undefined,
      records,
      intent,
      AbortSignal.any([req.signal, AbortSignal.timeout(live ? 20000 : 2200)]),
    );
    refund = reservation - generated.cost;
    if (!generated.claims.length) return reply(noAnswer);
    return reply({
      ...local,
      mode: live ? "grounded-guide" : "contract-test",
      claims: generated.claims,
      answer: generated.claims.map((c) => c.text).join(" "),
    });
  } catch {
    return reply({ mode: "unavailable", ...local }, 503);
  } finally {
    if (lease)
      try {
        if (live) await finish(lease, refund);
        else release(lease, refund);
      } catch {
        /* A failed reconciliation keeps the conservative reservation. */
      }
  }
}
