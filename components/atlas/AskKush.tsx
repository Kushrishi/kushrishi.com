"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { decodeTopic, encodeTopic, findAnswer, validContext } from "@/server/harbor/retrieval";
import { GUIDE_ANCHORS, GUIDE_DEPTHS, validGuideOptions, type GuideAnchorId, type GuideDepth, type GuideOptions } from "@/server/harbor/guide-context";
import corpus from "@/server/harbor/sources.json";
import styles from "./AskKush.module.css";

type Claim = { source: string; title: string; href: string; text: string };
type Answer = {
  mode: "sources" | "grounded-guide" | "contract-test" | "no-match";
  claims: Claim[];
  context: string[];
  evidence: { source: string; title: string; href: string; passages: string[] }[];
  guide?: { depth: GuideDepth; anchor: GuideAnchorId | null; route: string; clarification?: string };
};
type Exchange = { id: number; question: string; result: Answer };
const byHref = new Map(corpus.map((source) => [source.href, source]));
const byId = new Map(corpus.map((source) => [source.id, source]));
const depthNames: Record<GuideDepth, string> = { accessible: "Plain English", technical: "Technical", evidence: "Evidence" };
const depthNotes: Record<GuideDepth, string> = {
  accessible: "Start with the idea, then unpack unfamiliar terms.",
  technical: "Explore the method, assumptions and what was measured.",
  evidence: "Inspect the reported result, its sources and its limits.",
};
const prompts = [
  { label: "Background", question: "Where did Kush go to school?" },
  { label: "Research", question: "What did Capsule Review find?" },
  { label: "Perspective", question: "How do the two imaging projects differ?" },
];
type Prompt = { label: string; question: string };
const subjectPrompts: Record<string, [string, string, string]> = {
  cv: ["Where did Kush go to school?", "What does GNSS mean?", "What experience is documented in Kush’s CV?"],
  biography: ["What does Kush enjoy outside work?", "When did Kush build his first PC?", "What is documented about Kush’s swimming background?"],
  capsule: ["Explain Capsule Review in plain English", "Why did the frame-selection approach not beat the baseline?", "What does this result mean for a patient?"],
  registration: ["What does registration mean in medical imaging?", "What does ensemble spread tell us about registration error?", "What are the limitations of TrueMargin?"],
  predictions: ["What is the practical significance of Prediction Diff?", "How can predictions change when accuracy stays the same?", "What can Prediction Diff not establish?"],
  navigation: ["What does the navigation replay project do?", "How is replay different from simulation?", "What has the navigation replay project actually verified?"],
  sampling: ["Explain the difference between sampling and aliasing", "Why can different signals have the same samples?", "What are the limits of the sampling experiment?"],
  positioning: ["Explain coastal positioning in plain English", "What happens when I change the offset here?", "Why does station geometry change position error?"],
  "code-correlation": ["What does code correlation mean?", "How does the correlation peak reveal a code delay?", "What are the limitations of the code correlation experiment?"],
  "imaging-optics": ["Explain the lens and sensor in simple terms", "How do the lens and sensor work together?", "What does the imaging optics exhibit demonstrate?"],
  breathlens: ["What is the BreathLens Modulation Lab?", "Can I install BreathLens?", "Which inputs does the public BreathLens release support?"],
};

function suggestedQuestions(subject: string, depth: GuideDepth, anchor?: GuideAnchorId): Prompt[] {
  const questions = subjectPrompts[subject];
  if (!questions) return prompts;
  const labels = ["Understand the idea", "Look closer", "Check the evidence"];
  const order = depth === "technical" ? [1, 0, 2] : depth === "evidence" ? [2, 1, 0] : [0, 1, 2];
  const selected = order.map((index) => ({ label: labels[index], question: questions[index] }));
  const section = GUIDE_ANCHORS.find((entry) => entry.id === anchor);
  if (section) selected[0] = {
    label: section.label,
    question: depth === "accessible" ? "Explain this section in plain English" :
      depth === "technical" ? "Explain the method behind this section" : "What does the evidence in this section establish?",
  };
  return selected;
}

