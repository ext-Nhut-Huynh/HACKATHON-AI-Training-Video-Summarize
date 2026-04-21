# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Hackathon project: AI-powered summarization of YouTube training/educational videos.

- **Frontend**: React + Vite (`frontend/`) — runs on `http://localhost:5175`
- **Backend**: Python FastAPI (`backend/`) — runs on `http://localhost:8000`
- **Remote**: `git@github.com:ext-Nhut-Huynh/HACKATHON-AI-Training-Video-Summarize.git`
- FE and BE are developed on **separate branches** of the same repo.

## Commands

```bash
# Frontend
cd frontend
npm install       # install deps
npm run dev       # dev server → http://localhost:5175
npm run build     # production build
npm run lint      # ESLint

# Backend (once scaffolded)
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

## Architecture

```
/
├── frontend/               # Vite + React 19
│   └── src/
│       ├── App.jsx         # Single-page UI: URL input → Summarize → result textarea
│       ├── main.jsx        # Entry point — imports assets/scss/app.scss
│       └── assets/scss/
│           └── app.scss    # Bootstrap 5 + design token overrides
├── backend/
│   └── CLAUDE_PROMPT.md    # Ready-to-use Claude prompt for backend scaffolding
└── CLAUDE.md
```

### Frontend flow

`App.jsx` holds all UI state. On submit it calls `POST http://localhost:8000/summarize` with `{ url }` and renders `data.summary` in the read-only textarea. Error messages surface via a Bootstrap alert.

### Backend contract

| | |
|---|---|
| Endpoint | `POST /summarize` |
| Request | `{ "url": "<youtube_url>" }` |
| Success | `{ "summary": "<text>" }` HTTP 200 |
| Error | `{ "detail": "<message>" }` 4xx/5xx |

Steps: validate URL → fetch transcript via `youtube-transcript-api` → summarize with Claude API (`anthropic` SDK, `claude-sonnet-4-6`) → return summary.

See `frontend/src/App.jsx` for the annotated `[BACKEND INTEGRATION POINT]` comment and `backend/CLAUDE_PROMPT.md` for a copy-paste Claude prompt to scaffold the full service.

## Styling

Uses **Bootstrap 5.3.3** compiled from SCSS with **DM Sans** font (Arrive brand font).  
Page title: `AI Training Video Summarizer | Arrive`. Favicon: `public/arrive-favicon.ico`.

### Active theme — Arrive brand palette

Source: https://arrive.com/en (CSS variables from Next.js stylesheet)

| Token | Value | Role |
|---|---|---|
| `$primary` | `#00c758` | Primary green — buttons, focus rings |
| green-400 | `#05df72` | Bright green — card header text, hover |
| green-600 | `#00a544` | Darker green |
| `$dark` | `#000000` | Card header background |
| Body bg | `#f9fafb` | Near-white |
| `$danger` | `#fb2c36` | Error red |
| Body text | `#374151` | Gray-700 |
| Border radius | `.375rem` / `.5rem` | md / lg |

Card header: black bg + bright green text. All overrides in `frontend/src/assets/scss/app.scss`.

### Previous themes (variables retained in app.scss)

- **EasyPark** — purple `#872879`, hot-pink `#ff52a3`, Poppins font
- **Flowbird** — red `#ED1C24`, orange `#F15A24` (named `$flowbird-*` variables)

## Backend developer notes

The `backend/CLAUDE_PROMPT.md` file contains a ready-to-use prompt to paste into Claude Code to generate the full FastAPI service. The integration contract is also annotated directly in `frontend/src/App.jsx`.
