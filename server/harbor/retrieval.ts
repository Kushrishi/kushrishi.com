import corpus from "./sources.json";
import { GUIDE_ANCHORS, GUIDE_DEPTHS, validGuideOptions, type GuideAnchorId, type GuideDepth, type GuideOptions } from "./guide-context";
export { GUIDE_ANCHORS, GUIDE_DEPTHS, validGuideOptions } from "./guide-context";
export type { GuideAnchorId, GuideDepth, GuideOptions } from "./guide-context";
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
function terms(text: string) {
  return new Set(
    split(text)
      .filter((w) => !stop.has(w))
      .map((w) => (w.length > 5 ? w.replace(/(?:ing|ed|s)$/, "") : w)),
  );
}
const passages = corpus.flatMap((group) =>
  group.passages.map((row, index) => ({
    group,
    index,
    text: row.text,
    row,
    cue: terms(row.cue),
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
// Only canonical terms from the approved corpus may be emitted. Sorting eliminates original phrasing;
// words outside that vocabulary, visitor identifiers and unmatched numbers are never transmitted.
const publicVocabulary = new Set(
  passages.flatMap((p) => [...p.cue, ...p.body]),
);
// Teaching and navigation words describe how to answer, not what evidence
// supports a new question. A selected page must not manufacture that support.
const contextRequestWords = terms(
  "explain explanation describe description mean meaning define definition plain English simple simply technical technically detail details more like no engineering background project overview purpose section graph plot figure method behind evidence establish show source sources find found finding findings result results outcome outcomes performance limit limits limitation limitations caveat caveats reproduce reproduction reproducibility care significance practical interpret interpretation value values main why how here there work happen happens should compare comparison difference different differ better both each one other",
);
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
  const leavesSubject = Boolean(selectedSubject) && !named.length && !referential && !educationalFollowup &&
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

// Enforce the same source allowlist at the provider boundary, including direct
// evaluator callers. A valid source ID cannot authorize substituted evidence.
export function approvedRecords(records: RecordEntry[]): boolean {
  return Array.isArray(records) && records.length > 0 && records.length <= 2 &&
    records.every(r => !!r && typeof r === "object" && !Array.isArray(r)) &&
    new Set(records.map(r => r.id)).size === records.length && records.every(r => {
      const group = corpus.find(g => g.id === r.id);
      return !!group && Object.keys(r).sort().join() === "facts,href,id,title" && r.title === group.title && r.href === group.href &&
        Array.isArray(r.facts) && r.facts.length > 0 && r.facts.length <= 3 &&
        new Set(r.facts).size === r.facts.length &&
        r.facts.every(f => group.passages.some(p => p.text === f));
    });
}

export function publicIntent(value: unknown, records: RecordEntry[]): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const plan = value as Record<string, unknown>;
  const names = Object.keys(plan).sort().join();
  const modern = names === "anchor,depth,kind,requested,subjects";
  // Legacy internal intents remain typed for the preserved evaluator. HTTP v1
  // envelopes are rejected below; a public client must migrate atomically.
  if (!modern && names !== "kind,requested,subjects") return false;
  const anchor = modern && plan.anchor !== null ? GUIDE_ANCHORS.find(a => a.id === plan.anchor) : undefined;
  return typeof plan.kind === "string" && topicKinds.some(k => k === plan.kind) &&
    (!modern || (GUIDE_DEPTHS.some(d => d === plan.depth) &&
      (plan.anchor === null || (!!anchor && records.some(r => r.id === anchor.subject))))) &&
    Array.isArray(plan.requested) && plan.requested.length <= 26 &&
    plan.requested.every(x => typeof x === "string" && /^[a-z]{1,30}$/.test(x) && publicVocabulary.has(x)) &&
    JSON.stringify(plan.requested) === JSON.stringify([...new Set(plan.requested)].sort()) &&
    Array.isArray(plan.subjects) && JSON.stringify(plan.subjects) === JSON.stringify(records.map(r => r.title));
}

// Broaden evidence only for an already identified single public subject.
// Comparisons retain their selected passages to leave room for verification.
export function expandSingleSubject(records: RecordEntry[]): RecordEntry[] {
  if (records.length !== 1) return records;
  const record = records[0];
  const group = corpus.find((g) => g.id === record.id && g.href === record.href);
  const facts = group?.passages.map((p) => p.text);
  if (!facts || !record.facts.every((fact) => facts.includes(fact))) return records;
  return [{ ...record, facts }];
}

// Schema 2 binds public evidence and a separately pinned finite context registry.
// Legacy numeric indices must not be interpreted against the new dictionary.
export const topicCorpus = "43522561286c038066c13d807a30782435ed3cab2a5aa8d61dfb760809b1f60d";
export const topicKinds = ["compare", "quantity", "date", "place", "evidence", "description", "explanation", "relevance"] as const;
export const topicContract = "e4e9860cecbc4ad7249c6e3f25dc19ae485c870615cc81b2aa81e8e9470882a9";
export const topicContractDefinition = { version: 2, depths: GUIDE_DEPTHS,
  anchors: GUIDE_ANCHORS.map(a => ({ id: a.id, subject: a.subject })), kinds: topicKinds };
const dictionary = [...publicVocabulary].filter(word => /^[a-z]{1,30}$/.test(word)).sort();
const dictionaryIndex = new Map(dictionary.map((word, index) => [word, index]));
const subjectWords = corpus.map(group => new Set(passages.filter(p => p.group.id === group.id).flatMap(p => [...p.cue, ...p.body])));
export type TopicEnvelope = { version: 2; corpus: string; contract: string; kind: number;
  depth: number; anchor: number | null; selections: { group: number; passages: number[] }[]; terms: number[] };
function indexIn(value: unknown, size: number): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value < size;
}
function orderedIndices(value: unknown, size: number, min: number, max: number): value is number[] {
  return Array.isArray(value) && value.length >= min && value.length <= max &&
    value.every((n, i) => indexIn(n, size) && (i === 0 || n > value[i - 1]));
}
function shape(value: unknown, names: string[]): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) &&
    Object.keys(value).length === names.length && names.every((name, index) => Object.keys(value)[index] === name);
}

