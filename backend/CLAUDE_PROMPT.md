# Backend — Claude Prompt

> Copy everything inside the code block below and paste it to Claude Code to generate the backend.

```
Set up a Python FastAPI backend for a YouTube Video Summarizer app.

Requirements:
- Framework : FastAPI
- Entry file : main.py
- Port       : 8000
- CORS       : allow origin http://localhost:5175 (Vite React dev server)

Endpoint: POST /summarize
  Request body  (JSON): { "url": "<youtube_url>" }
  Response body (JSON): { "summary": "<summarized_text>" }
  Error response      : { "detail": "<error_message>" }  with 4xx/5xx status

Implementation steps inside the endpoint:
  1. Validate that `url` is a recognisable YouTube URL (raise HTTP 422 if not).
  2. Use the `youtube-transcript-api` Python library to fetch the transcript.
  3. Join all transcript segments into a single string.
  4. Summarize the transcript using the Claude API (`anthropic` SDK,
     model: claude-sonnet-4-6). Prompt the model to return a concise summary.
  5. Return { "summary": "<result>" } with HTTP 200.
  6. Catch errors (transcript unavailable, API failure, etc.) and return
     { "detail": "<message>" } with an appropriate HTTP status code.

Also create:
  - requirements.txt  listing: fastapi, uvicorn, youtube-transcript-api, anthropic
  - A short README section explaining how to run:
      pip install -r requirements.txt
      uvicorn main:app --reload --port 8000
```
