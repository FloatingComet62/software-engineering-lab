"use client";

import {
  ArrowUpRight,
  CalendarDays,
  Flag,
  RotateCcw,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import TypingSurface from "@/components/typing-surface";
import { type ApiErrorBody, api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

type Score = { name: string; durationMs: number; wpm: number };
type Challenge = {
  day: string;
  result: Score | null;
  leaders: (Score & { rank: number })[];
  week: { day: string; wpm: number }[];
};
type Attempt = { attemptId: string; text: string };

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export default function DailyPage() {
  const { data: session, isPending } = authClient.useSession();
  return (
    <DailyChallenge
      key={session?.user.id ?? "guest"}
      signedIn={Boolean(session)}
      isPending={isPending}
    />
  );
}

function DailyChallenge({
  signedIn,
  isPending,
}: {
  signedIn: boolean;
  isPending: boolean;
}) {
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [attempt, setAttempt] = useState<
    (Attempt & { openedAt: number }) | null
  >(null);
  const [elapsed, setElapsed] = useState(0);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const data = await api<Challenge>("/daily", { signal });
      if (!signal?.aborted) {
        setChallenge(data);
        setError("");
      }
    } catch {
      if (!signal?.aborted)
        setError("Could not load the daily challenge. Try again.");
    }
  }, []);

  useEffect(() => {
    if (isPending) return;
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [isPending, load]);

  useEffect(() => {
    if (attempt && !busy) input.current?.focus({ preventScroll: true });
  }, [attempt, busy]);

  useEffect(() => {
    if (!attempt || busy) return;
    const intervalId = window.setInterval(() => {
      setElapsed(Math.floor((performance.now() - attempt.openedAt) / 1000));
    }, 200);
    return () => window.clearInterval(intervalId);
  }, [attempt, busy]);

  async function start() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const next = await api<Attempt>("/daily/start", { method: "POST" });
      setValue("");
      setElapsed(0);
      setAttempt({ ...next, openedAt: performance.now() });
    } catch (err) {
      const failure = err as Partial<ApiErrorBody>;
      if (failure.code === "already_finished") {
        setAttempt(null);
        await load();
      } else {
        setError(
          failure.code
            ? (failure.message ?? "Could not start the run.")
            : "Could not start the run. Try again.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  async function finish(current: Attempt, typed: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const next = await api<Challenge>("/daily/finish", {
        method: "POST",
        body: JSON.stringify({ attemptId: current.attemptId, text: typed }),
      });
      setChallenge(next);
      setAttempt(null);
    } catch (err) {
      const failure = err as Partial<ApiErrorBody>;
      if (
        failure.code === "attempt_expired" ||
        failure.code === "impossible_rate"
      ) {
        setAttempt(null);
        setValue("");
        await load();
      }
      setError(
        failure.code
          ? (failure.message ?? "Could not save your time.")
          : "Could not save your time. Retry to submit this run.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="pit-shell race-shell">
      <div className="race-heading">
        <p className="pit-label">
          <CalendarDays size={16} />{" "}
          {challenge
            ? dateFormat.format(new Date(challenge.day))
            : "DAILY CHALLENGE"}
        </p>
        <h1>
          Daily challenge<span>.</span>
        </h1>
        <p className="intro">
          Type today’s passage and set a time. The board resets at midnight UTC.
        </p>
      </div>
      <div className="daily-grid">
        <section
          className="mp-panel daily-track"
          aria-labelledby="daily-track-title"
        >
          <p className="pit-label">
            <Flag size={15} /> THE PASSAGE
          </p>
          <div className="daily-track-header">
            <h2 id="daily-track-title">
              {challenge?.result
                ? "Run complete"
                : attempt
                  ? "On the clock"
                  : "Set your time"}
            </h2>
            {attempt && (
              <span className="console-clock" role="timer">
                {elapsed}
                <span aria-hidden="true">s</span>
                <span className="sr-only"> seconds</span>
              </span>
            )}
          </div>
          {challenge?.result ? (
            <output className="daily-result">
              <span>
                <strong>{challenge.result.wpm}</strong> WPM
              </span>
              <span>
                <strong>
                  {(challenge.result.durationMs / 1000).toFixed(2)}
                </strong>{" "}
                seconds
              </span>
            </output>
          ) : attempt ? (
            <>
              <p>
                Match the passage exactly. Correct any highlighted characters
                before submitting.
              </p>
              <TypingSurface
                text={attempt.text}
                value={value}
                inputRef={input}
                disabled={busy}
                onChange={(typed) => {
                  setValue(typed);
                  if (typed === attempt.text) void finish(attempt, typed);
                }}
              />
              <div className="daily-actions">
                <button
                  className="mp-secondary"
                  type="button"
                  onClick={start}
                  disabled={busy}
                >
                  <RotateCcw size={14} /> Restart run
                </button>
                {value === attempt.text && (
                  <button
                    className="mp-primary"
                    type="button"
                    onClick={() => finish(attempt, value)}
                    disabled={busy}
                  >
                    {busy ? "Saving…" : "Retry submission"}
                  </button>
                )}
              </div>
            </>
          ) : !challenge ? (
            error ? (
              <button
                className="mp-secondary"
                type="button"
                onClick={() => load()}
              >
                Reload challenge
              </button>
            ) : (
              <output>Loading today’s passage…</output>
            )
          ) : signedIn ? (
            <>
              <p>
                The clock starts as soon as the words appear. Your first
                completed run goes on today’s board.
              </p>
              <button
                type="button"
                className="mp-primary"
                onClick={start}
                disabled={busy}
              >
                {busy ? "Starting…" : "Start run"} <ArrowUpRight size={16} />
              </button>
            </>
          ) : (
            <>
              <p>Sign in to run the daily challenge and post a time.</p>
              <Link className="mp-primary" href="/login?next=/daily">
                Log in <ArrowUpRight size={16} />
              </Link>
              <Link className="mp-secondary" href="/signup?next=/daily">
                Sign up
              </Link>
            </>
          )}
          {error && (
            <p className="mp-error" role="alert">
              {error}
            </p>
          )}
        </section>
        <section
          className="mp-panel daily-board"
          aria-labelledby="daily-board-title"
        >
          <p className="pit-label">
            <Trophy size={15} /> DAILY STANDINGS
          </p>
          <h2 id="daily-board-title">Fastest today</h2>
          {challenge?.leaders.length ? (
            <table className="mp-results">
              <thead>
                <tr>
                  <th scope="col">Rank</th>
                  <th scope="col">Typist</th>
                  <th scope="col">Time</th>
                  <th scope="col">WPM</th>
                </tr>
              </thead>
              <tbody>
                {challenge.leaders.map((leader) => (
                  <tr key={leader.rank}>
                    <td>{leader.rank}</td>
                    <td>{leader.name}</td>
                    <td>{(leader.durationMs / 1000).toFixed(2)}s</td>
                    <td>{leader.wpm}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>
              {challenge
                ? "No times posted yet."
                : "Today’s times will appear here."}
            </p>
          )}
        </section>
      </div>
      {signedIn && challenge && <WeekScorecard challenge={challenge} />}
    </main>
  );
}

const weekday = new Intl.DateTimeFormat("en", {
  weekday: "short",
  timeZone: "UTC",
});

function WeekScorecard({ challenge }: { challenge: Challenge }) {
  const best = Math.max(0, ...challenge.week.map((run) => run.wpm));
  const today = Date.parse(challenge.day);
  return (
    <section className="week-scorecard" aria-labelledby="week-title">
      <header>
        <h2 id="week-title">Your last seven days</h2>
        <span>{challenge.week.length} of 7 days raced</span>
      </header>
      <ol>
        {Array.from({ length: 7 }, (_, i) => {
          const date = new Date(today - (6 - i) * 86400000);
          const day = date.toISOString().slice(0, 10);
          const run = challenge.week.find((entry) => entry.day === day);
          return (
            <li
              key={day}
              data-today={i === 6}
              aria-label={`${dateFormat.format(date)} · ${run ? `${run.wpm} WPM` : "No run"}`}
            >
              <time dateTime={day}>
                {i === 6 ? "Today" : weekday.format(date)}
              </time>
              <div className="week-lane" aria-hidden="true">
                {run && (
                  <i
                    style={{
                      height: `${(100 * run.wpm) / Math.max(1, best)}%`,
                    }}
                  />
                )}
              </div>
              <strong>{run?.wpm ?? "—"}</strong>
            </li>
          );
        })}
      </ol>
      <footer>
        Daily speed <span>(WPM)</span>
      </footer>
    </section>
  );
}
