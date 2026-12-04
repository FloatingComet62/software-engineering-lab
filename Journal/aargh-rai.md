# Aargh Rai

- Area · Backend and socket programming
- Roll number · 1024240004

## Reconstructed weekly timeline

The entries below are retrospective role assignments from the existing code.
The source links show where the code came from.

### 2026-08-21 to 2026-08-27

- Start from the original Bun and Next.js project scaffold. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/353a77098a55efdb1bef4c219ff2acabc001c9d0>)
- Organize the backend starter under code. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/cbd5b84940e6936cef5302fe1da740bbb3ed015f>)

### 2026-08-28 to 2026-09-03

- Add lobby records, rules, routes, and the event bus. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/be091d2fac0396fdef0302f1fffd102266530d68>)

### 2026-09-04 to 2026-09-10

- Connect the race manager and Socket.IO server. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/be091d2fac0396fdef0302f1fffd102266530d68>)
- Add backend migration commands and development shell tooling. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/c17b7bb9211efd864ff3a2c966ee60107b9fb4c8>)

### 2026-09-25 to 2026-10-01

- Extend race flow and tests for live play and rematches. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/fd282b2b470f948cde8c3081090717bd68927448>)

### 2026-10-02 to 2026-10-08

- Apply rating updates when the race manager records a finish. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/23a400a6a84c70bc7f6283d668b608ac0a96bd36>)

### 2026-10-23 to 2026-10-29

- Add the backend container and initial Compose setup. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/74e50fcc215f0eca7f60163050526693420eb64f>)

### 2026-10-30 to 2026-11-05

- Route HTTP and Socket.IO through Caddy and persist database files. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/f9dbf115b412618bfad067d96c288ba341db4368>)

### 2026-11-06 to 2026-11-12

- Add the rating-based matchmaking queue and unit tests. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/c7ac58c16943d74d14cfb02e93a0f1213128233c>)

### 2026-11-13 to 2026-11-19

- Cover matchmaking opt-in, cancellation, and room pairing in smoke tests. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/c7ac58c16943d74d14cfb02e93a0f1213128233c>)

### 2026-11-20 to 2026-11-26

- Expose public room discovery and rating history in the API. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/517678efbd4729fab55b252d88a05c8edd19c5e5>)

### 2026-11-27 to 2026-12-03

- Align the multiplayer smoke test with the room and results flow. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/0db658c1a5414c2e8633e6024fcd1de00d8674b3>)

## Recorded contributions


### 2026-08-21 to 2026-08-27

- 2026-08-21 — Created the Bun backend and Next.js frontend starters. [Commit `353a770`](<https://github.com/FloatingComet62/software-engineering-lab/commit/353a77098a55efdb1bef4c219ff2acabc001c9d0>)
- 2026-08-21 — Organized the code, proposal, and original journals into the project layout. [Commit `3604c3e`](<https://github.com/FloatingComet62/software-engineering-lab/commit/3604c3e4c6f08632e28d5b4167f685557d17ad24>)

### 2026-08-28 to 2026-09-03

- 2026-09-01 — Added Socket.IO event definitions and backend socket wiring. [Commit `7fa620b`](<https://github.com/FloatingComet62/software-engineering-lab/commit/7fa620b2434a62f88bfa8d876acf5b4b49403daf>)

### 2026-09-04 to 2026-09-10

- 2026-09-07 — Added a frontend lobby route. [Commit `764e5e9`](<https://github.com/FloatingComet62/software-engineering-lab/commit/764e5e9d536ba0d544e1b310a887a9ed221174aa>)

### 2026-09-11 to 2026-09-17

- 2026-09-11 — Updated development dependencies and migration tooling. [Commit `c17b7bb`](<https://github.com/FloatingComet62/software-engineering-lab/commit/c17b7bb9211efd864ff3a2c966ee60107b9fb4c8>)

### 2026-10-30 to 2026-11-05

- 2026-10-30 — Set up the initial backend container and Compose configuration. [Commit `74e50fc`](<https://github.com/FloatingComet62/software-engineering-lab/commit/74e50fcc215f0eca7f60163050526693420eb64f>)

### 2026-11-27 to 2026-12-03

- 2026-12-03 — Added ranked matchmaking, cancellation, and queue tests. [Commit `c7ac58c`](<https://github.com/FloatingComet62/software-engineering-lab/commit/c7ac58c16943d74d14cfb02e93a0f1213128233c>)
- 2026-12-03 — Containerized the full stack with Caddy and demo seeding. [Commit `f9dbf11`](<https://github.com/FloatingComet62/software-engineering-lab/commit/f9dbf115b412618bfad067d96c288ba341db4368>)

## December follow-up plan

These entries are planned tasks as of 4 December 2026.

- **5–10 December** · Exercise reconnect and resync with two racers and a late spectator.
- **11–17 December** · Test matchmaking cancellation, duplicate tabs, and players outside the rating gap.
- **18–24 December** · Run a clean Compose deployment and verify persisted databases after restart.
- **25–31 December** · Record smoke-test results and document the backend handoff.