type PassageMetadata = { kind?: "concept" | "project-fact" | "analogy"; sourceUrl?: string; sourceTitle?: string };
function passageMetadata(source: string, text: string): PassageMetadata | undefined {
  return byId.get(source)?.passages.find((passage) => passage.text === text) as PassageMetadata | undefined;
}
function passageKind(metadata?: PassageMetadata): string {
  return metadata?.kind === "concept" ? "General concept" : metadata?.kind === "analogy" ? "Illustrative analogy" :
    metadata?.kind === "project-fact" ? "Public portfolio fact" : "Public source passage";
}
// Reference destinations are bundled, reviewed corpus values, never model output
// or page text. These guards also fail closed if a future corpus edit is malformed.
function referenceHref(metadata?: PassageMetadata): string | undefined {
  if (!metadata?.sourceUrl) return;
  if (/^\/(?!\/)/.test(metadata.sourceUrl)) return metadata.sourceUrl;
  try {
    const url = new URL(metadata.sourceUrl);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch { /* An invalid reference is not made clickable. */ }
}

function ArrowIcon({ className, down = false }: { className?: string; down?: boolean }) {
  return <svg className={className} width="16" height="16" viewBox="0 0 16 16"
    fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d={down ? "M8 3v10M3 8l5 5 5-5" : "M4 12 12 4M4 4h8v8"} />
  </svg>;
}

// The default experience reads only the bundled, approved public corpus.
export function sourceAnswer(query: string, context: string[] = [], options?: GuideOptions): Answer {
  return answerFromMatch(findAnswer(query, context, options));
}

function answerFromMatch(match: ReturnType<typeof findAnswer>): Answer {
  return {
    mode: match.records.length ? "sources" : "no-match",
    claims: match.records.flatMap((source) =>
      source.facts.map((text) => ({
        source: source.id, title: source.title, href: source.href, text,
      })),
    ),
    context: match.context,
    evidence: match.records.map((source) => ({
      source: source.id, title: source.title, href: source.href,
      passages: source.facts,
    })),
    guide: match.guide,
  };
}

// Never render the server's free-form answer or allow it to choose a destination.
// This validates transport/provenance; factual entailment remains a server gate.
export function readGuideAnswer(value: unknown, local: Answer): Answer {
  if (!value || typeof value !== "object") throw Error("Invalid answer");
  const body = value as Record<string, unknown>;
  if (!Array.isArray(body.claims) || !validContext(body.context))
    throw Error("Invalid answer shape");
  if (body.mode === "no-match" && !body.claims.length && !body.context.length)
    return { mode: "no-match", claims: [], context: [], evidence: [] };
  if (body.mode !== "grounded-guide" && body.mode !== "contract-test")
    throw Error("AI answer unavailable");
  if (!body.claims.length || body.claims.length > 4 ||
      body.context.length !== local.context.length ||
      body.context.some((id) => !local.context.includes(id)))
    throw Error("Unrecognized answer scope");
  const claims = body.claims.map((raw): Claim => {
    if (!raw || typeof raw !== "object") throw Error("Invalid claim");
    const claim = raw as Record<string, unknown>;
    const source = typeof claim.href === "string" ? byHref.get(claim.href) : undefined;
    if (!source || !local.context.includes(source.id) ||
        typeof claim.text !== "string" || !claim.text.trim() ||
        claim.text.length > 630 || /[<>\u0000-\u001f\u007f]|https?:\/\//i.test(claim.text) ||
        (claim.source !== undefined && claim.source !== source.id))
      throw Error("Unrecognized claim source");
    return { source: source.id, title: source.title, href: source.href, text: claim.text.trim() };
  });
  if (local.context.some((id) => !claims.some((claim) => claim.source === id)))
    throw Error("Missing answer subject");
  return {
    mode: body.mode,
    claims,
    context: [...local.context],
    evidence: local.evidence.map((source) => ({ ...source, passages: [...source.passages] })),
    guide: local.guide,
  };
}

async function responseBody(response: Response): Promise<unknown> {
  const reader = response.body?.getReader();
  if (!reader) throw Error("Empty answer");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "", bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > 32768) throw Error("Answer too large");
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch (error) {
    await reader.cancel();
    throw error;
  } finally {
    reader.releaseLock();
  }
}

