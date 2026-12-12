// The public release gate cannot be enabled by an environment variable alone.
import { createHmac } from "node:crypto";
import { randomUUID } from "node:crypto";
import { isIP } from "node:net";
import { approvedFunding, type QualifiedFunding } from "./funding";
// Acceptance is separate from evaluated source, so activation cannot invalidate
// the source digest. The shipped acceptance record is null; inference additionally
// requires the complete validated funding record in the handler.
export const releaseApproved: boolean = approvedFunding?.publicReleaseApproved === true;
export const publicMode = () =>
  releaseApproved &&
  process.env.VERCEL_ENV === "production" &&
  process.env.HARBOR_RELEASE === "enabled";
// Assistant acceptance does not authorize the independent visit counter.
export const counterReleaseApproved: boolean = false;
export const counterMode = () =>
  counterReleaseApproved &&
  process.env.VERCEL_ENV === "production" &&
  process.env.HARBOR_RELEASE === "enabled";
export function clientKey(req: Request, now = Date.now()) {
  const address = req.headers
      .get("x-vercel-forwarded-for")
      ?.split(",")[0]
      .trim(),
    key = process.env.HARBOR_EPHEMERAL_SECRET;
  if (!address || !isIP(address) || !key || key.length < 32 ||
      !Number.isSafeInteger(now) || now < 0)
    throw Error("Trusted deployment identity unavailable");
  return createHmac("sha256", key)
    .update(new Date(now).toISOString().slice(0, 10) + "|" + address)
    .digest("hex")
    .slice(0, 24);
}
async function redis(command: unknown[]) {
  const url = new URL(process.env.HARBOR_REDIS_URL ?? "");
  const token = process.env.HARBOR_REDIS_TOKEN;
  if (
    url.protocol !== "https:" ||
    !url.hostname.endsWith(".upstash.io") ||
    url.username || url.password || url.search || url.hash || url.port ||
    url.pathname !== "/" || !token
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
  const reader = r.body?.getReader();
  if (!reader) throw Error("Store unavailable");
  const parts: Uint8Array[] = [];
  let bytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 8192) {
      await reader.cancel();
      throw Error("Store response too large");
    }
    parts.push(value);
  }
  const v = JSON.parse(Buffer.concat(parts).toString("utf8"));
  if (!v || typeof v !== "object" || v.error || !("result" in v))
    throw Error("Store rejected request");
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
// This ledger must be explicitly provisioned from the accepted funding record.
// It never expires or initializes itself. Expired leases release concurrency only;
// every attempted provider turn keeps its entire conservative reservation.
export const quotaScript = `
local function integer(value, low, high)
  local n=tonumber(value)
  if not n or n~=math.floor(n) or n<low or n>high then return nil end
  return n
end
local cycle,approval,model,corpus=ARGV[1],ARGV[2],ARGV[3],ARGV[4]
local amount=integer(ARGV[5],1,1700000)
local cycleCap=integer(ARGV[6],1,3000000000)
local monthCap=integer(ARGV[7],1,250000000)
local month,day=ARGV[8],ARGV[9]
local now=integer(ARGV[10],0,9007199254740991)
local lease=ARGV[11]
local expires=integer(ARGV[12],0,9007199254740991)
if not cycle or cycle=='' or not approval or not model or not corpus or not amount or not cycleCap or not monthCap or monthCap>cycleCap or amount>monthCap or not now or not expires or now>=expires or not lease or lease=='' then return -1 end
if not month or not month:match('^%d%d%d%d%-%d%d$') or not day or not day:match('^%d%d%d%d%-%d%d%-%d%d$') or day:sub(1,7)~=month then return -1 end
if redis.call('TTL',KEYS[1])~=-1 then return -1 end
local v=redis.call('HMGET',KEYS[1],'cycle','approval','model','corpus','amount','cycle_cap','month_cap','expires_ms','reserved','month','month_reserved','day','day_turns')
if v[1]~=cycle or v[2]~=approval or v[3]~=model or v[4]~=corpus or tonumber(v[5])~=amount or tonumber(v[6])~=cycleCap or tonumber(v[7])~=monthCap or tonumber(v[8])~=expires then return -1 end
local reserved=integer(v[9],0,cycleCap)
local monthly=integer(v[11],0,monthCap)
local daily=integer(v[13],0,50)
if not reserved or not monthly or not daily or type(v[10])~='string' or not v[10]:match('^%d%d%d%d%-%d%d$') or type(v[12])~='string' or not v[12]:match('^%d%d%d%d%-%d%d%-%d%d$') or v[12]:sub(1,7)~=v[10] or monthly>reserved or month<v[10] or day<v[12] then return -1 end
if month>v[10] then monthly=0 end
if day>v[12] then daily=0 end
local visitor=integer(redis.call('GET',KEYS[2]) or 0,0,5)
if not visitor then return -1 end
if reserved+amount>cycleCap or monthly+amount>monthCap or daily>=50 or visitor>=5 then return 0 end
redis.call('ZREMRANGEBYSCORE',KEYS[3],'-inf',now)
if redis.call('ZCARD',KEYS[3])>=2 or redis.call('ZSCORE',KEYS[3],lease) then return 0 end
redis.call('HSET',KEYS[1],'reserved',reserved+amount,'month',month,'month_reserved',monthly+amount,'day',day,'day_turns',daily+1)
redis.call('INCR',KEYS[2]);redis.call('EXPIRE',KEYS[2],172800)
redis.call('ZADD',KEYS[3],now+45000,lease)
return 1`;

export async function hold(client: string, funding: QualifiedFunding, now = Date.now()) {
  if (!/^[a-f0-9]{24}$/.test(client) || !Number.isSafeInteger(now) || now >= funding.expiresMs)
    throw Error("Funding unavailable");
  const iso = new Date(now).toISOString(), id = randomUUID();
  const ok = await redis([
    "EVAL", quotaScript, 3,
    group + "funding:" + funding.cycle,
    group + "client-day:" + iso.slice(0, 10) + ":" + client,
    group + "assistant-leases",
    funding.cycle, funding.approvalSha256, funding.model, funding.corpusSha256,
    funding.reservation, funding.cycleCap, funding.monthCap,
    iso.slice(0, 7), iso.slice(0, 10), now, id, funding.expiresMs,
  ]);
  if (ok !== 0 && ok !== 1) throw Error("Funding ledger unavailable");
  return ok === 1 ? id : null;
}

export async function finish(id: string) {
  if (!/^[a-f0-9-]{36}$/.test(id)) throw Error("Invalid lease");
  const result = await redis(["ZREM", group + "assistant-leases", id]);
  if (result !== 0 && result !== 1) throw Error("Lease release unavailable");
}
