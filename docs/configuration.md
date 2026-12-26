# Configuration

OpenRive is configured with environment variables, validated with [zod](https://zod.dev) at startup — a bad value
stops the app with a message instead of failing later. Set them in your shell, in a `.env` file (copy `.env.example`),
or in `docker-compose.yml`.

## Storage

| Variable | Default | Description |
| --- | --- | --- |
| `DATABASE_URL` | – | PostgreSQL connection URL. Without it, an embedded PostgreSQL (PGlite) runs inside the data folder. `OPENRIVE_DATABASE_URL` also works. |
| `OPENRIVE_DATA_DIR` | `./data` | Folder for the embedded database and CLI imports/exports. A relative path is resolved against the workspace root. |
| `OPENRIVE_DB_SSL` | `false` | `true` forces TLS (also enabled by `?sslmode=require` in the URL). Certificates are verified by default. |
| `OPENRIVE_DB_SSL_CA` | – | Inline PEM certificate authority for a private PostgreSQL certificate. |
| `OPENRIVE_DB_POOL` | `10` | Maximum database connections (server mode) |
| `OPENRIVE_DB_WAIT_SECONDS` | `60` | How long to wait for a PostgreSQL server that is still starting before giving up |
| `OPENRIVE_REDIS_URL` | – | Optional Redis URL for distributed rate limits, locks and ephemeral coordination. Use `rediss://` outside an isolated private network. |

`OPENRIVE_EDITION` is `local` or `self_hosted`. If omitted, OpenRive infers `local` without `DATABASE_URL` and
`self_hosted` with it.

## Access

| Variable | Default | Description |
| --- | --- | --- |
| `OPENRIVE_AUTH` | `auto` | `auto` requires a sign-in when `DATABASE_URL` is set, `on` always requires one, `off` never does. See [Accounts and sign-in](authentication.md). |
| `OPENRIVE_URL` | `http://localhost:3000` | Public origin used by authentication and CLI/editor links. Set this to the HTTPS domain in production. |
| `OPENRIVE_TRUSTED_ORIGINS` | `OPENRIVE_URL` | Comma-separated browser origins trusted by Better Auth. |
| `OPENRIVE_TRUST_PROXY_HEADERS` | `false` | Trust forwarded host/protocol headers only when a trusted reverse proxy removes client-supplied copies. Existing reverse-proxy installs that relied on forwarded headers must set this to `true` after upgrading. |
| `OPENRIVE_SESSION_DAYS` | `30` | How long a sign-in lasts |
| `OPENRIVE_AUTH_SECRET` | generated | Optional 32+ character secret. If omitted, a durable secret is generated in the database. |
| `OPENRIVE_SIGNUP` | `first` | `open`, `first`, or `off`. |
| `RESEND_API_KEY` | – | Optional Resend API key for sending email, used instead of SMTP when set. |
| `OPENRIVE_EMAIL_FROM` | – | Sender address; required with `RESEND_API_KEY` (verified in Resend) or `OPENRIVE_SMTP_URL`. |
| `OPENRIVE_SMTP_URL` | – | Optional SMTP transport (`smtp://` or `smtps://`) for email. Resend is used when `RESEND_API_KEY` is set. |
| `OPENRIVE_ACCESS_TOKEN` | – | When set, every request needs HTTP Basic auth with this password (any user name). `/api/health` stays open. Can be combined with accounts. |
| `OPENRIVE_MCP_STATELESS` | `false` | `true` makes HTTP MCP stateless, so requests can reach any replica without session affinity. |

## Server

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port (`bun run start`, `openrive serve`, Docker) |
| `OPENRIVE_HOST` | `127.0.0.1` | Shell variable (not read from `.env`) for the interface used by `bun run dev`/`bun run start`; Docker sets `0.0.0.0` |
| `HOSTNAME` | `0.0.0.0` | Interface for the Next.js standalone `server.js` |
| `HOST` | `localhost` | Interface for `openrive serve` (`--host` overrides it) |
| `NEXT_OUTPUT` | – | `standalone` at build time produces the self-contained server used by the desktop app |

## Docker Compose

| Variable | Default | Description |
| --- | --- | --- |
| `OPENRIVE_PORT` | `3000` | Host port published by compose |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | `openrive` | Credentials of the bundled PostgreSQL. **Change the password.** |

`docker-compose.yml` runs the self-hosted edition.

## CLI, MCP and the desktop app

| Variable | Default | Description |
| --- | --- | --- |
| `OPENRIVE_USER` | first admin | Owner (user id or name) for files created by the CLI and MCP tools |
| `OPENRIVE_URL` | `http://localhost:3000` | Base URL used in the editor links these tools print (Compose sets it from `OPENRIVE_PORT`) |

The web MCP endpoint is `POST/GET/DELETE /api/mcp`. Authenticated self-hosted instances use Better Auth
MCP API keys; create one with `POST /api/mcp/keys` from a signed-in browser session and pass it as a Bearer token.
The local desktop app exposes the same endpoint on its per-run `127.0.0.1` origin and does not require a key by
default. The editor-backed stdio bridge uses the MCP HTTP request limits and base64 file transport; standalone local
stdio MCP can use file paths when the editor is closed.

The CLI also accepts `--data <dir>` and `--db <url>` on any command. With the embedded database, only one process at a
time can open a data folder; stop the web app before using the CLI/MCP on the same folder, or use `DATABASE_URL`.

## Legacy names

Earlier builds used `RIVE_EDITOR_DATA_DIR`, `RIVE_EDITOR_ACCESS_TOKEN` and `RIVE_EDITOR_USER`. They still work as
fallbacks.
