import { Database } from "bun:sqlite";
import { auth } from "../auth";
import { hashPassword } from "better-auth/crypto";
import { db } from "../db";
import { config } from "../lib/config";
import { pickPrompt } from "../race/prompts";
import { applyRatings } from "../rating/repo";
import { generateUniqueCode } from "../lobby/repo";

const USER_COUNT = 16;
const RACE_COUNT = 100;
const DEMO_PASSWORD = "demodemo";
const INITIAL_PASSWORD = "TemporarySeedPassword123!";
const marker = "demo-users-races-v1";

if (!config.seeding) {
  console.log("[seed] SEEDING is not true; skipping demo data");
  process.exit(0);
}

db.exec(`
  CREATE TABLE IF NOT EXISTS seed_marker (
    name TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL
  )
`);
const alreadySeeded = Boolean(
  db.query("SELECT 1 FROM seed_marker WHERE name = ?").get(marker),
);
if (alreadySeeded) {
  console.log("[seed] demo data already exists; skipping");
  process.exit(0);
}

const authDb = new Database(config.authFile);
type User = { id: string; name: string; email: string };
const findUser = authDb.query<User, [string]>(
  'SELECT id, name, email FROM "user" WHERE email = ?',
);
const users: User[] = [];

for (let index = 1; index <= USER_COUNT; index++) {
  const suffix = String(index).padStart(2, "0");
  const email = `demo${suffix}@example.com`;
  let user = findUser.get(email);
  if (!user) {
    const created = await auth.api.signUpEmail({
      body: {
        name: `Demo Racer ${suffix}`,
        email,
        password: INITIAL_PASSWORD,
      },
      headers: new Headers({ origin: config.frontendUrl }),
    });
    user = { id: created.user.id, name: created.user.name, email: created.user.email };
    const passwordHash = await hashPassword(DEMO_PASSWORD);
    authDb
      .query(
        `UPDATE account SET password = ?, updatedAt = ?
         WHERE userId = ? AND providerId = 'credential'`,
      )
      .run(passwordHash, Date.now(), user.id);
  }
  users.push(user);
}
authDb.close();

const now = Date.now();
const lobbyId = "demo-seed-lobby";
if (!db.query("SELECT 1 FROM lobby WHERE id = ?").get(lobbyId)) {
  db.query(
    `INSERT INTO lobby
     (id, code, name, host_id, status, visibility, max_players, rated,
      prompt_length, current_race_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'in_lobby', 'private', 16, 1, 'medium', NULL, ?, ?)`,
  ).run(
    lobbyId,
    generateUniqueCode(),
    "Demo Race History",
    users[0]!.id,
    now,
    now,
  );
}

const insertProfile = db.query(
  `INSERT INTO profile (user_id, name, email, best_score, updated_at)
   VALUES (?, ?, ?, 0, ?) ON CONFLICT(user_id) DO NOTHING`,
);
const insertRace = db.query(
  `INSERT OR IGNORE INTO race
     (id, lobby_id, prompt_text, status, rated, created_at, started_at, ends_at, finished_at)
   VALUES (?, ?, ?, 'finished', 1, ?, ?, ?, ?)`,
);
const insertResult = db.query(
  `INSERT INTO race_result
     (id, race_id, user_id, display_name, position, correct_chars, keystrokes,
      wpm, accuracy, duration_ms, finished, flags, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, '[]', ?)
   ON CONFLICT(race_id, user_id) DO NOTHING`,
);

for (const user of users) {
  insertProfile.run(user.id, user.name, user.email, now);
}

for (let raceIndex = 0; raceIndex < RACE_COUNT; raceIndex++) {
  const raceId = `demo-seed-race-${String(raceIndex + 1).padStart(3, "0")}`;
  const raceTime = now - (RACE_COUNT - raceIndex) * 3 * 60 * 60 * 1000;
  const prompt = pickPrompt("medium");
  const participantCount = 5 + (raceIndex % 4);
  const entrants = Array.from({ length: participantCount }, (_, offset) =>
    users[(raceIndex * 7 + offset * 3) % users.length]!,
  );
  const ordered = entrants
    .map((user, index) => ({
      user,
      wpm: 34 + ((raceIndex * 13 + index * 19) % 68),
      accuracy: 0.92 + ((raceIndex * 17 + index * 11) % 80) / 1000,
    }))
    .sort((a, b) => b.wpm - a.wpm);
  const durationMs = (chars: number, wpm: number) =>
    Math.round((chars / 5 / wpm) * 60_000);
  const longestDuration = durationMs(prompt.length, ordered.at(-1)!.wpm);
  const startedAt = raceTime + 5_000;
  const finishedAt = startedAt + longestDuration;

  insertRace.run(
    raceId,
    lobbyId,
    prompt,
    raceTime,
    startedAt,
    finishedAt,
    finishedAt,
  );

  const summaries = ordered.map((entry, position) => {
    const duration = durationMs(prompt.length, entry.wpm);
    const result = {
      userId: entry.user.id,
      displayName: entry.user.name,
      position: position + 1,
      wpm: entry.wpm,
      accuracy: entry.accuracy,
      correctChars: prompt.length,
      durationMs: duration,
      finished: true,
      flags: [] as string[],
    };
    insertResult.run(
      `${raceId}-result-${entry.user.id}`,
      raceId,
      entry.user.id,
      entry.user.name,
      result.position,
      prompt.length,
      Math.round(prompt.length / entry.accuracy),
      entry.wpm,
      entry.accuracy,
      duration,
      finishedAt,
    );
    db.query(
      "UPDATE profile SET best_score = MAX(best_score, ?), updated_at = ? WHERE user_id = ?",
    ).run(entry.wpm, finishedAt, entry.user.id);
    return result;
  });
  applyRatings(raceId, summaries);
}

db.query("INSERT INTO seed_marker (name, created_at) VALUES (?, ?)").run(
  marker,
  now,
);
console.log(`[seed] created ${USER_COUNT} demo users and ${RACE_COUNT} completed races`);
console.log(`[seed] demo login password: ${DEMO_PASSWORD}`);
