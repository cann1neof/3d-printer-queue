# Print queue

Local 3D-print queue. Paste a MakerWorld variant link and a filament; the queue orders itself for the fewest
filament swaps, puts long prints overnight, never lets a print end in the middle of the night, and keeps a gap
between prints. Advisory only: it never controls the printer.

## Run

```bash
npm install
npm run dev        # UI on http://localhost:5173, API on http://127.0.0.1:4717
```

Single process instead: `npm run build && npm start` → http://127.0.0.1:4717.

`npm test` runs the scheduler tests. Data (SQLite + cached covers) lives in `data/`.

## Stack

- Frontend: React + TypeScript + Vite, [Mantine](https://mantine.dev) components only (`src/`).
- Backend: Node + Express + built-in `node:sqlite` (`server/`). Listens on localhost only.
- `server/scheduler.ts` — ordering rules; `server/makerworld.ts` — everything that touches the unofficial API;
  `server/core.ts` — the functions that HTTP and MCP both wrap.

## Opening a model

No Bambu account token is used. **Open on MakerWorld** opens the page of exactly the variant you queued; click
MakerWorld's own "Open in Bambu Studio" there (your browser is already logged in).

## HTTP API

| Method | Path | Does |
|---|---|---|
| POST | `/api/jobs` `{url, filaments: [{material, color}], name?, durationMin?}` | scrape + add, one job per plate |
| POST | `/api/preview` `{url}` | scrape only |
| GET | `/api/queue` | current print + schedule + swap list |
| GET | `/api/next` | next job, whether it can start now, swaps to do first |
| POST | `/api/jobs/:id/status` `{status}` | `printing` / `done` / `cancelled` / `queued` |
| PATCH | `/api/jobs/:id` `{durationMin?, filaments?}` | edit |
| DELETE | `/api/jobs/:id` | remove |
| GET | `/api/jobs/:id/open` | 302 to the MakerWorld page of the queued variant |
| GET / PUT | `/api/settings` | settings |

## MCP

Streamable HTTP at `http://127.0.0.1:4717/mcp`. Tools: `add_print`, `get_queue`, `next_print`, `set_status`,
`remove_print`.

```bash
claude mcp add --transport http print-queue http://127.0.0.1:4717/mcp
```
