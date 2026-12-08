// The public release gate cannot be enabled by an environment variable alone.
import { createHmac } from "node:crypto";
import { randomUUID } from "node:crypto";
export const releaseApproved: boolean = false;
export const publicMode = () =>
  releaseApproved &&
  process.env.VERCEL_ENV === "production" &&
  process.env.HARBOR_RELEASE === "enabled";
export function clientKey(req: Request) {
  const address = req.headers
      .get("x-vercel-forwarded-for")
      ?.split(",")[0]
      .trim(),
    key = process.env.HARBOR_EPHEMERAL_SECRET;
  if (!address || !key) throw Error("Trusted deployment identity unavailable");
  return createHmac("sha256", key)
    .update(new Date().toISOString().slice(0, 10) + "|" + address)
    .digest("hex")
    .slice(0, 24);
}
async function redis(command: unknown[]) {
  const url = new URL(process.env.HARBOR_REDIS_URL ?? "");
  const token = process.env.HARBOR_REDIS_TOKEN;
  if (
    url.protocol !== "https:" ||
    !url.hostname.endsWith(".upstash.io") ||
    !token
  )
    throw Error("Store unavailable");
  const r = await fetch(url, {
    method: "POST",
    redirect: "error",
    cache: "no-store",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(1600),
  });
  if (!r.ok) throw Error("Store unavailable");
  const v = await r.json();
  if (v.error) throw Error("Store rejected request");
  return v.result;
}
const group = "harbor:{portfolio}:";
export async function pageTotal() {
  const [count, since] = await redis([
    "HMGET",
    group + "metric",
    "views",
    "since",
  ]);
  if (
    count === null ||
    !Number.isSafeInteger(Number(count)) ||
    Number(count) < 0 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(since)
  )
    throw Error("Uninitialized metric");
  return { views: Number(count), since };
}
// The launch record must be explicitly initialized once at release. Store loss fails closed.
const eventScript = `
local count=redis.call('HGET',KEYS[1],'views')
if not count or not redis.call('HGET',KEYS[1],'since') or not tonumber(count) or tonumber(count)>=9007199254740991 then return -1 end
if redis.call('EXISTS',KEYS[2])==1 then return 0 end
if tonumber(redis.call('GET',KEYS[3]) or 0)>=15 then return -2 end
redis.call('SET',KEYS[2],1,'EX',300)
redis.call('INCR',KEYS[3]); redis.call('EXPIRE',KEYS[3],90)
redis.call('HINCRBY',KEYS[1],'views',1); return 1`;
export async function recordPage(event: string, client: string) {
  const r = await redis([
    "EVAL",
    eventScript,
    3,
    group + "metric",
    group + "event:" + event,
    group + "reader:" + client + ":" + Math.floor(Date.now() / 60000),
  ]);
  if (Number(r) < 0) throw Error("Metric unavailable");
  return pageTotal();
}
// Reserve the entire two-call worst case before network I/O in the same transaction as quotas.
// Ambiguous billing (timeout, cancellation, provider error) keeps its full reserved charge.
const quotaScript = `
redis.call('ZREMRANGEBYSCORE',KEYS[4],'-inf',ARGV[1])
if redis.call('ZCARD',KEYS[4])>=2 then return 0 end
local caps={1000,50,5};local ttls={2764800,172800,120}
for i=1,3 do if tonumber(redis.call('GET',KEYS[i]) or 0)>=caps[i] then return 0 end end
local spend=tonumber(redis.call('GET',KEYS[5]) or 0)
if spend+tonumber(ARGV[3])>tonumber(ARGV[4]) then return 0 end
for i=1,3 do redis.call('INCR',KEYS[i]);redis.call('EXPIRE',KEYS[i],ttls[i]) end
redis.call('INCRBY',KEYS[5],ARGV[3]);redis.call('EXPIRE',KEYS[5],2764800)
redis.call('ZADD',KEYS[4],ARGV[1]+45000,ARGV[2]);redis.call('EXPIRE',KEYS[4],70);return 1`;
export async function hold(client: string, amount: number, budget: number) {
  const now = Date.now(),
    iso = new Date(now).toISOString(),
    id = iso.slice(0, 7) + ":" + randomUUID();
  const ok = await redis([
    "EVAL",
    quotaScript,
    5,
    group + "month:" + iso.slice(0, 7),
    group + "day:" + iso.slice(0, 10),
    group + "client:" + client + ":" + Math.floor(now / 60000),
    group + "leases",
    group + "cost:" + iso.slice(0, 7),
    now,
    id,
    amount,
    budget,
  ]);
  return ok === 1 ? id : null;
}
export async function finish(id: string, refund: number) {
  await redis([
    "EVAL",
    `if redis.call('ZREM',KEYS[1],ARGV[1])==1 and tonumber(ARGV[2])>0 then redis.call('DECRBY',KEYS[2],ARGV[2]) end;return 1`,
    2,
    group + "leases",
    group + "cost:" + id.slice(0, 7),
    id,
    refund,
  ]);
}