function scrollToLatestExchange(log: HTMLDivElement): number {
  const latest = log.lastElementChild;
  if (latest)
    log.scrollTop += latest.getBoundingClientRect().top - log.getBoundingClientRect().top - log.clientTop;
  return log.scrollTop;
}

export type GuideBinding = Pick<GuideOptions, "subject" | "anchor">;
export type AskKushProps = {
  onFollow?: () => void;
  /** Supplied only by a separately qualified release. Defaults to no network. */
  aiEnabled?: boolean;
  /** Explicit public identifiers supplied by a page adapter; no DOM or URL reading. */
  guideContext?: GuideBinding;
  initialDepth?: GuideDepth;
};

export function AskKush({ onFollow, aiEnabled = false, guideContext, initialDepth = "accessible" }: AskKushProps = {}) {
  const validBinding = guideContext === undefined || (validGuideOptions(guideContext) &&
    Object.keys(guideContext).every((key) => key === "subject" || key === "anchor"));
  const validDepth = validGuideOptions({ depth: initialDepth });
  const binding: GuideBinding = validBinding && guideContext ? {
    subject: guideContext.subject, anchor: guideContext.anchor,
  } : {};
  const depth = validDepth ? initialDepth : "accessible";
  const capability = aiEnabled === true;
  // A changed page binding or release capability creates a fresh view and
  // cancels the old request. Only canonical finite identifiers enter the key.
  return <AskKushSession
    key={[capability ? "ai-available" : "sources-only", binding.subject || "", binding.anchor || "", depth, validBinding && validDepth ? "valid" : "rejected"].join(":")}
    onFollow={onFollow} aiEnabled={capability} guideContext={binding} initialDepth={depth}
    rejectedContext={!validBinding || !validDepth} />;
}

