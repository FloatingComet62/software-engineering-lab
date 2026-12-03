import { expect, test } from "bun:test";

test("matchmaking takes the closest Elo within 100 points and drops disconnected searches", () => {
  // Keep the queue's lobby and rating writes in an isolated application database.
  const source = `
    import assert from "node:assert/strict";
    import { EventEmitter } from "node:events";
    import { db } from ${JSON.stringify(`${import.meta.dir}/../db/index.ts`)};
    import { createMatchmakingQueue } from ${JSON.stringify(`${import.meta.dir}/queue.ts`)};

    const register = createMatchmakingQueue();
    const client = (id, rating) => {
      const socket = Object.assign(new EventEmitter(), {
        connected: true,
        data: { user: { id, name: id, email: id + "@example.com", image: null } },
      });
      if (rating !== undefined) {
        db.query("INSERT INTO typing_rating (user_id, display_name, rating, updated_at) VALUES (?, ?, ?, 0)")
          .run(id, id, rating);
      }
      register(socket);
      return socket;
    };
    const search = async (socket) => {
      const result = await new Promise((resolve) => socket.emit("matchmaking:join", null, resolve));
      assert.ok(result.ok);
      return result.data.lobbyId;
    };
    const found = (socket) => {
      const matches = [];
      socket.on("matchmaking:matched", ({ lobbyId }) => matches.push(lobbyId));
      return matches;
    };

    const far = client("far", 1201);
    const older = client("older", 900);
    const closer = client("closer", 1040);
    for (const socket of [far, older, closer]) assert.equal(await search(socket), null);
    const olderMatches = found(older);
    const closerMatches = found(closer);

    const firstMatch = await search(client("new-account"));
    assert.ok(firstMatch);
    assert.deepEqual(closerMatches, [firstMatch]);
    assert.deepEqual(olderMatches, []);

    const secondMatch = await search(client("another-new-account"));
    assert.ok(secondMatch);
    assert.deepEqual(olderMatches, [secondMatch]);
    assert.equal(await search(client("outside-window", 1100)), null);

    const disconnected = client("disconnected", 1302);
    assert.equal(await search(disconnected), null);
    disconnected.connected = false;
    disconnected.emit("disconnect");
    assert.equal(await search(client("disconnected")), null);
  `;
  const child = Bun.spawnSync([process.execPath, "-e", source], {
    env: { ...process.env, APP_DB_PATH: ":memory:" },
    stdout: "pipe",
    stderr: "pipe",
  });
  expect(new TextDecoder().decode(child.stderr)).toBe("");
  expect(child.exitCode).toBe(0);
});
