import { db } from "../db";
import { config } from "../lib/config";
import { ApiError } from "../lib/errors";
import type { SessionUser } from "../lib/session";
import { computeWpm } from "../race/engine";

const dayMs = 86_400_000;
const prompts = [
  "By the time the last train left the station, the rain had softened to a mist. Across the tracks, one illuminated window stayed open.",
  "On a clear evening, you can see the mountains from the top floor. Most nights the city is brighter than the sky, and the stars disappear.",
  "The third drawer held a folded map, a spare key, and a letter nobody remembered writing. We made tea before opening it.",
  "When the library closed, the square turned quiet. Someone on the corner was playing a tune I knew, but I could not remember its name.",
  "The fastest way through the market was to follow the scent of oranges. It led past the flower stalls, through an arch, and into the sun.",
  "A single red bicycle leaned against the white wall. There was no lock, only a bell that rang whenever the wind went down the alley.",
  "The best shortcut was a narrow road through the orchards. On the way home it always smelled of woodsmoke and ripe apples.",
  "The clock above the pool had stopped at noon. Out on the water, the white line between shadow and sunlight kept moving.",
  "We watched the fog lift from the harbor. The first thing to appear was a yellow crane, followed by the roofs of two fishing boats.",
  "Every room in the hotel had a different lamp. Ours cast a moon-shaped shadow that moved across the ceiling whenever we opened the door.",
  "Somewhere under the floorboards, a loose pipe clicked as the house cooled. It sounded just like a person counting softly in another room.",
  "It was such a steep street that every delivery van stopped halfway up. At the top there was a bench with a view of the whole town.",
  "I kept the ticket in my coat all winter. By spring the date was almost gone, but I could still read the name of the little seaside station.",
  "Before dawn, the bakery looked like the only bright place in town. Inside, the first loaves came out of the oven with a crackle.",
];

type ScoreRow = {
  name: string;
  durationMs: number;
  chars: number;
};

const standings = db.query<ScoreRow, [string]>(`
  SELECT display_name AS name, duration_ms AS durationMs, length(prompt) AS chars
  FROM daily_attempt WHERE day = ? AND duration_ms IS NOT NULL
  ORDER BY duration_ms, started_at, attempt_id LIMIT 20
`);
const personalWeek = db.query<ScoreRow & { day: string }, [string, string, string]>(`
  SELECT day, display_name AS name, duration_ms AS durationMs, length(prompt) AS chars
  FROM daily_attempt WHERE user_id = ? AND day BETWEEN ? AND ? AND duration_ms IS NOT NULL
  ORDER BY day
`);
const begin = db.query<{ attemptId: string }, [string, string, string, string, string, number]>(`
  INSERT INTO daily_attempt (day, user_id, display_name, attempt_id, prompt, started_at)
  VALUES (?, ?, ?, ?, ?, ?)
  ON CONFLICT(day, user_id) DO UPDATE SET
    attempt_id = excluded.attempt_id, display_name = excluded.display_name,
    prompt = excluded.prompt, started_at = excluded.started_at
  WHERE daily_attempt.duration_ms IS NULL
  RETURNING attempt_id AS attemptId
`);
const findAttempt = db.query<{
  prompt: string;
  startedAt: number;
  durationMs: number | null;
}, [string, string, string]>(`
  SELECT prompt, started_at AS startedAt, duration_ms AS durationMs
  FROM daily_attempt WHERE day = ? AND user_id = ? AND attempt_id = ?
`);

function score({ name, durationMs, chars }: ScoreRow) {
  return { name, durationMs, wpm: Math.round(computeWpm(chars, durationMs)) };
}

function dailyDate(now: number) {
  return new Date(now).toISOString().slice(0, 10);
}

export function getDailyChallenge(userId?: string, now = Date.now()) {
  const day = dailyDate(now);
  const firstDay = dailyDate(now - 6 * dayMs);
  const runs = userId ? personalWeek.all(userId, firstDay, day) : [];
  const latest = runs.at(-1);
  return {
    day,
    resetsAt: (Math.floor(now / dayMs) + 1) * dayMs,
    leaders: standings.all(day).map((row, index) => ({ rank: index + 1, ...score(row) })),
    result: latest?.day === day ? score(latest) : null,
    week: runs.map((row) => ({ day: row.day, wpm: score(row).wpm })),
  };
}

export function startDailyAttempt(user: SessionUser, now = Date.now()) {
  const day = dailyDate(now);
  const text = prompts[Math.floor(now / dayMs) % prompts.length]!;
  const attempt = begin.get(day, user.id, user.name, crypto.randomUUID(), text, now);
  if (!attempt) throw ApiError.conflict("already_finished", "You have already set a time today.");
  return { ...attempt, text, expiresAt: Math.min(now + config.race.maxDurationMs, Date.parse(day) + dayMs) };
}

export const finishDailyAttempt = db.transaction(
  (userId: string, attemptId: string, text: string, now = Date.now()) => {
    const day = dailyDate(now);
    const attempt = findAttempt.get(day, userId, attemptId);
    if (!attempt) {
      throw ApiError.conflict("attempt_expired", "This attempt has expired or been restarted. Start a new run.");
    }
    if (text !== attempt.prompt) {
      throw ApiError.badRequest("incorrect_passage", "Correct the highlighted characters to finish.");
    }
    if (attempt.durationMs === null) {
      const elapsed = now - attempt.startedAt;
      if (elapsed > config.race.maxDurationMs) {
        throw ApiError.conflict("attempt_expired", "Time is up. Start a new run.");
      }
      if (elapsed < text.length * 1000 / config.race.maxCharsPerSecond) {
        throw ApiError.badRequest("impossible_rate", "That attempt finished too quickly to be scored.");
      }
      db.query(`UPDATE daily_attempt SET duration_ms = ? WHERE day = ? AND user_id = ?`).run(elapsed, day, userId);
    }
    return getDailyChallenge(userId, now);
  },
);
