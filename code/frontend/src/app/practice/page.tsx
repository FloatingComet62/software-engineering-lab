"use client";

import {
  Activity,
  ArrowRight,
  Flag,
  Globe2,
  Keyboard,
  RotateCcw,
  Timer,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import PracticeCharts, { type TypingBin } from "@/components/practice-charts";
import PracticeShortcuts from "@/components/practice-shortcuts";
import TypingSurface from "@/components/typing-surface";

const passages = [
  "the trick is to keep moving through the corners trust your hands and let the next word come to you every clean line carries a little more speed than the last find the rhythm that lets your fingers stay loose",
  "somewhere between the morning light and the evening sky there is a little space for you to grow follow your curiosity take the scenic route and remember that small beginnings can lead to wonderful things",
  "open the window and let the fresh air in today is a good day to learn something new find joy in the simple things a warm cup of coffee a favorite song and the gentle sound of keys beneath your fingers",
  "under the violet sky the city begins to wake the first train rolls across the river and sunlight catches on the windows above the station everything moves a little faster once the streets fill with people",
  "there is a moment when a familiar road becomes something new a turn you usually miss a light through the trees or a quiet little place to stop before the rest of the journey unfolds in front of you",
  "the workshop smelled of coffee and fresh paper every tool was back in its place except the little brass key that opened the side door nobody remembered moving it but everyone knew where to look",
];

const bestKey = "iseeitype-practice-best";
type Mode = "time" | "words";

export default function Practice() {
  const input = useRef<HTMLTextAreaElement>(null);
  const [mode, setMode] = useState<Mode>("time");
  const [duration, setDuration] = useState(30);
  const [wordCount, setWordCount] = useState(25);
  const [round, setRound] = useState(0);
  const [resetCount, setResetCount] = useState(0);
  useLayoutEffect(() => {
    if (resetCount) input.current?.focus({ preventScroll: true });
  }, [resetCount]);
  const [value, setValue] = useState("");
  const [started, setStarted] = useState<number | null>(null);
  const [ended, setEnded] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [best, setBest] = useState(0);
  const [recordBroken, setRecordBroken] = useState(false);
  const [strokes, setStrokes] = useState<{
    hits: number;
    misses: number;
    bins: TypingBin[];
  }>({ hits: 0, misses: 0, bins: [] });
  const [previousRun, setPreviousRun] = useState<{
    bins: TypingBin[];
    elapsed: number;
    wpm: number;
  } | null>(null);
  const replayTarget = previousRun?.wpm ?? null;
  const finishHeading = useRef<HTMLHeadingElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (ended) finishHeading.current?.focus({ preventScroll: true });
  }, [ended]);

  const corpus = passages
    .slice(round)
    .concat(passages.slice(0, round))
    .join(" ");
  const text =
    mode === "words"
      ? corpus.split(" ").slice(0, wordCount).join(" ")
      : `${corpus} `.repeat(4).trimEnd();
  const correct = Array.from(value).filter(
    (char, index) => char === text[index],
  ).length;
  const typed = strokes.hits + strokes.misses;
  const accuracy = typed ? Math.round((strokes.hits / typed) * 100) : 100;
  const wpm =
    elapsed >= 1000 || ended
      ? Math.round((correct * 12_000) / Math.max(1, elapsed))
      : 0;
  const targetWords = text.split(" ");
  const correctWords = ended
    ? value.split(" ").filter((word, i) => word && word === targetWords[i])
        .length
    : 0;
  const progress =
    mode === "time" ? elapsed / (duration * 1000) : value.length / text.length;

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(bestKey));
      if (Number.isFinite(saved) && saved > 0) setBest(saved);
    } catch {}
  }, []);

  useEffect(() => {
    if (started === null || ended) return;
    const timer = window.setInterval(() => {
      const time = performance.now() - started;
      if (mode === "time" && time >= duration * 1000) {
        setElapsed(duration * 1000);
        setEnded(true);
      } else {
        setElapsed(time);
      }
    }, 120);
    return () => window.clearInterval(timer);
  }, [started, ended, mode, duration]);

  useEffect(() => {
    if (!ended || wpm <= best) return;
    let previous = best;
    try {
      const saved = Number(localStorage.getItem(bestKey));
      if (Number.isFinite(saved)) previous = Math.max(best, saved);
    } catch {}
    if (wpm <= previous) {
      setBest(previous);
      return;
    }
    if (previous > 0) setRecordBroken(true);
    setBest(wpm);
    try {
      localStorage.setItem(bestKey, String(wpm));
    } catch {}
  }, [ended, wpm, best]);

  function reset(
    nextMode = mode,
    nextDuration = duration,
    nextWordCount = wordCount,
    replay = false,
  ) {
    setMode(nextMode);
    setDuration(nextDuration);
    setWordCount(nextWordCount);
    setValue("");
    setStarted(null);
    setElapsed(0);
    setStrokes({ hits: 0, misses: 0, bins: [] });
    setEnded(false);
    setRecordBroken(false);
    setPreviousRun(replay ? { bins: strokes.bins, elapsed, wpm } : null);
    if (!replay) setRound((current) => (current + 1) % passages.length);
    setResetCount((count) => count + 1);
  }

  function handleInput(next: string) {
    const now = performance.now();
    const start = started ?? now;
    if (mode === "time" && now - start >= duration * 1000) {
      setElapsed(duration * 1000);
      setEnded(true);
      return;
    }
    if (next.length && started === null) setStarted(start);
    // The selection ends just after the inserted text, including replacements in the middle.
    const caret = input.current?.selectionEnd ?? next.length;
    const oldEnd = caret + value.length - next.length;
    let left = 0;
    while (left < Math.min(caret, oldEnd) && value[left] === next[left]) left++;
    let hits = 0;
    for (let i = left; i < caret; i++) if (next[i] === text[i]) hits++;
    const misses = caret - left - hits;
    const second = Math.floor((now - start) / 1000) + 1;
    const correctInPassage = Array.from(next).filter(
      (char, i) => char === text[i],
    ).length;
    setStrokes((previous) => {
      const last = previous.bins.at(-1);
      const same = last?.second === second;
      const bin = {
        second,
        correctInPassage,
        hits: hits + (same ? last.hits : 0),
        misses: misses + (same ? last.misses : 0),
      };
      return {
        hits: previous.hits + hits,
        misses: previous.misses + misses,
        bins: [...(same ? previous.bins.slice(0, -1) : previous.bins), bin],
      };
    });
    setElapsed(now - start);
    setValue(next);
    if (next.length >= text.length) {
      setElapsed(Math.max(1000, now - start));
      setEnded(true);
    }
  }

  const status = ended
    ? "Run complete"
    : started === null
      ? "Ready to type"
      : "Run in progress";
  const clock =
    mode === "time"
      ? Math.ceil(duration - elapsed / 1000)
      : Math.floor(elapsed / 1000);

  return (
    <main id="main-content" className="pit-shell">
      <section
        className="practice-deck"
        id="practice"
        aria-labelledby="practice-title"
      >
        <div className="deck-heading">
          <div>
            <p className="pit-label">
              <Keyboard size={16} /> SOLO MODE
            </p>
            <h1 id="practice-title">Typing practice</h1>
          </div>
          <span className="practice-language">
            <Globe2 size={14} /> English
          </span>
        </div>
        <div className="practice-grid">
          <div className="practice-console">
            <div className="console-toolbar">
              <fieldset className="console-modes">
                <legend className="sr-only">Practice mode</legend>
                <button
                  type="button"
                  aria-pressed={mode === "time"}
                  onClick={() => reset("time")}
                >
                  <Timer size={15} /> Time
                </button>
                <button
                  type="button"
                  aria-pressed={mode === "words"}
                  onClick={() => reset("words")}
                >
                  <Keyboard size={15} /> Words
                </button>
              </fieldset>
              <fieldset className="console-options" key={mode}>
                <legend className="sr-only">
                  {mode === "time" ? "Test duration" : "Word count"}
                </legend>
                {(mode === "time" ? [15, 30, 60, 120] : [10, 25, 50]).map(
                  (option) => (
                    <button
                      type="button"
                      key={option}
                      aria-label={`${option} ${mode === "time" ? "seconds" : "words"}`}
                      aria-pressed={
                        option === (mode === "time" ? duration : wordCount)
                      }
                      onClick={() =>
                        mode === "time"
                          ? reset(mode, option)
                          : reset(mode, duration, option)
                      }
                    >
                      {option}
                    </button>
                  ),
                )}
              </fieldset>
            </div>
            <div className="console-track">
              <motion.div
                className="console-progress"
                initial={false}
                animate={{ scaleX: Math.min(1, progress) }}
                transition={{
                  duration: reducedMotion ? 0 : 0.15,
                  ease: "linear",
                }}
                aria-hidden="true"
              />
              {ended ? (
                <motion.section
                  className="finish-slip"
                  aria-labelledby="finish-title"
                  initial={
                    reducedMotion ? false : { opacity: 0, y: 10, rotate: -0.7 }
                  }
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 280, damping: 27 }}
                >
                  <header>
                    <h2 id="finish-title" tabIndex={-1} ref={finishHeading}>
                      <Flag size={15} aria-hidden="true" />{" "}
                      {recordBroken ? "New personal best" : "Run complete"}
                    </h2>
                    <span>
                      {mode === "time"
                        ? `${duration} sec`
                        : `${wordCount} words`}
                    </span>
                  </header>
                  <div className="finish-body">
                    <div className="finish-speed">
                      <strong>{wpm}</strong>
                      <span>words per minute</span>
                    </div>
                    <dl>
                      <div>
                        <dt>Accuracy</dt>
                        <dd>{accuracy}%</dd>
                      </div>
                      <div>
                        <dt>Elapsed</dt>
                        <dd>{(elapsed / 1000).toFixed(1)}s</dd>
                      </div>
                      {replayTarget !== null && (
                        <div>
                          <dt>From last run</dt>
                          <dd>
                            {wpm > replayTarget ? "+" : ""}
                            {wpm - replayTarget} WPM
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>
                  <footer>
                    <button
                      type="button"
                      className="mp-primary"
                      onClick={() => reset(mode, duration, wordCount, true)}
                    >
                      <RotateCcw size={14} /> Replay passage
                    </button>
                    <button
                      type="button"
                      className="mp-secondary"
                      onClick={() => reset()}
                    >
                      New passage <ArrowRight size={14} />
                    </button>
                  </footer>
                </motion.section>
              ) : (
                <>
                  <div className="console-status">
                    <output className="pit-label">
                      <span className="track-lamp" />
                      {status}
                    </output>
                    <span className="console-clock" role="timer">
                      {clock}
                      <span aria-hidden="true">s</span>
                      <span className="sr-only"> seconds</span>
                    </span>
                  </div>
                  <TypingSurface
                    disabled={ended}
                    text={text}
                    value={value}
                    inputRef={input}
                    onChange={handleInput}
                    onEscape={reset}
                  />
                  <div className="console-footer">
                    <span>
                      {replayTarget !== null
                        ? `Previous run · ${replayTarget} WPM`
                        : started === null
                          ? "Type to start the clock"
                          : "Typing…"}
                    </span>
                    <button
                      type="button"
                      onClick={() => reset()}
                      aria-label="Restart test"
                    >
                      <kbd>Esc</kbd>
                      <RotateCcw size={15} /> <span>Restart</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
          <aside className="telemetry" aria-labelledby="telemetry-title">
            <h3 id="telemetry-title" className="pit-label">
              <Activity size={16} /> TELEMETRY
            </h3>
            <dl>
              {!ended && (
                <>
                  <div>
                    <dt>Speed</dt>
                    <dd>
                      {wpm}
                      <small> WPM</small>
                    </dd>
                  </div>
                  <div>
                    <dt>Accuracy</dt>
                    <dd>
                      {accuracy}
                      <small>%</small>
                    </dd>
                  </div>
                </>
              )}
              {ended && (
                <>
                  <div>
                    <dt title="All entered characters per minute divided by five">
                      Raw speed
                    </dt>
                    <dd>
                      {Math.round((typed * 12000) / elapsed)}
                      <small> WPM</small>
                    </dd>
                  </div>
                  <div>
                    <dt>Correct words</dt>
                    <dd>{correctWords}</dd>
                  </div>
                </>
              )}
              <div>
                <dt>Personal best</dt>
                <dd>
                  {best || "—"}
                  <small>{best ? " WPM" : ""}</small>
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </section>
      <PracticeCharts
        key={resetCount}
        previousRun={previousRun}
        ended={ended}
        bins={strokes.bins}
        elapsed={elapsed}
        duration={
          ended
            ? Math.max(1, Math.ceil(elapsed / 1000))
            : mode === "time"
              ? duration
              : null
        }
        hits={strokes.hits}
        misses={strokes.misses}
      />
      <PracticeShortcuts />
    </main>
  );
}