// No raw question, visitor history, arbitrary text, DOM, URL or query data is sent.
export function encodeTopic(match: Match): TopicEnvelope | null {
  if (!approvedRecords(match.records)) return null;
  let intent: Record<string, unknown>;
  try { intent = JSON.parse(match.intent); } catch { return null; }
  if (!publicIntent(intent, match.records)) return null;
  const depth = intent.depth ?? "accessible", anchor = intent.anchor ?? null;
  if (!GUIDE_DEPTHS.some(d => d === depth)) return null;
  const anchorIndex = anchor === null ? null : GUIDE_ANCHORS.findIndex(a => a.id === anchor);
  if (anchorIndex !== null && anchorIndex < 0) return null;
  const selections = match.records.map(record => {
    const group = corpus.findIndex(source => source.id === record.id), rows = corpus[group].passages;
    return { group, passages: record.facts.map(fact => rows.findIndex(row => row.text === fact)).sort((a,b) => a-b) };
  }).sort((a,b) => a.group-b.group);
  const terms = (intent.requested as string[]).filter(word => selections.some(s => subjectWords[s.group].has(word))).map(word => dictionaryIndex.get(word)!);
  return { version: 2, corpus: topicCorpus, contract: topicContract, kind: topicKinds.indexOf(intent.kind as (typeof topicKinds)[number]),
    depth: GUIDE_DEPTHS.indexOf(depth as GuideDepth), anchor: anchorIndex, selections, terms };
}

export function decodeTopic(input: unknown): Match | null {
  if (!shape(input, ["version", "corpus", "contract", "kind", "depth", "anchor", "selections", "terms"]) ||
      input.version !== 2 || input.corpus !== topicCorpus || input.contract !== topicContract ||
      !indexIn(input.kind, topicKinds.length) || !indexIn(input.depth, GUIDE_DEPTHS.length) ||
      !(input.anchor === null || indexIn(input.anchor, GUIDE_ANCHORS.length)) ||
      !Array.isArray(input.selections) || input.selections.length < 1 || input.selections.length > 2 ||
      !orderedIndices(input.terms, dictionary.length, 0, 26)) return null;
  let previous = -1;
  const groups: number[] = [], records: RecordEntry[] = [];
  for (const entry of input.selections) {
    if (!shape(entry, ["group", "passages"]) || !indexIn(entry.group, corpus.length) || entry.group <= previous) return null;
    const group = corpus[entry.group];
    if (!orderedIndices(entry.passages, group.passages.length, 1, 3)) return null;
    groups.push(entry.group); previous = entry.group;
    records.push({ id: group.id, href: group.href, title: group.title, facts: entry.passages.map(index => group.passages[index].text) });
  }
  const requested = input.terms.map(index => dictionary[index]);
  if (requested.some(word => !groups.some(group => subjectWords[group].has(word)))) return null;
  const anchor = input.anchor === null ? null : GUIDE_ANCHORS[input.anchor];
  if (anchor && !records.some(r => r.id === anchor.subject)) return null;
  const guide: GuideState = { depth: GUIDE_DEPTHS[input.depth], anchor: anchor?.id ?? null, route: "selected" };
  const intent = { kind: topicKinds[input.kind], depth: guide.depth, anchor: guide.anchor, requested, subjects: records.map(r => r.title) };
  if (!approvedRecords(records) || !publicIntent(intent, records)) return null;
  const hits = groups.map(index => { const group = corpus[index];
    return { title: group.title, href: group.href, text: group.passages.map(p => p.text).join(" ") }; });
  return { records, hits, context: records.map(r => r.id), intent: JSON.stringify(intent), guide };
}
