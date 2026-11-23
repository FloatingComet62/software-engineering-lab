import { expect, test } from "bun:test";

test("daily scores use server time, survive a retry, and reset at midnight UTC", () => {
  const modulePath = `${import.meta.dir}/challenge.ts`;
  const source = `
    import assert from "node:assert/strict";
    import { finishDailyAttempt, getDailyChallenge, startDailyAttempt } from ${JSON.stringify(modulePath)};
    const user = { id: "one", name: "Racer", email: "one@example.com", image: null };
    const other = { ...user, id: "two", name: "Second" };
    const now = Date.UTC(2026, 11, 3, 23, 59);
    const tomorrow = now + 60000;
    const previous = startDailyAttempt(user, now);
    const attempt = startDailyAttempt(user, now);
    assert.equal(attempt.text, startDailyAttempt(other, now).text);
    assert.equal(attempt.expiresAt, tomorrow);
    assert.throws(() => finishDailyAttempt(user.id, previous.attemptId, previous.text, now + 18000), { code: "attempt_expired" });
    assert.throws(() => finishDailyAttempt(other.id, attempt.attemptId, attempt.text, now + 18000), { code: "attempt_expired" });
    assert.throws(() => finishDailyAttempt(user.id, attempt.attemptId, "wrong", now + 18000), { code: "incorrect_passage" });
    assert.throws(() => finishDailyAttempt(user.id, attempt.attemptId, attempt.text, now + 50), { code: "impossible_rate" });
    const first = finishDailyAttempt(user.id, attempt.attemptId, attempt.text, now + 18000);
    assert.equal(first.result.durationMs, 18000);
    assert.equal(first.result.wpm, Math.round(attempt.text.length * 12000 / 18000));
    assert.equal(first.leaders[0].name, user.name);
    assert.deepEqual(finishDailyAttempt(user.id, attempt.attemptId, attempt.text, now + 19000), first);
    assert.throws(() => startDailyAttempt(user, now + 20000), { code: "already_finished" });
    assert.throws(() => finishDailyAttempt(user.id, attempt.attemptId, attempt.text, tomorrow), { code: "attempt_expired" });
    assert.equal(getDailyChallenge(user.id, tomorrow).result, null);
    assert.equal(getDailyChallenge(undefined, tomorrow).leaders.length, 0);
    assert.deepEqual(first.week, [{ day: first.day, wpm: first.result.wpm }]);
    assert.deepEqual(getDailyChallenge(other.id, now).week, []);
    assert.deepEqual(getDailyChallenge(undefined, now).week, []);
    const dayMs = 86400000;
    assert.deepEqual(getDailyChallenge(user.id, now + 6 * dayMs).week, first.week);
    assert.deepEqual(getDailyChallenge(user.id, now + 7 * dayMs).week, []);
    assert.notEqual(startDailyAttempt(user, tomorrow).text, attempt.text);
  `;
  const child = Bun.spawnSync([process.execPath, "-e", source], {
    env: { ...process.env, APP_DB_PATH: ":memory:" },
    stdout: "pipe",
    stderr: "pipe",
  });
  expect(new TextDecoder().decode(child.stderr)).toBe("");
  expect(child.exitCode).toBe(0);
});
