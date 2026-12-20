![OpenRive](apps/web/public/openrive.png)

# OpenRive

OpenRive is an open-source, local-first editor for Rive (`.riv`) animations. It combines a visual editor, a scriptable CLI, an MCP server for AI assistants, a desktop app, and optional self-hosting for teams — all built around a shared, DOM-free editing core that reads and writes `.riv` files losslessly.

Projects live on your machine by default in an embedded PostgreSQL database (PGlite), with no account or network connection required. For teams, OpenRive can run as a self-hosted web app backed by PostgreSQL, with accounts, workspaces, invitations, and role-based sharing.

## Features

- **Visual editor** — edit artboards, shapes, paths, text, images, SVG imports, bones and rigging, clipping masks, constraints, theme colors, and animations directly in the browser.
- **Animation and interaction** — timelines, easing, keyframes, state machines, blend states, transitions, events, listeners, and data-binding properties with live preview.
- **Rive compatibility** — preserves supported files byte-for-byte through round trips; imports Lottie/TGS; compiles Rive Markup Language (RML); exports portable `.oriv` backups and Git-friendly source folders; diagnoses unsupported features.
- **AI and automation** — MCP over stdio or Streamable HTTP, structured tool results, atomic edit plans, project diagnostics, PNG previews, API keys with rate limits, and agent skills for creating/embedding/verifying animations.
- **CLI and terminal UI** — manage projects, templates, imports/exports, preview bundles, rendering, users, RML compilation, Rive validation, source archives, and MCP from the `openrive` command.
- **Preview and export** — export `.riv` files, offline/CDN preview bundles, PNG renders, GIFs, sprite sheets, and editable source folders.
- **Desktop app** — a native Electrobun window around the same editor using the embedded database, with in-app update notices.
- **Self-hosting** — Docker Compose with PostgreSQL and Redis, embedded or external PostgreSQL, SMTP email, workspaces, invitations, roles, and optional shared access tokens.

## Quick start

### Requirements

- [Bun](https://bun.sh) 1.4 or newer
- A modern browser (Chrome, Edge, Firefox, or Safari)
- Windows, macOS, or Linux

### Run locally

```bash
git clone https://github.com/jeanjacintho/openrive.git
cd openrive
bun install
bun run dev
```

Open <http://localhost:3000>. For a faster everyday setup:

```bash
bun run build
bun run start
```

No database setup is needed locally: without `DATABASE_URL`, OpenRive stores projects in `data/pgdata`. On first start it creates a local **Admin** user and a **Welcome to OpenRive** project.

To use PostgreSQL instead:

```bash
bun run db:up
DATABASE_URL=postgres://openrive:openrive@localhost:5432/openrive bun run dev
```

### CLI

```bash
bun run cli --help      # run from the repository
bun link                # optional: install `openrive` globally
openrive                # interactive terminal UI
```

See the [CLI guide](docs/cli.md) for commands, project export, rendering, source folders, and RML.

### MCP for AI assistants

The repository includes `.mcp.json` for Claude Code. For other clients, connect the editor-backed stdio bridge:

```json
{
  "mcpServers": {
    "openrive": {
      "command": "bun",
      "args": ["/path/to/openrive/apps/cli/src/index.ts", "mcp"],
      "env": { "OPENRIVE_DATA_DIR": "/path/to/openrive/data" }
    }
  }
}
```

Use `openrive mcp --standalone` when the editor is closed and local file paths are needed. Self-hosted deployments also expose authenticated MCP at `/api/mcp` with bearer API keys. See [MCP](docs/mcp.md).

### Desktop app

The desktop app is built with Electrobun and uses the same editor and embedded database:

```bash
bun install
bun run --cwd apps/desktop build:server
bun run build:desktop
```

See [Desktop app](docs/desktop.md) and [Signing](docs/signing.md).

### Self-hosting

Docker Compose files are included for PostgreSQL-backed and single-container deployments:

```bash
cp .env.example .env      # set OPENRIVE_AUTH_SECRET, POSTGRES_PASSWORD, and optional OPENRIVE_ACCESS_TOKEN
docker compose up -d
```

To build the image from this checkout instead of pulling a published image:

```bash
docker compose -f docker-compose.yml -f docker-compose.build.yml up -d --build
```

See [Self-hosting](docs/self-hosting.md) for reverse proxies, backups, Docker Desktop, and cloud/team configuration.

## Templates and formats

- Starter templates include interactive logo, bouncing ball, button, toggle, spinner, favorite, text/themes, 2.5D hero stack, drone companion, and 3D loader scenes. See [Templates](docs/templates.md).
- Open `.riv` files, import Lottie/TGS, compile `.rml` projects, and export `.oriv` or source folders for version control. See [RML](docs/rml.md), [Source format](docs/source-format.md), and [The .riv format](docs/file-format.md).

## Documentation

| Start here | What it covers |
| --- | --- |
| [Running locally](docs/running-locally.md) | Local setup, embedded database, ports, and updates |
| [User guide](docs/user-guide.md) | Editor, animation, state machines, preview, and project management |
| [Keyboard shortcuts](docs/shortcuts.md) | Default shortcuts and rebinding |
| [CLI](docs/cli.md) | `openrive` commands and terminal UI |
| [MCP](docs/mcp.md) | Connecting AI assistants over stdio and HTTP |
| [Self-hosting](docs/self-hosting.md) | Docker, PostgreSQL, reverse proxy, and backups |
| [Configuration](docs/configuration.md) | Environment variables |
| [Troubleshooting](docs/troubleshooting.md) | Common issues and fixes |
| [Architecture](docs/architecture.md) | Monorepo layout and internals |
| [All documentation](docs/README.md) | Complete documentation index |

## Development

OpenRive is a Bun workspace monorepo using Turborepo, Next.js, React, Drizzle ORM, and zod.

```bash
bun install --frozen-lockfile
bun run check-types
bun run lint
bun run test
```

Additional checks:

```bash
TMPD=$(mktemp -d)
OPENRIVE_DATA_DIR="$TMPD" bun run test:mcp
rm -rf "$TMPD"

bun run test:corpus       # .riv round-trip corpus
bun run test:rml-corpus -- <rml-corpus-dir>
bun run test:browser      # requires Chromium via playwright-core
```

See [CONTRIBUTING.md](CONTRIBUTING.md), [development](contribution/development.md), and [testing](contribution/testing.md) for contribution workflow and architecture rules.

## Security and license

- Report security issues privately through GitHub's security advisory flow; see [SECURITY.md](SECURITY.md).
- OpenRive is an independent project and is not affiliated with Rive. See [NOTICE.md](NOTICE.md) for trademark and third-party license information.
- Licensed under the [MIT License](LICENSE).