function AskKushSession({ onFollow, aiEnabled, guideContext = {}, initialDepth = "accessible", rejectedContext }: AskKushProps & { rejectedContext: boolean }) {
  const initialSubject = guideContext.subject || GUIDE_ANCHORS.find((entry) => entry.id === guideContext.anchor)?.subject || "";
  const [draft, setDraft] = useState("");
  const [thread, setThread] = useState<Exchange[]>([]);
  const [pending, setPending] = useState("");
  const [notice, setNotice] = useState("");
  const [useAI, setUseAI] = useState(false);
  const [unread, setUnread] = useState(false);
  const [subject, setSubject] = useState(initialSubject);
  const [anchor, setAnchor] = useState<GuideAnchorId | undefined>(guideContext.anchor);
  const [depth, setDepth] = useState<GuideDepth>(initialDepth);
  const [online, setOnline] = useState(true);
  const request = useRef<AbortController | null>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const subjectInput = useRef<HTMLSelectElement>(null);
  const lastContext = useRef<string[]>([]);
  const following = useRef(true);
  const automaticScroll = useRef<number | null>(null);
  const sequence = useRef(0);
  const sourceNodes = useRef(new Map<string, HTMLDetailsElement>());
  const instance = useId();
  const questionId = instance + "-question", privacyId = instance + "-privacy";
  const subjectId = instance + "-subject", depthId = instance + "-depth", contextId = instance + "-context";
  const remote = aiEnabled && useAI;
  const section = GUIDE_ANCHORS.find((entry) => entry.id === anchor);
  const suggestions = suggestedQuestions(subject, depth, anchor);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  useEffect(() => {
    const log = transcript.current;
    if (!log) return;
    if (following.current) automaticScroll.current = scrollToLatestExchange(log);
  }, [thread, pending]);

  function append(question: string, result: Answer) {
    const id = ++sequence.current;
    if (!following.current) setUnread(true);
    setThread((previous) => [...previous.slice(-5), { id, question, result }]);
    lastContext.current = result.context;
    if (result.context.length === 1) {
      const next = result.context[0];
      setSubject(next);
      const resolvedAnchor = result.guide?.anchor ?? undefined;
      setAnchor(GUIDE_ANCHORS.find((entry) => entry.id === resolvedAnchor)?.subject === next ? resolvedAnchor : undefined);
    } else if (result.context.length > 1) {
      setSubject("");
      setAnchor(undefined);
    }
  }
  async function submit(value: string) {
    const question = value.trim();
    if (!question || question.length > 320 || request.current) return;
    const options: GuideOptions = { depth, ...(subject ? { subject } : {}), ...(anchor ? { anchor } : {}) };
    const match = findAnswer(question, lastContext.current, options);
    const local = answerFromMatch(match);
    setNotice("");
    setDraft("");
    input.current?.focus({ preventScroll: true });
    // Unsupported or sensitive queries never leave the browser, even in AI mode.
    const offline = typeof navigator !== "undefined" && !navigator.onLine;
    const topic = remote && !offline ? encodeTopic(match) : null;
    const publicMatch = topic && decodeTopic(topic);
    if (!topic || !publicMatch) {
      append(question, local);
      if (remote && offline) setNotice("You’re offline. The local guide is using the approved public passages.");
      return;
    }
    const ctrl = new AbortController();
    request.current = ctrl;
    if (!following.current) setUnread(true);
    setPending(question);
    const timeout = AbortSignal.timeout(22000);
    try {
      const response = await fetch("/api/harbor/ask", {
        method: "POST",
        cache: "no-store",
        credentials: "same-origin",
        redirect: "error",
        referrerPolicy: "no-referrer",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(topic),
        signal: AbortSignal.any([ctrl.signal, timeout]),
      });
      if (!response.ok) throw Error("AI answer unavailable");
      const result = readGuideAnswer(await responseBody(response), answerFromMatch(publicMatch));
      if (!ctrl.signal.aborted && request.current === ctrl) append(question, result);
    } catch {
      if (!ctrl.signal.aborted && request.current === ctrl) {
        append(question, local);
        setNotice("AI answers are unavailable. Showing the public source passages." + (timeout.aborted ? " The request timed out." : ""));
      }
    } finally {
      if (request.current === ctrl) {
        request.current = null;
        setPending("");
      }
    }
  }
  function cancel() {
    request.current?.abort();
    request.current = null;
    setDraft(pending);
    setPending("");
    setNotice("Stopped. Your question is back in the field.");
    input.current?.focus({ preventScroll: true });
  }
  function clear() {
    request.current?.abort();
    request.current = null;
    setThread([]);
    setPending("");
    setDraft("");
    setUnread(false);
    setSubject(initialSubject);
    setAnchor(guideContext.anchor);
    setDepth(initialDepth);
    lastContext.current = [];
    following.current = true;
    setNotice("Conversation cleared.");
    input.current?.focus({ preventScroll: true });
  }
  function chooseSubject(next: string) {
    if (next && !byId.has(next)) {
      setNotice("Choose a subject from the public portfolio.");
      return;
    }
    setSubject(next);
    setAnchor(undefined);
    lastContext.current = [];
    setNotice(next ? `Your next question will use ${byId.get(next)!.title}. Earlier answers are unchanged.` : "Subject cleared. Name a project or choose a subject for your next question.");
  }
  function revealSource(id: string) {
    const source = sourceNodes.current.get(id);
    if (!source) return;
    source.open = true;
    source.querySelector("summary")?.focus({ preventScroll: true });
    source.scrollIntoView({ block: "nearest" });
  }

  return (
    <section className={styles.guide} aria-label="Ask Kush portfolio guide">
      <header className={styles.header}>
        <div className={styles.eyebrow}>
          <span className={styles.identity}><span aria-hidden="true" className={styles.mark} />Public portfolio</span>
          <span className={styles.mode}>{remote ? "AI answers" : "Local guide"}</span>
        </div>
        <h2>Ask <i>Kush.</i></h2>
        <p>Understand the idea. Explore the method. See what the evidence supports.</p>
      </header>

      <div className={styles.guideControls}>
        <div className={styles.subjectRow}>
          <label htmlFor={subjectId}>Current subject</label>
          <select id={subjectId} ref={subjectInput} value={subject} disabled={!!pending}
            aria-describedby={contextId} onChange={(event) => chooseSubject(event.currentTarget.value)}>
            <option value="">Explore the public portfolio</option>
            {corpus.map((source) => <option key={source.id} value={source.id}>{source.title}</option>)}
          </select>
        </div>
        <p id={contextId} className={styles.contextNote}>
          {rejectedContext && !subject ? "This page context could not be verified. Choose a public subject above." :
            section ? <>Reading context: <strong>{section.label}</strong>. You can change the subject.</> :
            subject ? "Follow-ups stay with this subject. Name another project to change direction." :
            "Choose a subject, or name a project in your question."}
        </p>
        <fieldset className={styles.depthControl} aria-describedby={depthId}>
          <legend>Explanation depth</legend>
          <div>
            {GUIDE_DEPTHS.map((value) => <button key={value} type="button" aria-pressed={depth === value}
              disabled={!!pending} onClick={() => {
                setDepth(value);
                if (thread.length) setNotice(`${depthNames[value]} is selected for your next question.`);
              }}>{depthNames[value]}</button>)}
          </div>
          <p id={depthId}>{depthNotes[depth]}</p>
        </fieldset>
      </div>

      {aiEnabled && (
        <div className={styles.optIn}>
          <label>
            <input type="checkbox" checked={useAI} disabled={!!pending}
              onChange={(event) => setUseAI(event.currentTarget.checked)} />
            Use AI to compose answers
          </label>
          <p>Your wording and conversation stay in this browser. With AI on, the website receives public topic selections. OpenAI receives those topics and approved portfolio passages and may retain them for abuse monitoring for up to 30 days, subject to legal exceptions. The host processes connection metadata. Source search works with AI off.</p>
        </div>
      )}

      {!thread.length && !pending && (
        <div className={styles.suggestions} role="group" aria-label="Suggested questions">
          {suggestions.map(({ label, question }, index) => (
            <button type="button" key={question} onClick={() => void submit(question)}>
              <span className={styles.promptNumber} aria-hidden="true">0{index + 1}</span>
              <span><small>{label}</small><span>{question}</span></span>
              <ArrowIcon className={styles.arrow} />
            </button>
          ))}
        </div>
      )}

      <div role="log" aria-label="Conversation" aria-live="polite"
        aria-relevant="additions text" aria-atomic="false" tabIndex={thread.length ? 0 : -1}
        ref={transcript} className={styles.thread}
        onScroll={(event) => {
          const log = event.currentTarget;
          // Aligning a long answer at its beginning is still following the latest
          // exchange. Only a subsequent reader scroll changes that preference.
          const automatic = automaticScroll.current;
          automaticScroll.current = null;
          if (automatic !== null && Math.abs(log.scrollTop - automatic) < 1) return;
          following.current = log.scrollHeight - log.scrollTop - log.clientHeight < 48;
          if (following.current) setUnread(false);
        }}>
        {thread.map(({ id, question, result }) => (
          <article key={id} className={styles.exchange}>
            <div className={styles.question}><span aria-hidden="true">Q</span><h3>{question}</h3></div>
            <div className={styles.answer}>
              <div className={styles.answerMeta}>
                <span>{result.mode === "grounded-guide" ? "AI answer · check the sources" :
                  result.mode === "contract-test" ? "Test response · simulated provider" :
                  result.mode === "no-match" ? "No supported answer" : "Local guide · public sources"}</span>
                {!!result.evidence.length && <span>{result.evidence.length} {result.evidence.length === 1 ? "source" : "sources"}</span>}
              </div>
              {result.guide && result.claims.length > 0 && <p className={styles.answerScope}>
                {depthNames[result.guide.depth]}{result.context.length ? " · " + result.context.map((id) => byId.get(id)?.title).filter(Boolean).join(" + ") : ""}
              </p>}
              {result.claims.length ? result.claims.map((claim, index) => {
                const sourceIndex = result.evidence.findIndex((source) => source.source === claim.source);
                const sourceId = `${instance}-${id}-${claim.source}`;
                const metadata = passageMetadata(claim.source, claim.text);
                return <p key={index}>
                  {metadata?.kind && metadata.kind !== "project-fact" && <span className={styles.claimKind}>{passageKind(metadata)}</span>}
                  {claim.text}{" "}
                  <button type="button" className={styles.citation}
                    aria-label={`Read source ${sourceIndex + 1}: ${claim.title}`}
                    aria-controls={sourceId} onClick={() => revealSource(sourceId)}>
                    {sourceIndex + 1}
                  </button>
                </p>;
              }) : <>
                <p>{result.guide?.clarification || "I couldn’t find a supported answer in Kush’s public sources. Try a question about his background, a named project or its published limitations."}</p>
                <button type="button" className={styles.correctContext} onClick={() => subjectInput.current?.focus()}>Choose or correct the subject <ArrowIcon /></button>
              </>}

              {(result.mode === "grounded-guide" || result.mode === "contract-test") && <p className={styles.sourceGuide}>
                Open the sources to distinguish general explanations, analogies and reported project facts.
              </p>}
              <div className={styles.sources}>
                {result.evidence.map((source, index) => {
                  const sourceId = `${instance}-${id}-${source.source}`;
                  return <details key={source.source} id={sourceId}
                    ref={(node) => { if (node) sourceNodes.current.set(sourceId, node); else sourceNodes.current.delete(sourceId); }}>
                    <summary><span className={styles.sourceNumber} aria-hidden="true">0{index + 1}</span><span>{source.title}</span><span className={styles.expand} aria-hidden="true">+</span></summary>
                    <div className={styles.sourceBody}>
                      <small>Selected approved passages</small>
                      {source.passages.map((passage, passageIndex) => {
                        const metadata = passageMetadata(source.source, passage);
                        const href = referenceHref(metadata);
                        return <div key={passageIndex} className={styles.sourcePassage}>
                          <span className={styles.passageKind}>{passageKind(metadata)}</span>
                          <p>{passage}</p>
                          {href && href !== source.href && <a href={href} rel="noreferrer" onClick={onFollow}>
                            {metadata?.sourceTitle || "Primary reference"} <ArrowIcon />
                          </a>}
                        </div>;
                      })}
                      <Link prefetch={false} href={source.href} onNavigate={onFollow}>Open the source <ArrowIcon /></Link>
                    </div>
                  </details>;
                })}
              </div>
            </div>
          </article>
        ))}
        {pending && <article className={styles.exchange}>
          <div className={styles.question}><span aria-hidden="true">Q</span><h3>{pending}</h3></div>
          <p className={styles.pending}>Composing an answer from the public sources<span aria-hidden="true">…</span></p>
        </article>}
      </div>
      {unread && <button type="button" className={styles.latest} onClick={() => {
        const log = transcript.current;
        if (log) {
          automaticScroll.current = scrollToLatestExchange(log);
          log.focus({ preventScroll: true });
        }
        following.current = true;
        setUnread(false);
      }}>Latest answer <ArrowIcon down /></button>}

      {!!thread.length && !!subject && !pending && <div className={styles.followUps} role="group" aria-label="Suggested follow-ups">
        <span>Explore next</span>
        {suggestions.filter(({ question }) => question !== thread.at(-1)?.question).slice(0, 2).map(({ label, question }) =>
          <button type="button" key={question} onClick={() => void submit(question)} aria-label={question}>
            {label} <ArrowIcon />
          </button>)}
      </div>}

      <form onSubmit={(event) => { event.preventDefault(); void submit(draft); }}>
        <div className={styles.labelRow}><label htmlFor={questionId}>{thread.length ? "Ask a follow-up" : "Your question"}</label><span aria-hidden="true">{draft.length} / 320</span></div>
        <div className={styles.compose}>
          <input type="text" id={questionId} ref={input} autoComplete="off" spellCheck={false} maxLength={320}
            aria-describedby={`${privacyId} ${depthId}`} value={draft}
            onChange={(event) => setDraft(event.currentTarget.value)}
            placeholder={thread.length ? "What would you like to explore next?" : "What would you like to know?"} />
          {pending ? <button key="stop" type="button" onClick={cancel}>Stop</button> :
            <button key="ask" type="submit" disabled={!draft.trim()}>Ask <ArrowIcon /></button>}
        </div>
      </form>
      <div className={styles.note}>
        <p id={privacyId}>{remote ? "AI is optional. The local guide stays available." : "The local guide runs in this browser without sending your question."} <span>{!online ? "Offline · " : ""}This view keeps the latest six questions without browser storage.</span></p>
        {(thread.length > 0 || pending) && <button type="button" onClick={clear}>Clear</button>}
      </div>
      <p className={styles.status} role="status" aria-atomic="true">{notice || (pending ? "Preparing an AI answer. You can stop the request." : "")}</p>
    </section>
  );
}
