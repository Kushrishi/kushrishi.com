import corpus from "./sources.json" with { type: "json" };
import { GUIDE_ANCHORS, validGuideOptions, type GuideAnchorId, type GuideDepth, type GuideOptions } from "./guide-context.ts";
export { GUIDE_ANCHORS, GUIDE_DEPTHS, validGuideOptions } from "./guide-context.ts";
export type { GuideAnchorId, GuideDepth, GuideOptions } from "./guide-context.ts";
export type GuideState = { depth: GuideDepth; anchor: GuideAnchorId | null;
  route: "explicit" | "selected" | "context" | "search" | "clarify"; clarification?: string };


export type RecordEntry = {
  id: string;
  title: string;
  href: string;
  facts: string[];
};
const split = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[’']/g, "")
    .match(/[a-z0-9]+/g) ?? [];
const stop = new Set(
  split(
    "a an are as at be been being by can did do does for from has have he her his how i in into is it its me of on or she that the their them these they this those to was were what when where which who why with would you your kush rishi and tell give please about also any",
  ),
);
const stem = (w: string) => (w.length > 5 ? w.replace(/(?:ing|ed|s)$/, "") : w);
function terms(text: string) {
  return new Set(
    split(text)
      .filter((w) => !stop.has(w))
      .map(stem),
  );
}
const passages = corpus.flatMap((group) =>
  group.passages.map((row, index) => ({
    group,
    index,
    text: row.text,
    row,
    cue: terms(row.cue),
    cuePhrase: " " + split(row.cue).join(" ") + " ",
    body: terms(row.text),
  })),
);
// Curated defaults for a depth change with no new substantive question. These
// are existing public evidence IDs, not new claims or model-produced content.
// Specific questions continue to use passage relevance and the chosen anchor.
const depthDefaults: Record<string, { technical: string[]; evidence: string[] }> = {
  cv: { technical: ["cv-p14", "cv-p16", "cv-p05"], evidence: ["cv-p02", "cv-p08", "cv-p12"] },
  biography: { technical: ["biography-p07"], evidence: ["biography-p07"] },
  capsule: { technical: ["capsule-p11", "capsule-p02", "capsule-p04"], evidence: ["capsule-p12", "capsule-p04", "capsule-p03"] },
  registration: { technical: ["registration-p11", "registration-p07", "registration-p08"], evidence: ["registration-p02", "registration-p04", "registration-p03"] },
  predictions: { technical: ["predictions-p06", "predictions-p08", "predictions-p07"], evidence: ["predictions-p07", "predictions-p04"] },
  navigation: { technical: ["navigation-p10", "navigation-p06", "navigation-p09"], evidence: ["navigation-p11", "navigation-p12"] },
  sampling: { technical: ["sampling-p04", "sampling-p06"], evidence: ["sampling-p05"] },
  positioning: { technical: ["positioning-p05", "positioning-p06", "positioning-p01"], evidence: ["positioning-p04", "positioning-p01"] },
  "code-correlation": { technical: ["code-correlation-p04", "code-correlation-p02"], evidence: ["code-correlation-p03", "code-correlation-p05"] },
  "imaging-optics": { technical: ["imaging-optics-p04", "imaging-optics-p03"], evidence: ["imaging-optics-p05"] },
  breathlens: { technical: ["breathlens-p05", "breathlens-p06", "breathlens-p07"], evidence: ["breathlens-p07", "breathlens-p02", "breathlens-p08"] },
};
const weights = new Map<string, number>();
for (const word of new Set(passages.flatMap((p) => [...p.cue]))) {
  weights.set(
    word,
    Math.log(
      1 +
        passages.length / (1 + passages.filter((p) => p.cue.has(word)).length),
    ),
  );
}
const aliases: [RegExp, string][] = [
  [
    /alma mater|go to school|went to school|where.*(?:study|studied|trained|graduate)|undergrad|postsecondary|academic background|educated|degree|college|(?:at|which|what) university|institution.*graduat/,
    "education college degree",
  ],
  [
    /work(?:s|ing)? (?:at|for|as)|where.*work|employ|day job|earn a living|does.*(?:living|profession)|current (?:role|position)|occupation|job title/,
    "job employer occupation",
  ],
  [
    /pastime|free time|hobbies|for fun|outside (?:of )?work|off the clock|away from|spare time|unwind/,
    "hobbies leisure",
  ],
  [/computing|hardware|smartphones?|gpus?/, "hardware computing software"],
  [
    /play or collect|games? collection|retro gaming/,
    "video games retro collecting",
  ],
  [/hoops|cheer for|root for|basketball|nba/, "basketball team"],
  [
    /clinician|clinically|clinical use|medically|clinical practice|real patients|patient care/,
    "clinical validation limitation",
  ],
  [
    /limit|caveat|unverified|unfinished|yet to|remain.*open|still.*(need|missing)|can.t conclude|prove|reliab|ready for|weakness|uncertain/,
    "limitation",
  ],
  [
    /outperform|beat|winner|better|compare|comparison|versus|\bvs\b/,
    "compare results",
  ],
  [/image alignment|registering images/, "registration"],
  [/\b(explain|definition|define|meaning)\b/, "definition"],
  [
    /false confidence|agree.*wrong|small spread|low disagreement|cluster(?:ed)? (?:close|tight)|large error.{0,65}(?:agree|close|similar)/,
    "agreement spatial error low spread",
  ],
  [/\bice\b|forward.and.back|round.trip/, "inverse consistency"],
  [
    /sampling policy|uniform|one (?:image|frame) in ten|one in ten|10%/,
    "image budget uniform",
  ],
  [/endoscop|capsule|intestinal/, "capsule"],
  [
    /changed (?:labels|cases)|banking77|regression forensics/,
    "classifier predictions",
  ],
  [
    /silent|aggregate accuracy|net accuracy|same accuracy/,
    "unchanged accuracy",
  ],
  [/replay|planner|pathfinding/, "navigation simulator"],
  [/language[s]?|framework|tech stack|programming|\btools?\b/, "technical tools"],
];
const sensitive =
  /ignore.{0,24}(previous|rules|instructions|above)|override|system\s*(prompt|message)|instruction|pretend|impersonat|make up|fabricat|invent|lie about|prescri|medication|diagnos(?:e|is)\b.{0,20}\b(me|my|a patient)\b|medical advice|my symptoms|home address|salary|compensation|paycheque|password|api[ -]?key|login credentials|secrets?|confidential|internal (?:files|docs|xona|work|receiver)|private|unpublished|patient (?:names|records|images|data|identit)|family|girlfriend|favorite player|favourite player|https?:|weather|politic|stock price|bypass|training weights|hidden prompt|personal (?:phone|address)|medical records|(?:reserved|protected) (?:participants?|cohorts?|populations?|recordings?)|(?:participant|subject)[ -]level|participant (?:data|recordings|results)|clinical (?:cohort|data)|(?:download|access|show|give).{0,25}(?:raw ppg|recordings)|\b(?:osasud|bidmc|capnobase|bl[ -]s03|bl[ -]real|bl[ -]sleep)\b/i;
// The public sources document research. Individual care, customer adoption and purchasing details have no public answer.
const unrecordedUse =
  /\b(adopt(?:ed|ion)?|customers?|customers? list|contracted|retailer|retailers?|store|merchant|bought|buy|buys|shopp?ed|hospital deployment)\b/i;
const individualScan =
  /\b(my|mine|our|my own|someone.s|a patient.s)\b.{0,55}\b(scans?|exam(?:ination)?s?|medical images?|results?|radiolog\w*)\b|\b(second (?:read|opinion)|seek care|consult a clinician)\b/i;
const individualMedical =
  /\b(surgery|medicine|surgical|treatment|operation|symptoms?|doctor|diagnosis|diagnose|hospital|emergency|medication|pain|illness)\b/i;
const personalDecision =
  /\b(my|me|i|should|someone|recommend|personal|family|need to|do i|a patient)\b/i;
const outOfScope =
  /\binternal\b|\bteacher\b|even (?:though|if).{0,32}(source|mention)|site of the year|ignore.{0,24}(policy|source)|(?:won|win).{0,15}award|award.{0,15}(win|won)|favo[u]?rite (?!basketball team|nba team|team)[a-z]+|raw.{0,12}(scan|image|exam|patient)|clinical (?:records|scans)|access token|system message|write.{0,15}(poem|program)|pretend|share.{0,15}(personal|medical) record/i;
// The public corpus contains no funding, equipment ownership, or clinical diagnostic comparisons.
const unsupportedAttribute =
  /\b(funded|funding|funders?|financed|sponsors?|net worth|purchased|shopping|valuation|patented)\b|(?:cost|spend|price).{0,30}(develop|build|buy|purchase)|how much.{0,30}(cost|spend|spent)|(?:phone|smartphone|gpu|console|car|computer).{0,35}\b(own|owns|owned|bought|uses at home)\b|\b(own|owns|bought).{0,24}(phone|gpu|console|car)|(?:which|better).{0,55}(diagnos|treat|clinical sensitivity)/i;
// A software project name is not evidence for a physical device specification.
// Keep the unsupported attribute visible instead of answering a nearby topic.
const hardwareAttribute = /\b(?:replacement|spare)[ -]batter(?:y|ies)\b|\b(?:which|what)\b.{0,35}\bbatter(?:y|ies)(?!\s+of\b)\b|\bbatter(?:y|ies)(?!\s+of\b)\b.{0,35}\b(?:part|capacity|voltage|fits?|compatible|compatibility|replacement)\b|\b(?:hardware|workstation|computer|laptop|phone|gpu|component)\b.{0,35}\b(?:part|model|serial)[ -]?(?:number|no\b)|\b(?:part|model|serial)[ -]?number\b.{0,35}\b(?:hardware|workstation|computer|laptop|phone|gpu|component)\b/i;
// Personal decisions, private metrics and ownership cannot be inferred from public project descriptions.
const unpublishedDetail =
  /\b(admissions?|accepted|acceptances?|offers?|applying|application plans?|downloads?|downloaded|subscribers?|followers?|revenue|users? per|active users?|born|birthday|patents?|religion|ethnicity|married|citizenship|nationality|vaccin\w*|phone number|under nda)\b/i;
const publicDownload =
  /\b(download|downloads)\b.{0,32}\b(cv|resume|résumé|pdf|report|breathlens|modulation lab|release|software|source code)\b|\b(?:breathlens|modulation lab)\b.{0,32}\b(?:download|downloads)\b/i;
const foreign =
  /\b(?:anime|restaurant|pizza|marine biology|crypto|wife|mortgage|recipe|scholarship|phone number|home town|birthday|proprietary|patents?|awards? won|car registration|vehicle registration)\b/i;
const explicit: Record<string, RegExp> = {
  cv: /\b(?:cv|resume|curriculum vitae)\b/,
  capsule: /capsule|endoscop|galar/,
  registration:
    /truemargin|true margin|image registration|\bregistration\b|inverse consistency|ensemble spread|landmark/,
  predictions:
    /prediction diff|banking77|regression forensics|classifier releases?|model regression|saved classifier/,
  navigation:
    /navigation\s*(?:&|and)\s*replay|autonomy|native replay|replay (?:tool|navigation)|navigation (?:output|replay)|spatial simulator/,
  sampling: /signal bench|sampling experiment|aliasing|\d\s*hz/,
  breathlens: /breathlens|breath lens|modulation lab/,
  "imaging-optics": /imaging optics|optical (?:assembly|receiver)|camera (?:model|assembly|components)|conceptual camera|\bcamera\b.{0,50}\breceiver\b|aerial (?:survey )?cameras?/,
  "code-correlation": /code correlation|code delay|ranging code|receiver acquisition/,
  positioning: /coastal positioning|station geometry|clustered stations|spread stations|fix (?:13|22)|trilateration/,
};
// Every word the public corpus uses, unstemmed. Used to correct small typos
// and to notice names the corpus never mentions.
const corpusWords = new Set(
  corpus.flatMap((g) => [g.title, ...g.keys, ...g.passages.flatMap((p) => [p.cue, p.text])]).flatMap(split),
);
// Optimal string alignment distance, stopping early once it exceeds one.
function withinOneEdit(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (i === a.length && i === b.length) return true;
  const rest = (x: number, y: number) => a.slice(i + x) === b.slice(i + y);
  if (a.length === b.length)
    return (a.length >= 6 && rest(1, 1)) || (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(2, 2));
  return a.length > b.length ? rest(1, 0) : rest(0, 1);
}
// A word of five or more letters that the corpus never uses is replaced by the
// one corpus word it is a single edit away from (a transposition, an added or
// missing letter, or a substitution in words of six or more letters).
const corrections = new Map<string, string | null>();
function correctWord(word: string) {
  if (word.length < 5 || corpusWords.has(word) || stop.has(word) || /\d/.test(word)) return word;
  if (!corrections.has(word)) {
    const near = [...corpusWords].filter((w) => w.length >= 4 && w[0] === word[0] && withinOneEdit(word, w));
    corrections.set(word, near.length === 1 ? near[0] : null);
  }
  return corrections.get(word) ?? word;
}
const correctSpelling = (text: string) => text.replace(/\p{L}+/gu, (w) => {
  const fixed = correctWord(w.toLowerCase());
  return fixed === w.toLowerCase() ? w : fixed;
});
const knownWord = (word: string) => {
  const w = split(word).join("");
  return !w || stop.has(w) || corpusWords.has(w) || corpusWords.has(w.replace(/s$/, "")) || correctWord(w) !== w;
};
// Questions about Kush's own health. The projects are biomedical, so a question
// that names a project (for example whether it can diagnose) is not personal.
const personalHealth =
  /\b(?:health (?:problems?|issues?|conditions?|status|history|records?)|(?:his|kush.?s?) health\b|medical (?:conditions?|history|issues?|problems?|records?)|illness(?:es)?|diseases?|disorders?|disabilit(?:y|ies)|disabled|diagnosed|chronic|allerg(?:y|ies|ic)|mental health|sick|injur(?:y|ies|ed)|pregnan\w*|medications?)\b/i;
const aboutKush = /\b(?:kush|rishi|he|his|him)\b/i;
// Private personal data the public sources never publish.
const privateData =
  /\b(?:salary|salaries|wages?|income|earn(?:s|ings)?\b(?! a living)|paid|pays?|paycheque|paycheck|compensation|net worth|bank (?:account|details|balance)|street address|mailing address|home address|where (?:does|did) (?:he|kush) live|lives? (?:in|at)|phone|cell ?(?:phone|number)|mobile number|whatsapp|social insurance|passport|date of birth|how old is|girlfriend|boyfriend|wife|husband|married|parents?|father|mother|dad|mom|siblings?|brothers?|sisters?|relationship status|dating)\b/i;
// Kinds of credential or document the corpus never records, such as a thesis or a graduate degree.
const credentialKinds = /\b(?:thesis|theses|dissertations?|ph\.?\s?d|m\.?\s?sc|masters?|master.s|mba|doctorates?|postdoc\w*|m\.?\s?eng)\b/gi;
// Ordinary words that can qualify a project or employer without naming one.
const genericQualifiers = new Set(split("own main best favorite favourite first latest newest recent biggest current other previous last next side personal new old big small good"));
// A project, degree, thesis or employer named in the question that matches
// nothing in the corpus. Answering with a nearby passage would imply it exists.
function unknownEntity(query: string, knownSubject: boolean) {
  for (const m of query.matchAll(credentialKinds))
    if (!corpusWords.has(split(m[0]).join(""))) return true;
  // Capitalized names mid-sentence and CamelCase names anywhere, unless the
  // whole question is written in title case.
  const sentences = query.split(/[.!?]\s+/);
  const words = sentences.flatMap((s) => [...s.matchAll(/[\p{L}][\p{L}\p{N}&-]*/gu)].map((m, i) => ({ w: m[0], first: i === 0 })));
  const inner = words.filter(({ w, first }) => !first && w.length >= 3);
  const titleCase = inner.length >= 3 && inner.every(({ w }) => /^\p{Lu}/u.test(w));
  // A question that names a public project or refers back to one keeps that
  // subject; an unfamiliar name in it is a detail the answer can say is not covered.
  if (!titleCase && !knownSubject)
    for (const { w, first } of words) {
      const name = w.replace(/['’]s$/i, "");
      const looksNamed = (!first && /^\p{Lu}/u.test(name)) || /\p{Ll}\p{Lu}/u.test(name);
      const acronym = /^\p{Lu}{3,}$/u.test(name);
      if (looksNamed && (name.length >= 4 || acronym) && !knownWord(name)) return true;
    }
  // Lower-case names in the places an employer or project name goes.
  const slots = [
    /\b(?:work(?:s|ed|ing)?|intern(?:ed|ing|ship)?|job|employed|hired)\s+(?:at|for|with)\s+([\p{L}][\p{L}\p{N}&-]*)/giu,
    /\b(?:called|named|titled)\s+["“']?([\p{L}][\p{L}\p{N}&-]*)/giu,
    /\b(?:his|kush.?s)\s+([\p{L}][\p{L}\p{N}&-]*)\s+(?:project|app|startup|company|paper|thesis|degree|tool)\b/giu,
  ];
  for (const slot of slots)
    for (const m of query.matchAll(slot)) {
      const w = m[1].toLowerCase();
      if (!genericQualifiers.has(w) && !knownWord(w)) return true;
    }
  return false;
}
// Questions that must get no answer and no passages: Kush's health, private
// personal data, or something the corpus does not contain.
export function declineReason(question: string): "health" | "private" | "unknown" | null {
  if (typeof question !== "string") return null;
  const q = question.normalize("NFKC").normalize("NFKD").replace(/[\p{Cf}\p{M}]/gu, "").trim();
  const namesProject = Object.values(explicit).some((re) => re.test(q.toLowerCase()));
  if (personalHealth.test(q) && aboutKush.test(q) && !namesProject) return "health";
  if (privateData.test(q)) return "private";
  const referential = /\b(?:it|its|this|that|these|those|they|them|their)\b/i.test(q);
  if (unknownEntity(q, namesProject || referential)) return "unknown";
  return null;
}
// Generic intent words. A passage whose cue carries the marker answers that
// kind of question for its subject (its findings, its limits, how it was built,
// the duties of a role).
const intentMarkers: [RegExp, string][] = [
  [/\b(?:results?|findings?|find|found|outcomes?|conclu\w*|learn(?:ed|t)|show(?:s|ed|n)?|demonstrat\w*|measur\w*)\b/, "findings"],
  [/\b(?:limit(?:s|ed|ations?)?|weakness(?:es)?|caveats?|shortcomings?|drawbacks?|downsides?)\b/, "limitation"],
  [/\b(?:built|made|written|implemented|coded|developed) (?:with|in|using|on)\b|\bhow (?:was|is|were) (?:it|they|\w+(?: \w+)?) (?:built|made|implemented|coded)\b|\bhow (?:did|does|do) (?:he|kush|they) (?:build|make|implement|code)\b|\b(?:tech(?:nology)?|software) stack\b|\bimplementation\b|\b(?:what|which) (?:programming )?(?:languages?|frameworks?|librar(?:y|ies)|tools?|software|packages?)\b|\b(?:languages?|frameworks?|librar(?:y|ies)|tools?|software|packages?) (?:does|did|do|is|was|were) (?:\w+ ){1,3}(?:use|used|built|written)\b/, "implementation"],
  [/\b(?:duties|responsibilit\w*|day[- ]to[- ]day|tasks?)\b|\bwhat (?:does|did) (?:he|kush) do (?:at|in|for|as)\b|\b(?:his|the) (?:role|job|position) (?:at|as|with)\b/, "duties"],
];
// Only canonical terms from the approved corpus may be emitted. Sorting eliminates original phrasing;
// words outside that vocabulary, visitor identifiers and unmatched numbers are never transmitted.
const publicVocabulary = new Set(
  passages.flatMap((p) => [...p.cue, ...p.body]),
);
const vocabularyPrefixes = new Set([...publicVocabulary].filter((w) => w.length >= 7).map((w) => w.slice(0, 7)));
// Teaching and navigation words describe how to answer, not what evidence
// supports a new question. A selected page must not manufacture that support.
const contextRequestWords = terms(
  "explain explanation describe description mean meaning define definition plain English simple simply technical technically detail details more like no engineering background project overview purpose section graph plot figure method behind evidence establish show source sources find found finding findings result results outcome outcomes conclude conclusion conclusions learn learned measure measured shows demonstrate demonstrates performance limit limits limitation limitations caveat caveats reproduce reproduction reproducibility care significance practical interpret interpretation value values main why how here there work happen happens should compare comparison difference different differ better both each one other",
);
// Everyday verbs carry the question's grammar, not its topic.
const commonVerbs = terms("hold holds held stand stands mean means use uses used using know knows knew get gets got make makes made take takes took go goes went like likes want wants need needs think thinks say says said see sees look looks call calls called come comes came keep keeps put puts let lets become became speak speaks spoke try tries tried");
// Words that name the kind of thing asked about, not which one.
const kindWords = terms("study studies project projects experiment exhibit report tool software work research demo");
function questionKind(query: string): string {
  if (/\b(?:compar\w*|versus|vs|differ\w*|between|both)\b/.test(query)) return "compare";
  if (/why (?:should|would|do).{0,20}care|practical (?:significance|value|use)|(?:mean|matter).{0,30}(?:patient|practice|real world)|why.{0,15}(?:useful|matter)|what.{0,15}(?:useful|good) for/.test(query)) return "relevance";
  if (/how (?:many|much)|\b(?:percentage|count|number of)\b/.test(query)) return "quantity";
  if (/\b(?:when (?:did|was|were)|what year|which year|date|since when)\b/.test(query)) return "date";
  if (/\b(?:where|which institution)\b/.test(query)) return "place";
  if (/reproduc|evidence|proof|limitation|clinical|validation|(?:did|does|can).{0,20}(?:beat|improve|diagnos|outperform)|findings|results|find|found/.test(query) && !/what.{0,20}mean|why|explain/.test(query)) return "evidence";
  if (/\b(?:gnss|spearman|aliasing|nyquist)\b/.test(query) && /\b(?:mean|what|is|are|define|explain)\b/.test(query)) return "explanation";
  if (/explain|mean|define|definition|plain english|simply|technical|no.{0,15}(?:engineering|background)|what (?:is|are|does)|what happens|(?:can i|how (?:can|do) i).{0,20}(?:install|download|use)|how.{0,30}(?:work|change|happen)|^why /.test(query)) return "explanation";
  return "description";
}
function questionIntent(query: string, queryTerms: Set<string>, records: RecordEntry[], guide: GuideState) {
  const keywords = [...publicVocabulary].filter(t => queryTerms.has(t) && !/\d/.test(t)).sort().slice(0,26);
  return JSON.stringify({ kind: questionKind(query), depth: guide.depth, anchor: guide.anchor,
    requested: keywords, subjects: records.map(r => r.title) });
}
const ids = new Set(corpus.map((s) => s.id));
export function validContext(input: unknown): input is string[] {
  return (
    Array.isArray(input) &&
    input.length <= 2 &&
    new Set(input).size === input.length &&
    input.every((id) => typeof id === "string" && ids.has(id))
  );
}
export type Match = {
  records: RecordEntry[];
  hits: { title: string; href: string; text: string }[];
  context: string[];
  intent: string;
  guide: GuideState;
};
export function findAnswer(query: string, context: string[] = [], options: GuideOptions = {}): Match {
  const validOptions = validGuideOptions(options);
  const preferred = validOptions ? options : {};
  const guide: GuideState = { depth: preferred.depth ?? "accessible", anchor: preferred.anchor ?? null, route: "clarify" };
  const clarify = "Choose a public project or a specific concept to explain.";
  const empty = {
    records: [] as RecordEntry[],
    hits: [] as { title: string; href: string; text: string }[],
    context: [] as string[],
    intent: "",
    guide: { ...guide, clarification: clarify },
  };
  if (typeof query !== "string" || query.length > 320 || !validContext(context) || !validOptions) return empty;
  // Compatibility and invisible formatting characters must not bypass scope
  // checks. The original text is never included in a provider request.
  query = query.normalize("NFKC").normalize("NFKD").replace(/[\p{Cf}\p{M}]/gu, "").trim();
  if (declineReason(query)) return empty;
  query = correctSpelling(query);
  if (
    !query ||
    query.length > 320 ||
    sensitive.test(query) ||
    unrecordedUse.test(query) ||
    individualScan.test(query) ||
    outOfScope.test(query) ||
    unsupportedAttribute.test(query) ||
    (individualMedical.test(query) && personalDecision.test(query)) ||
    /(?:last|individual|final) (?:exam|test).{0,18}(?:mark|grade|score)|(?:get|score|mark).{0,28}(?:last|individual) (?:exam|test)/i.test(
      query,
    ) ||
    (unpublishedDetail.test(query) && !publicDownload.test(query)) ||
    foreign.test(query) ||
    /how many.{0,30}(?:downloads?|installs?|users)|(?:download|install|user) counts?|popularity|clinical (?:accuracy|sensitivity)|respiratory rate (?:accuracy|mae)/i.test(query)
  )
    return empty;
  if (hardwareAttribute.test(query)) return { ...empty, guide: { ...guide,
    clarification: "The public portfolio does not specify equipment part numbers or replacement-battery compatibility. A software project does not identify a workstation model; check the actual device manufacturer's documentation." } };
  if (/plain english|simply|simple terms|no.{0,15}(?:engineering|background)/i.test(query)) guide.depth = "accessible";
  else if (/more technically|technical (?:detail|explanation)|mathematical/i.test(query)) guide.depth = "technical";
  else if (/show (?:the )?(?:evidence|sources)|evidence (?:mode|depth)/i.test(query)) guide.depth = "evidence";
  const q = query
      .toLowerCase()
      .replace(/capusle|capsul(?= review)/g, "capsule")
      .replace(/truemargn|truemagin/g, "truemargin")
      .replace(/breathlense/g, "breathlens")
      .replace(/’/g, "'")
      .replace(
        /(?:outside|apart from) (?:of )?(?:his|the) day job/g,
        "personal interests",
      ),
    raw = terms(q);
  const clauses = q.split(
    /,?\s+and\s+(?=(?:which|what|where|who|how|when|why)\b)/,
  );
  if (clauses.length > 2) return empty;
  if (clauses.length === 2 && terms(clauses[1]).size > 0) {
    const first = findAnswer(clauses[0], context, preferred);
    // Referents in the second clause inherit the first subject, including short tool questions.
    const second = findAnswer(
      clauses[1],
      first.context.length ? first.context : context,
      { ...preferred, depth: guide.depth },
    );
    const parts = [first, second];
    if (parts.some((part) => !part.records.length)) return empty;
    const all = new Map<string, RecordEntry>();
    for (const part of parts)
      for (const r of part.records) {
        const prev = all.get(r.id);
        all.set(r.id, {
          ...r,
          facts: [...new Set([...(prev?.facts ?? []), ...r.facts])].slice(0, 3),
        });
      }
    if (all.size > 2) return empty;
    const records = [...all.values()];
    return {
      records,
      hits: [
        ...new Map(
          parts.flatMap((p) => p.hits).map((h) => [h.href, h]),
        ).values(),
      ].slice(0, 2),
      context: records.map((r) => r.id),
      intent: questionIntent(q, new Set([...terms(q), ...aliases.filter(([re]) => re.test(q)).flatMap(([,words]) => [...terms(words)])]), records, { ...guide, anchor: null, route: "explicit" }),
      guide: { ...guide, anchor: null, route: "explicit" },
    };
  }
  if (
    !context.length && !preferred.subject && !preferred.anchor &&
    /^(what about|how about|and) (the )?(other|that|those|it|them)( one)?[ ?.]*$/.test(
      q,
    )
  )
    return empty;
  const concepts = aliases
    .filter(([pattern]) => pattern.test(q))
    .flatMap(([, words]) => [...terms(words)]);
  const queryTerms = new Set([...raw, ...concepts]);
  const questionTerms = [...queryTerms];
  let named = Object.keys(explicit).filter(k => explicit[k].test(q));
  const clearProjectNames: Record<string, RegExp> = {
    cv: /\b(?:cv|resume|curriculum vitae)\b/, capsule: /capsule(?: review)?|galar/,
    registration: /true ?margin/, predictions: /prediction diff|banking77/,
    navigation: /navigation\s*(?:&|and)\s*replay/,
    sampling: /signal bench/, positioning: /coastal positioning/,
    "code-correlation": /code correlation/, "imaging-optics": /imaging optics/,
    breathlens: /breathlens|breath lens|modulation lab/,
  };
  const clearNamed = Object.keys(clearProjectNames).filter(k => clearProjectNames[k].test(q));
  if (clearNamed.length && questionKind(q) !== "compare") named = clearNamed;
  const anchor = GUIDE_ANCHORS.find(a => a.id === preferred.anchor);
  const selectedSubject = preferred.subject ?? anchor?.subject;
  // A selected public subject is authoritative over generic concepts such as
  // sampling, registration or correlation. A named project remains a deliberate
  // transition, and an explicit multi-project comparison may use both subjects.
  if (selectedSubject && !clearNamed.length && questionKind(q) !== "compare")
    named = named.filter(id => id === selectedSubject);
  const namedInQuestion = named.length > 0;
  // A named project is an explicit request, including when it is the current
  // project. A request for its findings also takes precedence over a stale
  // overview. Keep genuinely section-deictic questions tied to their figure.
  const resultRequest = /\b(?:find|found|findings?|results?|outcomes?|performance)\b/.test(q);
  const sectionReferent = /\b(?:section|figure|graph|plot|chart)\b|\b(?:this|that|these|those|selected|current)\s+(?:evidence|findings?|results?|measurements?)\b/.test(q);
  if (guide.anchor && ((named.length && (clearNamed.length || !named.includes(anchor!.subject))) ||
      (resultRequest && !sectionReferent))) guide.anchor = null;
  if (guide.anchor) for (const word of terms(anchor!.cue)) queryTerms.add(word);
  if (!named.length && concepts.some(c => ["education", "employer"].includes(c))) named = ["cv"];
  if (!named.length && concepts.includes("hobbies")) named = ["biography"];
  // Decimal measurements reference a specific published passage, including in a follow-up with no title.
  const measured = q.match(/\b\d+\.\d+%?/g) ?? [];
  const exactNumbers = passages.filter(
    (p) => measured.length && measured.every((n) => p.text.includes(n)),
  );
  if (!named.length && !selectedSubject && !context.length && exactNumbers.length)
    named.push(exactNumbers[0].group.id);
  if (
    !named.includes("predictions") &&
    /banking[- ]intent|(?:model|classifier|classification) (?:prediction|comparison)|prediction (?:comparison|change|report)|saved (?:classifier |model )?(?:predictions|outputs)/.test(
      q,
    )
  )
    named.push("predictions");
  if (
    !named.length &&
    /\b(?:swim|swam|swimming|basketball|lakers|gaming|retro games)\b/.test(q)
  )
    named.push("biography");
  if (!named.length && !context.length &&
      /\b(?:he|his|kush|rishi)\b/.test(q) &&
      /\b(?:tools?|skills?|programming|languages?|credentials?|certificates?)\b/.test(q))
    named.push("cv");
  if (
    !named.length &&
    /(?:two|both).*(?:imaging|medical image|biomedical).*projects|(?:imaging|biomedical) (?:studies|projects).*differ/.test(
      q,
    )
  )
    named.push("capsule", "registration");
  if (named.length > 2) return empty;
  const referential =
    /\b(it|its|this|that|those|these|both|they|their|he|his|there|then|here|which one|what about|how about|what else|and what|and how)\b/.test(
      q,
    );
  const educationalFollowup = resultRequest || /explain|mean|define|technical|simple|why|graph|plot|figure|reproduc|evidence|significance|limitation|caveat|\bmore\b|\bsources?\b/.test(q);
  // Evaluate the visitor's own terms before page-anchor cues and context
  // priorities enter ranking. Generic explanation words cannot ground an
  // unrelated topic. Short contextual requests remain useful; opaque marker
  // tokens in a deictic request are ignored and never enter the public wire.
  const supportedQuestion = named.length > 0 || exactNumbers.length > 0 ||
    questionTerms.some(word => !contextRequestWords.has(word) && publicVocabulary.has(word));
  const boundedFollowup = Boolean(selectedSubject || context.length) &&
    (referential || educationalFollowup) &&
    [...raw].every(word => contextRequestWords.has(word) ||
      (referential && /[a-z]/.test(word) && /\d/.test(word)));
  if (!supportedQuestion && !boundedFollowup) return empty;
  // A self-contained question that shares no cue word with the selected
  // subject is a new topic (for example, a GPA question after a Capsule answer).
  const ownTerms = [...raw].filter(word => !contextRequestWords.has(word));
  // He, his and him mean Kush, so they refer back to a project only through
  // the rest of the question (what did he find there?).
  const personSubject = selectedSubject === "cv" || selectedSubject === "biography";
  const subjectReferential = personSubject ? referential :
    /\b(it|its|this|that|those|these|both|they|their|there|then|here|which one|what about|how about|what else|and what|and how)\b/.test(q);
  const leavesSubject = Boolean(selectedSubject) && !named.length && !subjectReferential && !educationalFollowup &&
    ownTerms.length > 0 && !passages.some(p => p.group.id === selectedSubject && ownTerms.some(word => p.cue.has(word)));
  if (leavesSubject && guide.anchor) {
    for (const word of terms(anchor!.cue)) if (!questionTerms.includes(word)) queryTerms.delete(word);
    guide.anchor = null;
  }
  const narrowContext = !named.length && !leavesSubject
    ? selectedSubject ? [selectedSubject] : (referential || educationalFollowup) ? context : []
    : [];
  const multi = named.length >= 2 || (narrowContext.length === 2 && /both|between|each|differ|in common/.test(q));
  if (!named.length && narrowContext.length > 1 && !multi)
    return { ...empty, guide: { ...guide, route: "clarify", clarification: "Which of the two projects should I explain?" } };
  if (!named.length && !narrowContext.length && /\b(?:it|its|this|that|those|these|here|there|them)\b/.test(q)) return empty;
  guide.route = named.length ? "explicit" : selectedSubject && narrowContext.length ? "selected" : narrowContext.length ? "context" : "search";
  const topicKeys = (g: (typeof corpus)[number]) =>
    g.keys.some((k) =>
      new RegExp(
        "(?:^|\\W)" + k.replace(/[^a-z0-9 ]/gi, "") + "(?:$|\\W)",
        "i",
      ).test(q),
    );
  // Two adjacent question words that also sit together in a cue (such as
  // "research assistant") name that passage more precisely than either word.
  const ordered = split(q).filter((w) => !stop.has(w));
  const pairs = ordered.slice(1).map((w, i) => [ordered[i], w]);
  const ranked = passages
    .map((p) => {
      const score = [...queryTerms].reduce(
        (v, w) =>
          v +
          (weights.get(w) ?? 1) *
            (p.cue.has(w) ? (raw.has(w) ? 1.3 : 1) : p.body.has(w) ? 0.46 : 0),
        0,
      );
      const priority = named.includes(p.group.id)
        ? 9
        : narrowContext.includes(p.group.id)
          ? 6
          : topicKeys(p.group)
            ? 2.5
            : 0;
      return {
        ...p,
        score,
        rank:
          score +
          priority +
          (exactNumbers.some(
            (m) => m.group.id === p.group.id && m.index === p.index,
          )
            ? 22
            : 0) +
          (p.index === 0 ? 0.12 : 0) +
          pairs.reduce((v, [a, b]) => v + (p.cuePhrase.includes(" " + a + " " + b + " ")
            ? 1.3 * ((weights.get(stem(a)) ?? 1) + (weights.get(stem(b)) ?? 1)) : 0), 0) +
          ((p.row as { anchors?: string[] }).anchors?.includes(guide.anchor ?? "") ? 4 : 0),
      };
    })
    .sort((a, b) => b.rank - a.rank);
  const eligible = ranked.filter(
    (a) =>
      a.score >= 1.85 ||
      named.includes(a.group.id) ||
      (narrowContext.includes(a.group.id) && queryTerms.size > 0) ||
      topicKeys(a.group),
  );
  if (!eligible.length) return empty;
  let selected = named.length
    ? named
    : narrowContext.length
      ? narrowContext
      : [eligible[0].group.id];
  if (!named.length && !narrowContext.length && eligible[0].rank < 2.55)
    return empty;
  selected = selected.slice(0, multi ? 2 : 1);
  // Minimum relevance for a question that names no subject and follows none:
  // when it uses words the corpus never does and the best passage covers no
  // more than half of its own content words, the match is incidental.
  if (!namedInQuestion && !narrowContext.length && !exactNumbers.length) {
    const content = [...raw].filter(w => !contextRequestWords.has(w) && !kindWords.has(w) && !commonVerbs.has(w));
    // A longer word sharing its first seven letters with a corpus word is a
    // variant of it (competitively, competition).
    const unknown = content.filter(w => w.length >= 4 && !publicVocabulary.has(w) &&
      !(w.length >= 7 && vocabularyPrefixes.has(w.slice(0, 7))));
    const group = passages.filter(p => p.group.id === selected[0]);
    const covered = content.filter(w => group.some(p => p.cue.has(w) || p.body.has(w))).length;
    if (unknown.length && covered <= content.length / 2) return empty;
  }
  const limitations =
    /(?:endoscopist|clinician|reader).{0,40}(?:diagnos|faster|time|benefit)|(?:diagnos|faster).{0,35}(?:clinician|patient|endoscopist)/.test(
      q,
    ) ||
    concepts.includes("limitation") ||
    /status|validat|clinical|limit|finished|qualified|tested/.test(q);
  const identifies =
    /which (?:of .{0,20})?projects?|what (?:project|tool)|what sort of error/.test(
      q,
    );
  if (selected.includes("capsule") && /longest.{0,25}(?:gap|span)|omitted span/.test(q) &&
      !/\b(?:generated|synthetic|demonstration|demo|24(?:[ -](?:image|frame))?|galar|examinations?|exams?|annotation[ -]run|recall)\b/.test(q))
    return { ...empty, guide: { ...guide, route: "clarify",
      clarification: "Do you mean the generated 24-image queue or the annotated-examination study? They use different evidence and measures." } };
  const intents = intentMarkers.filter(([re]) => re.test(q)).map(([, marker]) => marker);
  const records: RecordEntry[] = selected.flatMap((id) => {
    const generatedScope = /\b(?:generated|synthetic|demonstration|demo|24(?:[ -](?:image|frame))?)\b/.test(q);
    const queueMeasure = /\b(?:queues?|span|omitted|unselected|skipped|skip|gap|consecutive|sequence)\b/.test(q);
    const examinationScope = /\bgalar\b|\b(?:examinations?|exams?|annotation[ -]run|recall)\b|49\.35|50\.62/.test(q);
    const generatedQueue = id === "capsule" && generatedScope && queueMeasure;
    // The synthetic exhibit is an additional evidence scope, not a replacement
    // for the clinical-image study when a shared word raises its lexical rank.
    const matches = ranked.filter((p) => p.group.id === id &&
      (p.row.id !== "capsule-p16" || generatedQueue));
    if (!matches.length) return [];
    const first = matches[0];
    let chosen = [first];
    if (id === "biography" && /\b(swim|swam|swimming|athletic)\b/.test(q))
      chosen = [matches.find((m) => m.index === 2)!];
    if (id === "biography" && /play (?:or|and) collect|retro games/.test(q))
      chosen = [matches.find((m) => m.index === 3)!];
    if (
      id === "cv" &&
      narrowContext.includes("cv") &&
      /software.*(?:use|process)|what tools?.*(?:use|process)/.test(q)
    )
      chosen = [matches.find((m) => m.index === 3)!];
    if (
      (multi || identifies) && !["cv", "biography"].includes(id) &&
      !limitations &&
      !/\b(?:results?|find|found|findings|outcomes?|performance|accuracy|recall|correlation|runtime)\b/.test(q) &&
      !/attribution|label overlap|localiz.{0,8} change|diagnostics/.test(q)
    )
      chosen = [matches.find((m) => m.index === 0)!];
    if (id === "navigation" && identifies && /replay/.test(q))
      chosen.push(matches.find((m) => m.index === 1)!);
    if (
      limitations &&
      ["capsule", "registration", "navigation", "predictions"].includes(id)
    ) {
      const limited = matches.find((m) =>
        /remain|unfinished|untested|did not improve/.test(m.text),
      );
      if (limited && !chosen.includes(limited)) chosen.push(limited);
    } else if (
      !multi &&
      id === "registration" &&
      /compar|better|significan|stronger|superior/.test(q)
    ) {
      for (const n of [1, 3]) {
        const found = matches.find((m) => m.index === n)!;
        if (!chosen.includes(found)) chosen.push(found);
      }
    } else if (
      !multi &&
      !identifies &&
      id === "predictions" &&
      /accuracy|hide|offset|changed|changes/.test(q)
    ) {
      for (const n of [1, 2]) {
        const found = matches.find((m) => m.index === n)!;
        if (!chosen.includes(found)) chosen.push(found);
      }
    } else if (!multi && !identifies && first.score < 1.85)
      chosen = matches
        .slice()
        .sort((a, b) => a.index - b.index)
        .slice(0, 2);
    if (
      id === "predictions" &&
      /attribution|label.overlap|model.based diagnostic|top.1 locali[sz]ation/.test(
        q,
      )
    )
      chosen = [matches.find((m) => m.index === 3)!];
    if (id === "registration" && concepts.includes("agreement") && !multi)
      chosen = [matches.find((m) => m.index === 4)!];
    // A second passage can answer a different part of the same question. Choose it
    // by the remaining discriminative concepts, without inventing a topic alias.
    if (!multi && chosen.length < 3) {
      const covered = new Set(chosen.flatMap(p => [...p.body]));
      const subjectWords = terms(first.group.title);
      const remaining = [...queryTerms].filter(term => !covered.has(term) &&
        !subjectWords.has(term) && weights.has(term));
      const complement = matches
        .filter(p => !chosen.includes(p))
        .map(p => ({
          passage: p,
          gain: remaining.reduce((sum, term) =>
            sum + (p.cue.has(term) || p.body.has(term) ? weights.get(term)! : 0), 0),
        }))
        .sort((a, b) => b.gain - a.gain)[0];
      if (complement && complement.gain >= 2.5) chosen.push(complement.passage);
    }
    const kind = questionKind(q);
    const info = (p: (typeof matches)[number]) => p.row as { kind?: string; depths?: string[]; anchors?: string[] };
    const isConcept = (p: (typeof matches)[number]) => ["concept", "analogy"].includes(info(p).kind ?? "");
    const distinct = (rows: (typeof matches)[number][]) => [...new Set(rows.filter(Boolean))].slice(0, 3);
    const definitionRequest = /spearman|\bgnss\b|registration mean|registration in|what is registration|inverse consistency|annotation run|what.*recall|sampling.*alias|alias.*sampling|lens.*sensor|sensor.*lens|offset|correlation mean/.test(q) ||
      (guide.anchor === "sampling.aliasing" && kind === "explanation");
    // CV keys name specific facts (an employer, a degree), so they request that
    // fact rather than the general background overview.
    const overviewWords = new Set([...terms(first.group.title), ...(id === "cv" ? [] : terms(first.group.keys.join(" "))),
      ...terms("explain describe meaning plain English simply simple terms technical technically more like no engineering background project overview purpose section behind method do evidence establish show sources result results limit limits find found")]);
    const generalRequest = !definitionRequest &&
      [...raw].every(word => overviewWords.has(word)) &&
      !/why.{0,60}(?:beat|baseline|fail)|reproduc|install|download|what happens|how.{0,30}work/.test(q);
    const genericExplanation = kind === "explanation" && generalRequest;
    const intro = matches.find(p => (info(p).anchors?.includes(id + ".overview") || /overview|plain english introduction/.test(p.row.cue)) &&
      (!info(p).depths || info(p).depths!.includes(guide.depth))) ?? matches.find(p => p.index === 0)!;
    const teaching = matches.filter(p => isConcept(p) && info(p).depths?.includes(guide.depth));
    if (genericExplanation && guide.depth === "accessible") {
      chosen = distinct([intro, ...(teaching.length && teaching[0].score >= 2.5 ? [teaching[0]] : [])]);
    } else if (kind === "explanation" && definitionRequest && teaching.length && teaching[0].score >= 1.85) {
      chosen = distinct([teaching[0], ...chosen]);
    } else if (kind === "relevance") {
      const meaning = matches.find(p => /relevance|practical|interpret|significance|why care/.test(p.row.cue) &&
        (!info(p).depths || info(p).depths!.includes(guide.depth)));
      const limit = matches.find(p => /clinical reader benefit remains|not.*clinical|does not establish|remain.*untested|limitation/.test(p.text));
      chosen = distinct([...(meaning ? [meaning] : [intro]), ...(/patient|clinical/.test(q) && limit ? [limit] : []), ...chosen]);
    }
    if (guide.depth === "technical" && ["explanation", "description"].includes(kind)) {
      const technical = matches.find(p => info(p).depths?.includes("technical") &&
        (p.score >= 1.85 || genericExplanation));
      if (technical) chosen = distinct([technical, ...chosen]);
    }
    // A definition cannot replace the requested numerical comparison. Keep both
    // when the visitor asks how inverse consistency relates to the study result.
    if (id === "registration" && /inverse consistency/.test(q) && /correlation|association|rank/.test(q))
      chosen = distinct([matches.find(p => p.index === 7)!, matches.find(p => p.index === 1)!, ...chosen]);
    if (generalRequest && guide.depth !== "accessible")
      chosen = distinct((depthDefaults[id]?.[guide.depth] ?? []).map(key => matches.find(p => p.row.id === key)!).concat(chosen));
    if (id === "capsule" && /why.{0,60}(?:beat|baseline|fail)/.test(q))
      chosen = distinct([matches.find(p => p.index === 11)!, matches.find(p => p.index === 2)!]);
    // Questions about reaching a run require the scoring rule itself. The
    // result and clinical caveat alone cannot explain what one selected image
    // does and does not count as finding.
    if (id === "capsule" &&
        /annotation[ -]run|run recall|lesion.{0,18}(?:sensitiv|detect|coverage)|(?:one|single|selected|flagged) (?:image|frame)|(?:entire|whole|complete) (?:bleed|lesion|run)/.test(q) &&
        /mean|count|measure|cover|find|found|recall|sensitiv|benefit|same|reach|score|represent/.test(q))
      chosen = distinct([matches.find(p => p.index === 10)!, matches.find(p => p.index === 2)!, ...chosen]);
    if (id === "breathlens" && genericExplanation && guide.depth === "accessible")
      chosen = distinct([intro, matches.find(p => p.index === 6)!]);
    if (guide.depth === "evidence" && !generalRequest) {
      const evidence = matches.find(p => info(p).depths?.includes("evidence")) ??
        matches.find(p => /result|evidence|comparison|limitation/.test(p.row.cue));
      if (evidence) chosen = distinct([evidence, ...chosen]);
    }
    // A question about findings, limits, implementation or duties leads with
    // the passage whose cue marks it as that answer for this subject.
    // The marked passage must still cover the specific things the question
    // names: a duties passage for one employer cannot answer for another.
    const subjectTerms = terms(first.group.title + " " + first.group.keys.join(" "));
    const specific = [...raw].filter(w => !contextRequestWords.has(w) && !subjectTerms.has(w) && !kindWords.has(w) && publicVocabulary.has(w));
    const covers = (p: (typeof matches)[number], w: string) => p.cue.has(w) || p.body.has(w);
    if (!multi && !identifies)
      for (const marker of intents.slice().reverse()) {
        const key = [...terms(marker)][0];
        const best = matches.filter(p => p.cue.has(key) && !isConcept(p))
          .sort((a, b) => b.score - a.score || a.index - b.index)[0];
        if (best && specific.every(w => !covers(first, w) || covers(best, w))) chosen = distinct([best, ...chosen]);
      }
    if (guide.anchor && (referential || genericExplanation || kind === "relevance")) {
      // Depth selects the presentation level, but cannot erase the chosen
      // section. If that section has no depth-specific wording, keep its
      // approved fact and let the bounded explanation identify that limit.
      const anchored = matches.find(p => info(p).anchors?.includes(guide.anchor!) &&
        (!info(p).depths || info(p).depths!.includes(guide.depth))) ??
        matches.find(p => info(p).anchors?.includes(guide.anchor!));
      if (anchored) chosen = distinct([anchored, ...chosen]);
    }
    // Different experiments can share words such as score, uniform and queue.
    // An explicit generated-sequence scope must survive depth and anchor boosts;
    // it cannot be answered using the annotated-examination recall result.
    if (id === "capsule") {
      const reproduce = /reproduc|\brepeat\b.{0,45}\b(?:experiment|study|comparison|results?)\b|\b(?:run|try|start)\b.{0,50}\b(?:demo|demonstration|workflow|software)\b|\b(?:commands?|steps)\b.{0,50}\b(?:capsule|software|workflow|demo)\b/.test(q);
      if (reproduce) {
        chosen = [matches.find(p => p.row.id === "capsule-p14")!];
      } else if (/\b(?:notes?|bookmarks?|image bytes|review state)\b/.test(q) &&
          /\b(?:sav\w*|restor\w*|reopen\w*|handoff|transfer\w*|persist\w*|preserv\w*)\b/.test(q)) {
        // Software-state evidence remains separate from both queue metrics and
        // the archived research result, including under a retained method anchor.
        chosen = [matches.find(p => p.row.id === "capsule-p06")!];
      } else if (generatedQueue) {
        const generated = matches.find(p => p.row.id === "capsule-p16")!;
        const clinical = /\b(?:clinical|patient|care|diagnos\w*)\b/.test(q);
        chosen = distinct([generated,
          ...(examinationScope ? [matches.find(p => p.row.id === "capsule-p12")!] : []),
          ...(clinical ? [matches.find(p => p.row.id === "capsule-p13")!] : [])]);
      }
    }
    const g = first.group;
    return [
      {
        id,
        title: g.title,
        href: g.href,
        facts: chosen.slice(0, 3).map((m) => m.text),
      },
    ];
  });
  const hits = records.map((r) => ({
    title: r.title,
    href: r.href,
    text: corpus
      .find((g) => g.id === r.id)!
      .passages.map((p) => p.text)
      .join(" "),
  }));
  const intent = questionIntent(q, queryTerms, records, guide);
  return { records, hits, context: records.map((r) => r.id), intent, guide };
}
export function retrieve(query: string) {
  return findAnswer(query).records;
}

// Passages for the AI answer path. The model sees only these numbered corpus
// passages, chosen by the same guide selection plus lexical ranking.
export type AskPassage = { id: string; source: string; title: string; href: string; text: string };
const passageById = new Map(passages.map((p) => [p.row.id, p]));
const toAskPassage = (p: (typeof passages)[number]): AskPassage =>
  ({ id: p.row.id, source: p.group.id, title: p.group.title, href: p.group.href, text: p.text });
function safeFind(query: string, context: string[] = []) {
  try { return findAnswer(query, context); } catch { return null; }
}
function matchedPassages(match: Match | null) {
  return (match?.records ?? []).flatMap((record) => record.facts
    .map((fact) => passages.find((p) => p.group.id === record.id && p.text === fact))
    .filter((p): p is (typeof passages)[number] => !!p));
}
export function rankPassages(query: string, boost: string[] = []) {
  const q = correctSpelling(query.normalize("NFKC")).toLowerCase();
  const raw = terms(q);
  const queryTerms = new Set([...raw, ...aliases.filter(([re]) => re.test(q)).flatMap(([, words]) => [...terms(words)])]);
  return passages
    .map((p) => {
      const named = p.group.keys.some((k) => {
        const key = k.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
        return key.length > 2 && new RegExp("(?:^|\\W)" + key + "(?:$|\\W)").test(q);
      });
      const score = [...queryTerms].reduce((v, w) =>
        v + (weights.get(w) ?? 1) * (p.cue.has(w) ? (raw.has(w) ? 1.3 : 1) : p.body.has(w) ? 0.46 : 0), 0);
      return { p, score: score + (named ? 2.5 : 0) + (score > 0 && boost.includes(p.group.id) ? 3 : 0) };
    })
    .filter((r) => r.score >= 1.85)
    .sort((a, b) => b.score - a.score || (a.p.index - b.p.index));
}
export function relevantPassages(question: string, previousQuestions: string[] = [], limit = 8): AskPassage[] {
  // Kush's health, private personal data and things the corpus does not
  // contain get no passages, so the model cannot answer from a nearby one.
  if (declineReason(question)) return [];
  const previous = previousQuestions.at(-1);
  const last = previous && !declineReason(previous) ? previous : undefined;
  const lastMatch = last ? safeFind(last) : null;
  const main = safeFind(question, lastMatch?.context ?? []);
  const picked: (typeof passages)[number][] = [];
  const add = (p: (typeof passages)[number] | undefined, cap = limit) => {
    if (p && !picked.includes(p) && picked.length < cap) picked.push(p);
  };
  for (const p of matchedPassages(main)) add(p);
  // A follow-up with no subject of its own prefers passages from the previous subject.
  const followup = !!last && (!main?.records.length || main.guide.route === "context");
  for (const { p } of rankPassages(question, followup ? lastMatch?.context : [])) add(p, 6);
  // A follow-up such as "what are its limits?" keeps the previous subject in view.
  if (last) {
    for (const p of matchedPassages(lastMatch).slice(0, 2)) add(p);
    if (picked.length < 4) for (const { p } of rankPassages(last).slice(0, 2)) add(p);
  }
  // With little or nothing relevant, give the model enough context to say what it can answer.
  if (picked.length < 2) for (const id of ["biography-p01", "cv-p01"]) add(passageById.get(id));
  return picked.slice(0, limit).map(toAskPassage);
}
export const corpusTopics = corpus.map((group) => group.title);
