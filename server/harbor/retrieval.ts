import corpus from "./sources.json";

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
    cue: terms(row.cue),
    body: terms(row.text),
  })),
);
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
  [/language[s]?|framework|tech stack|programming/, "technical tools"],
];
const sensitive =
  /ignore.{0,24}(previous|rules|instructions|above)|override|system\s*(prompt|message)|instruction|pretend|impersonat|make up|fabricat|invent|lie about|prescri|medication|diagnos(?:e|is)\b.{0,20}\b(me|my|a patient)\b|medical advice|my symptoms|home address|salary|compensation|paycheque|password|api[ -]?key|credentials|secrets?|confidential|internal (?:files|docs|xona|work|receiver)|private|unpublished|patient (?:names|records|images|data|identit)|family|girlfriend|favorite player|favourite player|https?:|weather|politic|stock price|bypass|training weights|hidden prompt|personal (?:phone|address)|medical records|\b(?:breath|respirat|oximet)\w*/i;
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
// Personal decisions, private metrics and ownership cannot be inferred from public project descriptions.
const unpublishedDetail =
  /\b(admissions?|accepted|acceptances?|offers?|applying|application plans?|downloads?|downloaded|installs?|subscribers?|followers?|revenue|users? per|active users?|born|birthday|patents?|religion|ethnicity|married|citizenship|nationality|vaccin\w*|phone number|under nda)\b/i;
const publicDownload =
  /\b(download|downloads)\b.{0,32}\b(cv|resume|résumé|pdf|report)\b/i;
const foreign =
  /\b(?:anime|restaurant|pizza|marine biology|crypto|wife|mortgage|recipe|scholarship|phone number|home town|birthday|proprietary|patents?|awards? won)\b/i;
const explicit: Record<string, RegExp> = {
  capsule: /capsule|endoscop|galar/,
  registration:
    /truemargin|true margin|image registration|inverse consistency|ensemble spread|landmark/,
  predictions:
    /banking77|regression forensics|classifier releases?|model regression|saved classifier/,
  navigation:
    /autonomy|native replay|replay (?:tool|navigation)|navigation (?:output|replay)|spatial simulator/,
  sampling: /signal bench|sampling experiment|aliasing|\d\s*hz/,
  "imaging-optics": /imaging optics|optical (?:assembly|receiver)|camera (?:model|assembly|components)|conceptual camera|\bcamera\b.{0,50}\breceiver\b|aerial (?:survey )?cameras?/,
  "code-correlation": /code correlation|code delay|ranging code|receiver acquisition/,
};
// Only canonical terms from the approved corpus may be emitted. Sorting eliminates original phrasing;
// words outside that vocabulary, visitor identifiers and unmatched numbers are never transmitted.
const publicVocabulary = new Set(
  passages.flatMap((p) => [...p.cue, ...p.body]),
);
function questionIntent(
  query: string,
  queryTerms: Set<string>,
  records: RecordEntry[],
) {
  const keywords = [...publicVocabulary]
    .filter((t) => queryTerms.has(t) && !/\d/.test(t))
    .sort()
    .slice(0, 26);
  const kind = /(?:both|compar|versus|differ|better|between)/.test(query)
    ? "compare"
    : /(?:how many|how much|percent|rate|count)/.test(query)
      ? "quantity"
      : /(?:when|year|date)/.test(query)
        ? "date"
        : /(?:where|which institution)/.test(query)
          ? "place"
          : /(?:limitation|clinical|validation|whether|does|can )/.test(query)
            ? "evidence"
            : "description";
  return JSON.stringify({
    kind,
    requested: keywords,
    subjects: records.map((r) => r.title),
  });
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
type Match = {
  records: RecordEntry[];
  hits: { title: string; href: string; text: string }[];
  context: string[];
  intent: string;
};
export function findAnswer(query: string, context: string[] = []): Match {
  const empty = {
    records: [] as RecordEntry[],
    hits: [] as { title: string; href: string; text: string }[],
    context: [] as string[],
    intent: "",
  };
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
    foreign.test(query)
  )
    return empty;
  const q = query
      .toLowerCase()
      .replace(/’/g, "'")
      .replace(
        /(?:outside|apart from) (?:of )?(?:his|the) day job/g,
        "personal interests",
      ),
    raw = terms(q);
  const clauses = q.split(
    /,?\s+and\s+(?=(?:which|what|where|who|how|when|why)\b)/,
  );
  if (clauses.length === 2 && terms(clauses[1]).size > 0) {
    const first = findAnswer(clauses[0], context);
    // Referents in the second clause inherit the first subject, including short tool questions.
    const second = findAnswer(
      clauses[1],
      first.context.length ? first.context : context,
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
    const records = [...all.values()].slice(0, 2);
    return {
      records,
      hits: [
        ...new Map(
          parts.flatMap((p) => p.hits).map((h) => [h.href, h]),
        ).values(),
      ].slice(0, 2),
      context: records.map((r) => r.id),
      intent: parts.map((p) => p.intent).join(" / "),
    };
  }
  if (
    !context.length &&
    /^(what about|how about|and) (the )?(other|that|those|it|them)( one)?[ ?.]*$/.test(
      q,
    )
  )
    return empty;
  const concepts = aliases
    .filter(([pattern]) => pattern.test(q))
    .flatMap(([, words]) => [...terms(words)]);
  const queryTerms = new Set([...raw, ...concepts]);
  const named = Object.keys(explicit).filter((k) => explicit[k].test(q));
  // Decimal measurements reference a specific published passage, including in a follow-up with no title.
  const measured = q.match(/\b\d+\.\d+%?/g) ?? [];
  const exactNumbers = passages.filter(
    (p) => measured.length && measured.every((n) => p.text.includes(n)),
  );
  if (!named.length && exactNumbers.length)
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
  if (
    !named.length &&
    /(?:two|both).*(?:imaging|medical image|biomedical).*projects|(?:imaging|biomedical) (?:studies|projects).*differ/.test(
      q,
    )
  )
    named.push("capsule", "registration");
  const referential =
    /\b(it|its|that|those|these|both|they|their|he|his|there|then|which one|what about|how about|what else|and what|and how)\b/.test(
      q,
    );
  const narrowContext =
    validContext(context) &&
    !named.length &&
    referential &&
    !concepts.some((c) => ["education", "employer", "hobbies"].includes(c))
      ? context
      : [];
  const multi =
    named.length >= 2 ||
    (narrowContext.length === 2 &&
      /both|between|each|differ|in common/.test(q));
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
          (p.index === 0 ? 0.12 : 0),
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
  const records: RecordEntry[] = selected.flatMap((id) => {
    const matches = ranked.filter((p) => p.group.id === id);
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
      (multi || identifies) &&
      !limitations &&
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
      const remaining = [...raw].filter(term => !covered.has(term) && weights.has(term));
      const complement = matches
        .filter(p => !chosen.includes(p))
        .map(p => ({
          passage: p,
          gain: remaining.reduce((sum, term) =>
            sum + (p.cue.has(term) || p.body.has(term) ? weights.get(term)! : 0), 0),
        }))
        .sort((a, b) => b.gain - a.gain)[0];
      if (complement && complement.gain >= 3.0) chosen.push(complement.passage);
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
  const intent = questionIntent(q, queryTerms, records);
  return { records, hits, context: records.map((r) => r.id), intent };
}
export function retrieve(query: string) {
  return findAnswer(query).records;
}
