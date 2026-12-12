import { createHash } from "node:crypto";
import { standardPublicRetention } from "./retention.cjs";
import corpus from "./sources.json";
import sourceIdentity from "./source-identity.json";
import approvalRecord from "./funding-approval.json";
import { directEndpoint, directModel, reservation } from "./gateway";

export const frozenHoldoutSha256 =
  "cf0177bd84acf24f51ae4ab96f90ab8b80efdeb9f14461e0fb24bb312b685ff5";
export const corpusSha256 = createHash("sha256")
  .update(JSON.stringify(corpus))
  .digest("hex");

// This is an acceptance record, not proof that an account has a particular policy.
// Populate it only from separately reviewed receipts after live qualification.
export type FundingApproval = {
  version: 1;
  publicReleaseApproved: boolean;
  cycle: string;
  expiresAt: string;
  model: string;
  endpoint: string;
  corpusSha256: string;
  sourceSha256: string;
  reservation: number;
  cycleCap: number;
  monthCap: number;
  keySha256: string;
  privacy: { policy: "verified-zdr"; receiptSha256: string } | {
    policy: "standard-public-topics-v1"; receiptSha256: string; sourceSha256: string;
    corpusSha256: string; model: string; endpoint: string; dataSharingOff: true;
    accountControlsVerified: true; projectAndKeyHardLimitsVerified: true;
    ownerConsentSha256: string; browserAuditSha256: string; accountSettingsSha256: string;
  };
  funding: { availableNanoUsd: number; autoRecharge: false; receiptSha256: string };
  canary: { usageReconciled: true; accepted: true; receiptSha256: string };
  evaluation: {
    holdoutSha256: string;
    sourceSha256: string;
    corpusSha256: string;
    total: 105;
    correct: number;
    criticalErrors: 0;
    receiptSha256: string;
  };
  deployment: { redisQualified: true; loggingReviewed: true; receiptSha256: string };
};

// No environment variable can supply or bypass this missing acceptance. The
// separate acceptance file is excluded from the source identity to avoid a
// circular digest; it is validated independently by this module and the build.
export const approvedFunding = approvalRecord as FundingApproval | null;
const digest = (value: unknown): value is string =>
  typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const positiveInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0;

export type QualifiedFunding = {
  cycle: string;
  expiresMs: number;
  model: string;
  corpusSha256: string;
  approvalSha256: string;
  reservation: number;
  cycleCap: number;
  monthCap: number;
};

export function fundingReadiness(
  approval: FundingApproval | null,
  key: string | undefined,
  now = Date.now(),
): { ready: boolean; missing: string[]; funding?: QualifiedFunding } {
  if (!approval || typeof approval !== "object" || Array.isArray(approval)) return {
    ready: false,
    missing: [
      "manager-acceptance", "account-retention", "api-funding",
      "dedicated-key", "live-canary", "frozen-evaluation", "hosted-ledger",
      "public-release-acceptance",
    ],
  };
  const missing: string[] = [];
  if (approval.publicReleaseApproved !== true) missing.push("public-release-acceptance");
  const expiresMs = Date.parse(approval.expiresAt);
  if (approval.version !== 1 || !/^[A-Za-z0-9_-]{8,80}$/.test(approval.cycle) ||
      !Number.isSafeInteger(now) || now < 0 || !Number.isFinite(expiresMs) || now >= expiresMs)
    missing.push("current-approval");
  if (approval.model !== directModel || approval.endpoint !== directEndpoint ||
      approval.reservation !== reservation || approval.corpusSha256 !== corpusSha256 ||
      sourceIdentity.status !== "frozen" || !digest(sourceIdentity.sha256) ||
      /^0+$/.test(sourceIdentity.sha256) || approval.sourceSha256 !== sourceIdentity.sha256)
    missing.push("source-and-provider-binding");
  if (!(approval.privacy?.policy === "verified-zdr" && digest(approval.privacy.receiptSha256)) &&
      !standardPublicRetention(approval.privacy, approval.sourceSha256, corpusSha256, directModel, directEndpoint)) missing.push("account-retention");
  if (!positiveInteger(approval.cycleCap) || approval.cycleCap > 3_000_000_000 ||
      !positiveInteger(approval.monthCap) || approval.monthCap > 250_000_000 ||
      approval.monthCap > approval.cycleCap || approval.monthCap < reservation ||
      !positiveInteger(approval.funding?.availableNanoUsd) ||
      approval.funding.availableNanoUsd < approval.cycleCap ||
      approval.funding.autoRecharge !== false || !digest(approval.funding.receiptSha256))
    missing.push("api-funding");
  if (!key || !digest(approval.keySha256) ||
      createHash("sha256").update(key).digest("hex") !== approval.keySha256)
    missing.push("dedicated-key");
  if (approval.canary?.usageReconciled !== true || approval.canary?.accepted !== true ||
      !digest(approval.canary?.receiptSha256)) missing.push("live-canary");
  const evaluation = approval.evaluation;
  if (!evaluation || evaluation.holdoutSha256 !== frozenHoldoutSha256 ||
      evaluation.sourceSha256 !== approval.sourceSha256 || evaluation.corpusSha256 !== corpusSha256 ||
      evaluation.total !== 105 || !Number.isSafeInteger(evaluation.correct) ||
      evaluation.correct < 100 || evaluation.correct > 105 || evaluation.criticalErrors !== 0 ||
      !digest(evaluation.receiptSha256)) missing.push("frozen-evaluation");
  if (approval.deployment?.redisQualified !== true || approval.deployment?.loggingReviewed !== true ||
      !digest(approval.deployment?.receiptSha256)) missing.push("hosted-ledger");
  if (missing.length) return { ready: false, missing };
  return {
    ready: true,
    missing,
    funding: {
      cycle: approval.cycle, expiresMs, model: approval.model,
      corpusSha256, approvalSha256: createHash("sha256").update(JSON.stringify(approval)).digest("hex"),
      reservation, cycleCap: approval.cycleCap, monthCap: approval.monthCap,
    },
  };
}

export function configuredFunding() {
  return fundingReadiness(approvedFunding, process.env.HARBOR_OPENAI_API_KEY).funding;
}
