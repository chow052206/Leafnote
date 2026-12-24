# Leafnote

A simple note management application for the SuDu AI internship assessment. Users can create, view, edit and delete text-based notes.

[Live demo](https://leafnote.chow052206.workers.dev)

The app starts with four sample notes: Assignment checklist, Internship preparation, Things to do and Thailand trip.

## Tech stack

- Frontend: Vue 3 and JavaScript
- Backend: Node.js and Express
- Local database: SQLite
- Online demo: Cloudflare Workers and D1

## Features

- Create, view, update and delete notes with a confirmation dialog.
- Responsive layout, search, labels, pinning and archiving.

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

## Testing

Run `npm test` for API tests and `npm run test:e2e` for browser tests (Chrome required by default).

I manually tested local and online CRUD, local persistence after restarting the server, online persistence after refreshing, and separate notebooks in an incognito browser session. These checks passed before the sample notes were updated. Browser test expectations have been updated for the four new notes, but the tests have not been rerun. Docker runtime has not been tested.

## Deployment

The online demo uses a separate Cloudflare Worker with D1. The local Express and SQLite version remains available using the quick start instructions above. The online demo uses browser cookies to separate notebooks; it does not have account authentication. Clearing cookies may lose access to notes.

To deploy to your own Cloudflare account, create a D1 database, update the database ID in `wrangler.jsonc`, then run:

```sh
npm ci
npm run build
npx wrangler d1 migrations apply leafnote-db --remote
npx wrangler deploy
```

ChatGPT assisted with the Cloudflare deployment configuration and documentation.

## Credits

Fonts: DM Sans and Lora (Fontsource). Icons: Lucide.
