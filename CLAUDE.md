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

Uses **Bootstrap 5.3.3** compiled from SCSS with **Poppins** font (same stack as `ai-training-practical` repo).

### Active theme — EasyPark-inspired palette

| Token | Value | Role |
|---|---|---|
| `$primary` | `#872879` | Buttons, links, card header |
| `$primary` hover | `#740668` | |
| `$dark` accent | `#56004d` | Headings |
| Highlight | `#ff52a3` | Hot-pink accent |
| `$secondary` | `#ffb1d5` | Soft pink |
| `$info` | `#007fc9` | Blue |
| Navy | `#1c205c` | Deep navy |
| `$danger` / error | `#ff5247` | |
| Body bg | `#f5f4f9` | Light lavender |
| Font | `#242224` | Near-black |
| Font light | `#686868` | |
| Border radius | `10px` buttons, `4px` inline | |
| Heading letter-spacing | `-0.02em` | |
| Body text | `18px / 34px` | |

All overrides live in `frontend/src/assets/scss/app.scss` — edit variables there, not inline styles.

### Reference brand inspected

- **EasyPark** (`https://www.easypark.com`) — purple `#872879` / hot-pink `#ff52a3` on `#f5f4f9`
- **Flowbird** (Flowbird Mobility Solutions PDF) — red `#ED1C24` / orange `#F15A24` (available as named SCSS variables if needed)

## Backend developer notes

The `backend/CLAUDE_PROMPT.md` file contains a ready-to-use prompt to paste into Claude Code to generate the full FastAPI service. The integration contract is also annotated directly in `frontend/src/App.jsx`.
