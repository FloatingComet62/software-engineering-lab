# Docker deployment

The stack publishes one host port: `5832`. The bundled Caddy routes `/api/*`
and `/socket.io/*` to the Bun backend and sends all other requests to Next.js.
The frontend uses same-origin URLs, so browsers only need to reach the public
site through the VPS Caddy.

On the VPS, set the public origin and a persistent Better Auth secret, then
start the stack:

```sh
export PUBLIC_URL=https://your-domain.example
export BETTER_AUTH_SECRET='replace-with-a-random-secret-at-least-32-characters-long'
docker compose up -d --build
```

Configure the VPS Caddy site to forward to the published port:

```caddy
your-domain.example {
    reverse_proxy 127.0.0.1:5832
}
```

The project Caddy listens on plain HTTP port `5832`; the VPS Caddy handles
public HTTPS and forwards requests, including WebSocket upgrades. Keep the
secret stable across restarts. SQLite data is persisted in the `backend_data`
Docker volume.

`SEEDING=true` creates 16 demo accounts and 100 completed races the first time
the app starts with an empty seed marker. The demo accounts use
`demo01@example.com` through `demo16@example.com`, all with password `demo`.
To disable generation, change the backend service's
`SEEDING` environment value to `"false"`.

For local access, omit `PUBLIC_URL` and open <http://localhost:5832>.
