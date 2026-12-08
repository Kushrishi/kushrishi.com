import type { RecordEntry } from "./retrieval";

export const gatewayModel = "openai/gpt-6-luna";
// Short-context ceiling: nano-US dollars per token. Cache writes cost more than uncached input.
// 4,000 input tokens (bounded UTF-8 payload plus framing), 500 total output incl. reasoning,
// plus 100,000 nano-USD for team-wide ZDR on each of at most two provider requests.
const inputLimit = 4000,
  outputLimit = 500,
  inputRate = 125,
  outputRate = 500,
  requestFee = 100000;
export const reservation =
  2 * (inputLimit * inputRate + outputLimit * outputRate + requestFee);
export type Claim = { text: string; href: string; title: string };
export type Receipt = {
  prompt: number;
  completion: number;
  reasoning: number | null;
  chargeCeiling: number;
  fullyMetered: boolean;
};
function readUsage(value: Record<string, unknown>, live: boolean): Receipt {
  const u = value.usage as
    | {
        prompt_tokens?: number;
        completion_tokens?: number;
        total_tokens?: number;
        completion_tokens_details?: { reasoning_tokens?: number };
        cost?: number;
      }
    | undefined;
  if (!u) throw Error("Missing metering");
  const p = u.prompt_tokens,
    c = u.completion_tokens,
    r = u.completion_tokens_details?.reasoning_tokens;
  if (
    typeof p !== "number" ||
    typeof c !== "number" ||
    ![p, c, u.total_tokens].every(Number.isSafeInteger) ||
    p < 0 ||
    p > inputLimit ||
    c < 0 ||
    c > outputLimit ||
    u.total_tokens !== p + c ||
    (r !== undefined && (!Number.isSafeInteger(r) || r < 0 || r > c))
  )
    throw Error("Unverifiable token total");
  const chargeCeiling = p * inputRate + c * outputRate + requestFee;
  if (
    live &&
    u.cost !== undefined &&
    (!Number.isFinite(u.cost) ||
      u.cost < 0 ||
      Math.ceil(u.cost * 1e9) > chargeCeiling)
  )
    throw Error("Unverifiable gateway charge");
  return {
    prompt: p,
    completion: c,
    reasoning: r ?? null,
    chargeCeiling,
    fullyMetered: !live || u.cost !== undefined,
  };
}
async function request(
  endpoint: URL,
  token: string | undefined,
  system: string,
  input: object,
  signal: AbortSignal,
) {
  const messages = [
    { role: "system", content: system },
    { role: "user", content: JSON.stringify(input) },
  ];
  const body = JSON.stringify({
    model: gatewayModel,
    messages,
    max_completion_tokens: outputLimit,
    stream: false,
    response_format: { type: "json_object" },
    reasoning_effort: "low",
    providerOptions: { gateway: { only: ["openai"], zeroDataRetention: true } },
  });
  if (Buffer.byteLength(body) + 256 > inputLimit)
    throw Error("Prompt exceeds reserved input");
  const response = await fetch(endpoint, {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    signal,
    headers: {
      "content-type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body,
  });
  if (!response.ok) throw Error("Gateway unavailable");
  const reader = response.body?.getReader();
  if (!reader) throw Error("Empty envelope");
  const parts = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 12000) {
      await reader.cancel();
      throw Error("Response too large");
    }
    parts.push(value);
  }
  const envelope = JSON.parse(Buffer.concat(parts).toString());
  if (
    token &&
    envelope.model !== gatewayModel &&
    envelope.model !== "gpt-6-luna"
  )
    throw Error("Unexpected model");
  const usage = readUsage(envelope, !!token),
    choice = envelope.choices?.[0];
  if (
    choice?.finish_reason !== "stop" ||
    typeof choice.message?.content !== "string"
  )
    throw Error("Incomplete answer");
  return { json: JSON.parse(choice.message.content), usage };
}
export async function groundedCompletion(
  endpoint: URL,
  token: string | undefined,
  records: RecordEntry[],
  intent: string,
  signal: AbortSignal,
) {
  // Send a public, server-generated intent and public passages. Raw visitor text and conversation history stay out.
  const evidence = records.map(({ id, facts }) => ({ id, facts }));
  const first = await request(
    endpoint,
    token,
    "You are the guide to Kush Rishi’s public portfolio. Answer the supplied intent in concise third-person English. Use only these records. Preserve numerical denominators, units and limitations. Interpret the requested concepts and question type independently of the candidate passages. If the request is unclear or the evidence cannot answer it, return {abstain:true,claims:[]}. Cover each requested subject. Return JSON {claims:[{source,text}]} with one sentence or brief passage per subject. Use no links, markdown or invented details.",
    { intent, records: evidence },
    signal,
  );
  const generated = first.json?.claims;
  if (
    first.json?.abstain === true &&
    Array.isArray(generated) &&
    !generated.length
  ) {
    return {
      claims: [] as Claim[],
      cost: first.usage.fullyMetered ? first.usage.chargeCeiling : reservation,
    };
  }
  if (!Array.isArray(generated) || !generated.length || generated.length > 4)
    throw Error("Invalid claims");
  const claims: Claim[] = [];
  let needsReview = false;
  for (const c of generated) {
    const src = records.find((r) => r.id === c?.source);
    if (
      !src ||
      typeof c.text !== "string" ||
      !c.text.trim() ||
      c.text.length > 630 ||
      /[<>]|https?:\/\//i.test(c.text)
    )
      throw Error("Invalid generated text");
    const digits = (s: string) =>
      s.replaceAll(",", "").match(/\d+(?:\.\d+)?%?/g) ?? [];
    const allowed = new Set(digits(src.facts.join(" ")));
    if (digits(c.text).some((n) => !allowed.has(n)))
      throw Error("Unverified number");
    if (!src.facts.includes(c.text)) needsReview = true;
    claims.push({ text: c.text, href: src.href, title: src.title });
  }
  if (records.some((s) => !claims.some((c) => c.href === s.href)))
    throw Error("Missing subject");
  // A true statement can still answer the wrong question. Verify every live answer.
  const exact = records.every((s) =>
    s.facts.every((f) => claims.some((c) => c.href === s.href && c.text === f)),
  );
  let cost = first.usage.chargeCeiling,
    fullyMetered = first.usage.fullyMetered;
  if (token || needsReview || !exact) {
    const review = await request(
      endpoint,
      token,
      "Independently verify each proposed claim using only its cited record and the supplied intent. Inspect entailment, omitted qualifications, reversed comparisons, coverage of every subject, and whether the answer directly addresses the question. Return JSON {entailed:boolean,relevant:boolean,complete:boolean}. Reject uncertain inferences and unmentioned details.",
      { intent, records: evidence, claims: generated },
      signal,
    );
    cost += review.usage.chargeCeiling;
    fullyMetered = fullyMetered && review.usage.fullyMetered;
    if (
      review.json?.entailed !== true ||
      review.json?.relevant !== true ||
      review.json?.complete !== true
    )
      throw Error("Answer not supported");
  }
  return { claims, cost: fullyMetered ? cost : reservation };
}
