# Leafnote

A small, single-user notebook built with Vue 3, JavaScript, Express 5 and SQLite. Create a note, pin it for later or archive it to clear the working view. Search covers titles, content and labels in the current view.

![Leafnote desktop workspace with nine sample notes](docs/desktop.png)

**[Live Demo — Open Leafnote](https://leafnote.chow052206.workers.dev)**

[Mobile screenshot](docs/mobile.png) · [REST API](#rest-api) · [Development Process](#development-process) · [Testing results](#live-demo-and-manual-verification)

## Quick start

Use Node.js 24.14 or later in the 24.x line and npm. SQLite is built into Node. There is no separate database service, account setup or API key.

```sh
npm ci
npm run build
npm start
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). For development with Vue hot reload, run `npm run dev` after installation and open [http://127.0.0.1:5173](http://127.0.0.1:5173).

### Docker (optional bonus)

Docker configuration is provided; the container has not yet been run and verified.

```sh
docker compose up --build
```

Open the same address on port 3000. A named volume holds the database across `docker compose down` and subsequent starts. The container runs as the Node user. The Compose port is bound to loopback.

### A one-minute walkthrough

1. Press **N** or select **New note**. Enter a title and content, choose a label, pin it and save with **Ctrl/⌘ + Enter**.
2. Refresh. Press **/** and search for a word from the body. Open the result, edit it and save.
3. Use **… → Archive** and restore it from **Archive**. Archiving clears the pin.
4. Choose **… → Delete**, cancel, then confirm on the second attempt. Refresh to check that the note stays deleted.

The first visit initializes nine editable examples. To start empty, set `SEED_DEMO=false` before accessing a new database. Existing notebooks never reseed. The local database defaults to `data/leafnote.sqlite`. Override it with `DATABASE_PATH`. `HOST` and `PORT` configure the production HTTP listener.

## REST API

The API accepts JSON. All routes are relative to the app origin.

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/notes` | 200, all notes including archived notes |
| GET | `/api/notes/:id` | 200, one note |
| POST | `/api/notes` | 201, saved note |
| PUT | `/api/notes/:id` | 200, full replacement with a new revision |
| DELETE | `/api/notes/:id` | 204, empty body |
| GET | `/api/health` | 200 after a database query |

Example POST or PUT body

```json
{
  "title": "Release check",
  "content": "Try the mobile editor and verify keyboard shortcuts.",
  "label": "Work",
  "pinned": true,
  "archived": false
}
```

Only `title` and `content` are required. Both must contain non-whitespace characters. Limits are 120 and 20,000 UTF-16 code units respectively. Titles are trimmed and content preserves whitespace. The five labels are Work, Personal, Ideas, Travel and Learning. The default label is an empty string. Both flags default to false. A note cannot be pinned and archived at the same time.

Each response record includes a UUID `id`, an `updated` timestamp in Unix milliseconds and a numeric `revision`. The UI sends the last read revision in `X-Note-Revision` on PUT and DELETE. SQLite compares it in the mutation itself. A stale revision returns 409, keeping the newer row intact. Omitting the header allows unconditional writes. Other errors include 400 for invalid input, 404 for a missing note and 413 for oversized requests.

## Architecture and trade-offs

- **Vue** uses single-file components and the Composition API. A draft is separate from the persisted note. The UI changes the collection after a successful response. Failed saves keep the editor open. Only layout and theme preferences use local storage.
- **Express** serves the compiled Vue client and API from one origin. `server/api.js` owns the CRUD rules and parameterized SQL. `shared/notes.js` supplies client and server validation. The API checks input independently of browser validation.
- **SQLite** runs in WAL mode, with the schema in `drizzle/0000_notes.sql`. This suits a small personal collection. The synchronous local driver and client-side filtering keep the code small. Larger workloads would benefit from server-side pagination, full-text search and a nonblocking database driver.
- **Public demo** uses Cloudflare Workers and D1, a SQLite-backed database. The standalone Worker (`server/cloudflare.js`) shares the query and validation layer with Express and isolates notebooks using browser cookies. It does not implement account authentication. Hosted data is separate from the local SQLite file. The original private Sites adapter is retained separately.
- **Local deployment** has one shared notebook and no login. Keep the Express port private. For a hosted Node deployment, mount a persistent volume at `/app/data`, run one replica and put authentication in front of it. The optional Worker build runs only when a Sites manifest is present.

## Tests

```sh
npm test
npm run build
npm run test:e2e
```

The API suite uses Node’s test runner and real SQLite, including a temporary on-disk restart test. The Playwright suite runs the production client against Express with a separate in-memory database and an ephemeral port. Chrome is the default browser. To use bundled Chromium, run `npx playwright install chromium` and set `BROWSER_CHANNEL=chromium` before the browser tests.

Coverage includes validation, literal HTML and Unicode input, stale writes, cross-notebook isolation, persistence, both delete paths, keyboard shortcuts, filtering, theme and view preferences, archiving, mobile navigation, failed requests and retry. Browser tests simulate viewport widths from 320 to 1440 pixels.

## Development Process

Codex assisted with implementation, tests and documentation. The prompts below are excerpts from the assessment supplied to the assistant. The checks describe what was run during this build.

### 1. Saving notes

**Prompt** — “Create a note with a title and content.” and “Update an existing note.”

**AI output** — A Vue editor, async fetch functions, Express routes and SQLite queries.

**Refinement and verification** — The editor works on a draft. The server checks a revision in the SQL update or delete. A test issues two edits with the same revision and expects one success and one conflict. A browser test interrupts a save, checks that the text remains and retries.

**Why** — A second tab or a lost connection should not silently erase someone’s work.

### 2. Responsive layout

**Prompt** — “Use Vue.js (JavaScript-based) to create a responsive user interface for managing notes.”

**AI output** — A three-column grid, a collapsible sidebar and a custom SVG landscape behind the page title.

**Refinement and verification** — Review of the first screenshots showed a long date wrapping on phones and falling over the hills at tablet widths. The smaller view now uses a shorter date, and a gradient improves contrast behind the text. Browser tests check horizontal overflow at seven widths and run the CRUD flow at 375 and 1366 pixels.

**Why** — A readable heading and reachable actions matter more than showing the entire illustration.

### 3. Testing the destructive action

**Prompt** — “Delete a note with a confirmation prompt.”

**AI output** — A confirmation dialog that includes the note title, plus Playwright flows for the card menu and editor.

**Refinement and verification** — The test cancels first, reopens the same note, confirms deletion and reloads. A fixed test port caused a collision during reruns, so the test harness now starts Express in-process on an available port.

**Why** — Cancellation and persistence are separate guarantees. A disposable test database also protects local notes.

## Credits

DM Sans and Lora are bundled through Fontsource under the SIL Open Font License. Icons come from Lucide. The logo and landscape are project-specific SVGs.

## Standalone Cloudflare demo (optional)

The repository includes a separate Worker entry point without changing local Express or Docker. Use a Cloudflare account on the free plan, create a D1 database named `leafnote-db`, and set the database ID in `wrangler.jsonc` to your own database ID. Run from the repository root:

```sh
npm ci
npm run build
npx wrangler d1 migrations apply leafnote-db --remote
npx wrangler deploy
```

For Git integration, select the branch containing the Worker configuration (the current demo uses `cloudflare-deploy`), use `npm run build` as the build command and `npx wrangler deploy` as the deploy command. Apply the SQL migration in `drizzle/0000_notes.sql` to the remote D1 database before testing. The public demo uses a random browser cookie as a bearer token for notebook isolation, not account authentication. Clearing cookies loses access to that notebook. Do not store sensitive information in the demo. Local SQLite and remote D1 are independent. Standalone deployment was manually verified by the project owner on 25 December 2026.

After deployment, verify `/api/health` and create, edit, reload and delete a test note in the browser.

### Live demo and manual verification

[Open Leafnote](https://leafnote.chow052206.workers.dev)

Manual verification performed by the project owner on 25 December 2026:

| Check | Result |
| --- | --- |
| Local CRUD | Pass |
| Local SQLite persistence after server restart | Pass |
| Hosted CRUD | Pass |
| Hosted D1 persistence after page reload | Pass |
| Separate notebook in incognito browser session | Pass |
| Docker runtime | Not tested (optional bonus) |

Cloudflare deployment preparation was assisted by ChatGPT. These are owner-reported manual checks, not a new automated test run.
