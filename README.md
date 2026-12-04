# I See I Type

I See I Type is a typing practice and racing app. Practice on your own,
race friends in real time, or climb the ranked Typing Rating standings.

- **Solo practice** offers timed and word-count drills, live pace charts,
  replays, and personal bests stored on your device.
- **Daily challenge** gives everyone the same passage and resets the
  standings at midnight UTC. Sign in to submit a result.
- **Multiplayer** supports public rooms, private room codes, ranked
  matchmaking, spectators, and rematches.
- **Progress** shows recent race results, rating changes, and standings.

## Run locally

Install Bun and run the backend and frontend in separate terminals from
the repository root.

**Backend**

```sh
cd code/backend
bun install --frozen-lockfile
bun run auth:migrate
bun run dev
```

**Frontend**

```sh
cd code/frontend
bun install --frozen-lockfile
NEXT_PUBLIC_BACKEND_URL=http://localhost:8787 bun run dev
```

Open [localhost:3000](http://localhost:3000). On the landing page, press
Space for practice or Enter for multiplayer. You can practice as a guest.
Create an account to submit a daily result, join public rooms, or race ranked.
For optional Google sign-in, follow the [backend configuration](code/backend/README.md#google-sign-in).

## Repository layout

| Directory | Contents |
| --- | --- |
| [`code/frontend`](code/frontend) | Next.js and React UI for practice, rooms, races, and profiles |
| [`code/backend`](code/backend) | Bun, Hono, Better Auth, SQLite, and Socket.IO |
| [`Journal`](Journal/README.md) | Contributor journals with recorded commits and a reconstructed timeline |
| [`project-proposal`](project-proposal) | Proposal source and PDF |

The backend uses REST for lobby records and Socket.IO for race state.
See the [multiplayer integration guide](code/MULTIPLAYER-INTEGRATION.md)
and the [Typing Rating notes](code/TYPING-RATING.md) for the protocol and
scoring model.

## Checks and deployment

Run `bun test` and `bun run typecheck` in `code/backend`. With the backend
running against a local test database, run
`bun tests/multiplayer-smoke.mjs` from `code/frontend` to exercise the
two-player race flow. Set `RATED_SMOKE=true` to check rating changes as well.

The [Docker deployment guide](code/DEPLOYMENT.md) covers the Compose stack,
Caddy routing, and SQLite persistence.

[MIT license](LICENSE)
