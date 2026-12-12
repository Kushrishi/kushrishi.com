import {
  publicMode,
  counterMode,
  clientKey,
  pageTotal,
  recordPage,
  hold,
  finish,
} from "./deployment";
import { createHash } from "node:crypto";
import { decodeTopic } from "./retrieval";
import { groundedCompletion, reservation, directEndpoint, type DirectReceipt } from "./gateway";
import { configuredFunding } from "./funding";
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
async function fields(req: Request, topic = false) {
  if (topic) {
    const size = req.headers.get("content-length");
    if (size !== null && (!/^\d+$/.test(size) || Number(size) > 1600)) throw Error("Invalid length");
    if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers.get("content-type") ?? ""))
      throw Error("Invalid topic media type");
    if (req.headers.has("content-encoding") || new URL(req.url).search) throw Error("Invalid encoding or URL");
  }
  if (req.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json")
    throw Error("Expected JSON");
  const reader = req.body?.getReader();
  if (!reader) throw Error("Empty request");
  let text = "",
    bytes = 0;
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: topic });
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
  if (topic && req.headers.has("content-length") && Number(req.headers.get("content-length")) !== bytes)
    throw Error("Length mismatch");
  text += decoder.decode();
  const parsed = JSON.parse(text);
  // Reject duplicate fields, alternate number spellings and other noncanonical encodings.
  if (topic && JSON.stringify(parsed) !== text) throw Error("Invalid topic encoding");
  return parsed;
}
export async function views(req: Request) {
  const live = counterMode() && process.env.HARBOR_COUNT === "enabled";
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
  if (req.method !== "POST") return reply({ mode: "invalid" }, 405);
  if (!eligible(req)) return reply({ mode: "ineligible" }, 403);
  const funding = publicMode() && process.env.HARBOR_AI === "approved-direct"
    ? configuredFunding()
    : undefined;
  const live = !!funding;
  const localGuide = localRuntime(req) && loopback(new URL(req.headers.get("origin")!).hostname);
  if (!localGuide && !live) return reply({ mode: "off" }, 404);
  let match;
  try {
    match = decodeTopic(await fields(req, true));
  } catch {
    return reply({ mode: "invalid" }, 400);
  }
  if (!match) return reply({ mode: "invalid" }, 400);
  const { records, hits, context, intent } = match;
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
      ? funding!.monthCap
      : (process.env.HARBOR_TEST_MONTHLY_NANOUSD ?? 1000000000),
  );
  if (!Number.isSafeInteger(cap) || cap <= 0 || cap > 1000000000000)
    return reply({ mode: "unavailable", ...local }, 503);
  let lease: string | null = null,
    refund = 0;
  try {
    const endpoint = new URL(
      live
        ? directEndpoint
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
    const startedAt = Date.now();
    lease = live
      ? await hold(clientKey(req, startedAt), funding!, startedAt)
      : reserve(
          createHash("sha256")
            .update("private-loopback")
            .digest("hex")
            .slice(0, 12),
          reservation,
          cap,
        );
    if (!lease) return reply({ mode: "quota", ...local }, 429);
    const receipts: DirectReceipt[] = [];
    const generated = await groundedCompletion(
      endpoint,
      live ? process.env.HARBOR_OPENAI_API_KEY : undefined,
      records,
      intent,
      AbortSignal.any([req.signal, AbortSignal.timeout(live ? 20000 : 2200)]),
      live ? (receipt) => {
        if (receipts.some((prior) => prior.id === receipt.id))
          throw Error("Duplicate provider receipt");
        receipts.push(receipt);
      } : undefined,
    );
    if (live && receipts.length !== (generated.claims.length ? 2 : 1))
      throw Error("Incomplete provider receipts");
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
        if (live) await finish(lease);
        else release(lease, refund);
      } catch {
        /* A failed reconciliation keeps the conservative reservation. */
      }
  }
}
