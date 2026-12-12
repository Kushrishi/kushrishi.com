'use strict';

// A manager-reviewed receipt binds the documented retention policy, effective
// account controls and browser audit to this release. No environment opt-out.
function standardPublicRetention(privacy, source, corpus, model, endpoint) {
  const receipt = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value) && !/^0+$/.test(value);
  return !!privacy && privacy.policy === 'standard-public-topics-v1' &&
    receipt(source) && receipt(corpus) && privacy.sourceSha256 === source && privacy.corpusSha256 === corpus &&
    model === 'gpt-6-luna' && privacy.model === model &&
    endpoint === 'https://api.openai.com/v1/chat/completions' && privacy.endpoint === endpoint &&
    privacy.dataSharingOff === true && privacy.accountControlsVerified === true &&
    privacy.projectAndKeyHardLimitsVerified === true &&
    [privacy.receiptSha256, privacy.ownerConsentSha256, privacy.browserAuditSha256,
      privacy.accountSettingsSha256].every(receipt);
}
module.exports = { standardPublicRetention };
