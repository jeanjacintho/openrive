# Troubleshooting

### The canvas is blank or shows "Failed to load the Rive runtime"

The WASM runtime is copied to `apps/web/public/rive/rive.wasm` on `bun install`. Run `bun scripts/copy-wasm.ts` (or
`bun install` again) and reload. Behind a proxy, make sure `/rive/rive.wasm` is served with
`Content-Type: application/wasm`.

### A preview bundle shows nothing, or "Could not read …riv"

Browsers block module imports and `fetch` on `file://` URLs, so opening `index.html` directly only shows the run
instructions. On Windows, double-click `start-preview.bat`; it uses Python 3 when available and otherwise falls back
to PowerShell. On macOS or Linux, run `python3 serve.py`. A bundle exported with *Runtime from CDN* also needs
internet — re-export it with the runtime included to play offline. See [preview bundles](preview-bundles.md).

### The console says state machine inputs are deprecated

Rive deprecated inputs in favour of data binding properties, and warns when runtime code calls
`stateMachineInputs`. Open the file in OpenRive and run **Convert inputs to data binding** (the Data tab,
or right-click the canvas), then update your runtime code to read/write the properties on
`rive.viewModelInstance` instead of `stateMachineInputs`. Details in [data binding](data-binding.md).

### Deploying fails with "services.openrive.depends_on must be a list"

Some platforms (Dokploy among them) parse `docker-compose.yml` with a stricter schema than Docker itself and reject
the `depends_on: { db: { condition: service_healthy } }` spelling. OpenRive's compose file uses the plain list form
instead, and the app waits for PostgreSQL on its own — it retries for `OPENRIVE_DB_WAIT_SECONDS` (60 by default)
while the database finishes starting. Deploy a commit that includes that change.

### `bun install` fails

Use Bun 1.4+ (`bun --version`). On Windows, run the terminal as a normal user in a folder you own, not in
`C:\Program Files`.

### Port 3000 is already in use

`bun run cli serve --port 4000`, or set `PORT=4000`. With Docker Compose, set `OPENRIVE_PORT=4000` in `.env`.

### The browser keeps asking for a password

`OPENRIVE_ACCESS_TOKEN` is set. Enter any user name and the token as the password. To disable it, unset the variable
and restart.

### "Could not open the database"

- **Embedded mode**: only one process may use a data folder at a time. Stop the web app before running the CLI against
  it, or pass `--data` / `--db` to the CLI.
- Check `DATABASE_URL` (`postgres://user:password@host:5432/db`). Special characters in the password must be
  URL-encoded.
- Managed databases usually need TLS: add `?sslmode=require` or `OPENRIVE_DB_SSL=true`; certificates are verified by
  default, so use `OPENRIVE_DB_SSL_CA` for a private CA instead of disabling verification.
- With Docker Compose, the app waits for the `db` health check. Look at `docker compose logs db`.
- `openrive storage` shows what the CLI connects to.

### My projects disappeared after an upgrade

Older versions stored projects as files in `data/projects/`. They are imported automatically into an empty database;
run it by hand with `openrive db import`. Nothing is deleted, so the folder is still there.

### The desktop app opens "OpenRive could not start"

The bundled server did not answer in time. Run the app from a terminal to see its output, and make sure no other
process is using the same data folder.

### The Linux installer says "Installation failed" (`error: TarUnsupportedFileType`)

Running `./installer` from `linux-x64-OpenRive-Setup.tar.gz` printed `Extracting application files...`, then
`Installation failed.` and `error: TarUnsupportedFileType`. Installers up to 0.2.13 carried the app as a GNU tar whose
long-path records the installer's extractor cannot read ([issue #15](https://github.com/jeanjacintho/openrive/issues/15)).
It is not specific to a distribution or version. Newer installers are repacked as a plain POSIX tar with
`bun scripts/repack-linux-installer.ts repack apps/desktop/artifacts` and checked with
`bun scripts/repack-linux-installer.ts smoke apps/desktop/artifacts` before publishing. Until a fixed build is available, run OpenRive from source
([Running locally](running-locally.md)) or with Docker ([Self-hosting](self-hosting.md)).

### Keyboard shortcuts don't work

Click the canvas first: shortcuts are ignored while typing in a text field. If a shortcut was rebound, open `?` and
choose **Reset** on it. Some browser shortcuts (like `Ctrl W`) can't be overridden.

### An imported file looks different from the Rive editor

Report it with the file attached (see the bug template). Features OpenRive can't edit yet are preserved and should
render identically, because the same runtime draws them. `openrive validate file.riv` tells you whether the file
round-trips.

### A `.rev` file won't open

`.rev` is Rive's private editor format. Export a `.riv` from the Rive editor (File › Export › For runtime) and import that.

### Docker Desktop: "cannot connect to the Docker daemon"

Start Docker Desktop and wait until it says "Engine running", then retry `docker compose up -d`.

### Resetting everything (local)

Stop the app and delete (or move) the `data/` folder — that includes `data/pgdata`, the embedded database. The next
start creates a fresh Admin and the welcome project.
