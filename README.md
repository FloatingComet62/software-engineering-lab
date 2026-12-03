# I See I Type

Practice typing, race friends live, and climb the Typing Rating leaderboard. The
solo track has timed and word-count drills with a personal best saved on your
device. The daily challenge shares a passage across players and resets its
standings at midnight UTC.

## Run locally

Use Bun and open two terminals from the project root.

```sh
cd code/backend
bun install --frozen-lockfile
bun run auth:migrate
bun run dev
```

```sh
cd code/frontend
bun install --frozen-lockfile
NEXT_PUBLIC_BACKEND_URL=http://localhost:8787 bun run dev
```

Open [localhost:3000](http://localhost:3000) and choose a mode on the keyboard. Space opens solo practice and Enter opens multiplayer when focus is on the page. You can practice as a guest.
Create an account to post a daily time, join public rooms, or play ranked.

See [Docker deployment](code/DEPLOYMENT.md) for the same-origin setup with Caddy.
