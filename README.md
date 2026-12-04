# I See I Type

Practice typing, race friends live, and climb the Typing Rating leaderboard. The
solo track has timed and word-count drills with a personal best saved on your
device. The daily challenge shares a passage across players and resets its
standings at midnight UTC.

## Run locally

Make sure you have Docker & Docker compose installed

```sh
docker compose up -d --build
```


Open [localhost:3000](http://localhost:5832) and choose a mode on the keyboard. Space opens solo practice and Enter opens multiplayer when focus is on the page. You can practice as a guest.
Create an account to post a daily time, join public rooms, or play ranked.

See [Docker deployment](code/DEPLOYMENT.md) for the same-origin setup with Caddy.
