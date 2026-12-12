import { approvedRecords, publicIntent, type RecordEntry } from "./retrieval";

export const gatewayModel = "openai/gpt-6-luna";
export const directModel = "gpt-6-luna";
const gatewayEndpoint = "https://ai-gateway.vercel.sh/v1/chat/completions";
export const directEndpoint = "https://api.openai.com/v1/chat/completions";
// Conservative reviewed reservation, not an observed provider charge. Keep the
// inherited evaluator identity while distinguishing the direct tariff below.
const inputLimit = 4000,
  outputLimit = 500,
  inputRate = 125,
  outputRate = 500,
  requestFee = 100000;
export const reservation =
  2 * (inputLimit * inputRate + outputLimit * outputRate + requestFee);
export const directTariff = Object.freeze({
  reviewedOn: "2026-12-10", inputNanoUsd: inputRate, outputNanoUsd: outputRate,
  requestNanoUsd: 0, inputLimit, outputLimit, maximumCalls: 2,
});
export type Claim = { text: string; href: string; title: string };
export type Receipt = {
  prompt: number;
  completion: number;
  reasoning: number | null;
  chargeCeiling: number;
  fullyMetered: boolean;
};
function readUsage(value: Record<string, unknown>, live: boolean, direct: boolean): Receipt {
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
  const chargeCeiling = p * inputRate + c * outputRate + (direct ? 0 : requestFee);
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
// Shared private evaluator and gated handler receipt hook. Live release stays off.
export type DirectReceipt = Receipt & { id: string; model: string; tier: string };
async function request(
  endpoint: URL,
  token: string | undefined,
  system: string,
  input: object,
  signal: AbortSignal,
  schema: object,
  onReceipt?: (receipt: DirectReceipt) => void,
) {
  // Provider migration candidate only. Production activation and retention approval
  // are separate gates; store:false alone does not establish zero data retention.
  const direct = endpoint.href === directEndpoint;
  const liveEndpoint = direct || endpoint.href === gatewayEndpoint;
  if (liveEndpoint ? !token : token || endpoint.protocol !== "http:" ||
      endpoint.hostname !== "127.0.0.1" || endpoint.username || endpoint.password)
    throw Error("Unapproved provider endpoint or credential");
  const messages = [
    { role: "system", content: system },
    { role: "user", content: JSON.stringify(input) },
  ];
  const body = JSON.stringify({
    model: direct ? directModel : gatewayModel,
    messages,
    max_completion_tokens: outputLimit,
    stream: false,
    response_format: { type: "json_schema", json_schema: {
      name: "portfolio_answer", strict: true, schema,
    } },
    reasoning_effort: "low",
    ...(direct
      ? { store: false, service_tier: "default" }
      : { providerOptions: { gateway: { only: ["openai"], zeroDataRetention: true } } }),
  });
  // A conservative byte envelope with explicit protocol allowance. It is not a
  // tokenizer proof; the real model's usage must qualify before activation.
  if (Buffer.byteLength(body) + 512 > inputLimit)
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
  if (direct ? envelope.model !== directModel || envelope.service_tier !== "default"
    : token && envelope.model !== gatewayModel && envelope.model !== directModel)
    throw Error("Unexpected model or service tier");
  if (!Array.isArray(envelope.choices) || envelope.choices.length !== 1)
    throw Error("Invalid choice count");
  const usage = readUsage(envelope, !!token, direct),
    choice = envelope.choices?.[0];
  // Direct completion receipts contain token usage, not independently reconciled
  // dollar charges. Until live accounting is qualified, keep the whole reservation.
  if (direct) usage.fullyMetered = false;
  if (direct && onReceipt) {
    if (typeof envelope.id !== "string" || !/^[A-Za-z0-9_-]{1,200}$/.test(envelope.id))
      throw Error("Invalid direct receipt identity");
    onReceipt({ ...usage, id: envelope.id, model: directModel, tier: "default" });
  }
  if (
    choice?.finish_reason !== "stop" || choice.message?.refusal ||
    choice.message?.tool_calls || choice.message?.function_call ||
    typeof choice.message?.content !== "string"
  )
    throw Error("Incomplete answer");
  return { json: JSON.parse(choice.message.content), usage };
}
export async function groundedCompletion(
  endpoint: URL,
  token: string | undefined,
  selected: RecordEntry[],
  intent: string,
  signal: AbortSignal,
  onReceipt?: (receipt: DirectReceipt) => void,
) {
  if (!approvedRecords(selected)) throw Error("Unapproved evidence");
  // Keep the selected evidence bounded. Full-topic expansion was previously
  // measured only on fixtures and can overflow after legitimate corpus updates.
  const records = selected;
  let parsedIntent: unknown;
  try { parsedIntent = JSON.parse(intent); } catch { throw Error("Invalid intent"); }
  if (!publicIntent(parsedIntent, records)) throw Error("Invalid intent");
  const plan = parsedIntent as Record<string, unknown>;
  const answerSchema = {
    type: "object", additionalProperties: false, required: ["abstain", "claims"],
    properties: {
      abstain: { type: "boolean" },
      claims: { type: "array", maxItems: 4, items: {
        type: "object", additionalProperties: false, required: ["source", "text"],
        properties: { source: { type: "string", enum: records.map(r => r.id) }, text: { type: "string", maxLength: 630 } },
      } },
    },
  };
  // Send a public, server-generated intent and public passages. Raw visitor text and conversation history stay out.
  const evidence = records.map(({ id, facts }) => ({ id, facts }));
  const first = await request(
    endpoint,
    token,
    "Guide Kush Rishi's public portfolio using only the supplied records and validated intent. Match its depth: accessible explains terms; technical explains methods; evidence states findings and limits. Cover every subject and the requested concept. Keep definitions and illustrative analogies distinct from measured project findings. Preserve numbers, denominators and caveats; do not infer clinical benefit or causes. If unclear or unsupported, abstain. Return JSON {abstain,claims:[{source,text}]}, brief plain text, no links or invented details.",
    { intent: plan, records: evidence },
    signal,
    answerSchema,
    onReceipt,
  );
  const generated = first.json?.claims;
  if (!first.json || Object.keys(first.json).sort().join() !== "abstain,claims" ||
      typeof first.json.abstain !== "boolean") throw Error("Invalid answer shape");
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
  if (first.json.abstain || !Array.isArray(generated) || !generated.length || generated.length > 4)
    throw Error("Invalid claims");
  const claims: Claim[] = [];
  let needsReview = false;
  for (const c of generated) {
    const src = records.find((r) => r.id === c?.source);
    if (
      !src || Object.keys(c).sort().join() !== "source,text" ||
      typeof c.text !== "string" ||
      !c.text.trim() ||
      c.text.length > 630 ||
      /[<>\u0000-\u001f\u007f]|(?:https?:|javascript:|data:)|\]\(/i.test(c.text)
    )
      throw Error("Invalid generated text");
    const digits = (s: string) =>
      s.replaceAll(",", "").replaceAll("−", "-").match(/-?\d+(?:\.\d+)?%?/g) ?? [];
    const allowed = new Set(digits(src.facts.join(" ")));
    if (digits(c.text).some((n) => !allowed.has(n)))
      throw Error("Unverified number");
    if (!src.facts.includes(c.text)) needsReview = true;
    claims.push({ text: c.text, href: src.href, title: src.title });
  }
  if (new Set(claims.map(c => c.href + "\n" + c.text)).size !== claims.length)
    throw Error("Duplicate claims");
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
      "Independently verify claims against their cited records and validated intent. Check entailment, caveats, denominators, reversed comparisons, every subject, requested concept and depth. Reject unsupported causality or clinical benefit, and analogies presented as measured findings. A related fact alone does not answer a concept question. Return JSON {entailed:boolean,relevant:boolean,complete:boolean}; reject uncertain inferences.",
      { intent: plan, records: evidence, claims: generated },
      signal,
      { type: "object", additionalProperties: false, required: ["entailed", "relevant", "complete"],
        properties: { entailed: { type: "boolean" }, relevant: { type: "boolean" }, complete: { type: "boolean" } } },
      onReceipt,
    );
    cost += review.usage.chargeCeiling;
    fullyMetered = fullyMetered && review.usage.fullyMetered;
    if (
      !review.json || Object.keys(review.json).sort().join() !== "complete,entailed,relevant" ||
      review.json?.entailed !== true ||
      review.json?.relevant !== true ||
      review.json?.complete !== true
    )
      throw Error("Answer not supported");
  }
  return { claims, cost: fullyMetered ? cost : reservation };
}
