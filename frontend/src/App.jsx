import { useState } from 'react'

// ── BACKEND CONFIG ─────────────────────────────────────────────────────────────
// Change this to the actual backend host/port when deploying.
const BACKEND_URL = 'http://localhost:8000'

// ── MOCK MODE ──────────────────────────────────────────────────────────────────
// Controlled via VITE_MOCK_MODE env var.
// Set VITE_MOCK_MODE=true in .env.development to use fake data (2s delay).
// Automatically false in test and production environments.
const MOCK_MODE = import.meta.env.VITE_MOCK_MODE === 'true'

const MOCK_SUMMARY =
  `This video provides a comprehensive overview of modern AI training techniques. ` +
  `The presenter covers supervised learning fundamentals, then transitions into ` +
  `transformer architectures and attention mechanisms. Key takeaways include best ` +
  `practices for dataset preparation, fine-tuning pre-trained models, and evaluating ` +
  `performance with real-world benchmarks. Suitable for intermediate practitioners ` +
  `looking to bridge theory and production deployment.`

function mockFetch() {
  return new Promise((resolve) =>
    setTimeout(() => resolve({ summary: MOCK_SUMMARY }), 2000)
  )
}

// ── Skeleton lines shown while the API is in flight ───────────────────────────
function SkeletonLoader() {
  return (
    <div className="skeleton-box" aria-label="Loading summary…">
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} className="skeleton-line" />
      ))}
    </div>
  )
}

export default function App() {
  const [url, setUrl]       = useState('')
  const [result, setResult] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError]   = useState('')

  async function handleSummarize() {
    if (!url.trim()) return
    setLoading(true)
    setError('')
    setResult('')
    try {
      // ── [BACKEND INTEGRATION POINT] ────────────────────────────────────────
      //
      // 📌 FOR BACKEND DEVELOPER — use the block below as a Claude prompt:
      // ┌─────────────────────────────────────────────────────────────────────
      // │ Set up a Python FastAPI backend for a YouTube Video Summarizer app.
      // │
      // │ Requirements:
      // │  - Framework : FastAPI
      // │  - Port      : 8000
      // │  - CORS      : allow origin http://localhost:5175 (React dev server)
      // │
      // │ Endpoint: POST /summarize
      // │   Request body  (JSON): { "url": "<youtube_url>" }
      // │   Response body (JSON): { "summary": "<summarized_text>" }
      // │   Error response      : { "detail": "<error_message>" }  + 4xx/5xx
      // │
      // │ Implementation steps inside the endpoint:
      // │  1. Validate that `url` is a valid YouTube URL.
      // │  2. Use the `youtube-transcript-api` Python library to fetch the
      // │     transcript for the given video.
      // │  3. Summarize the transcript text (use an LLM, e.g. Claude API via
      // │     the `anthropic` SDK, or any NLP approach you prefer).
      // │  4. Return { "summary": "<result>" } with HTTP 200.
      // │  5. Catch errors (invalid URL, transcript unavailable, API failure)
      // │     and return { "detail": "<message>" } with an appropriate status.
      // │
      // │ Dependencies (requirements.txt):
      // │   fastapi, uvicorn, youtube-transcript-api, anthropic (or openai)
      // └─────────────────────────────────────────────────────────────────────

      let data
      if (MOCK_MODE) {
        data = await mockFetch()
      } else {
        const response = await fetch(`${BACKEND_URL}/summarize`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url }),
        })
        if (!response.ok) {
          const err = await response.json().catch(() => ({}))
          throw new Error(err.detail || `Server error ${response.status}`)
        }
        data = await response.json()
      }

      // ── BACKEND RESPONSE ───────────────────────────────────────────────────
      // Expects `data.summary` (string) — the summarized transcript text.
      // ──────────────────────────────────────────────────────────────────────
      setResult(data.summary)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="summarizer-card card shadow-sm">
      <div className="card-header">
        YouTube Video Summarizer
      </div>
      <div className="card-body d-flex flex-column gap-3">
        <div className="input-group">
          <input
            type="text"
            className="form-control"
            placeholder="Paste YouTube URL here…"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSummarize()}
            disabled={loading}
          />
          <button
            className="btn btn-primary"
            onClick={handleSummarize}
            disabled={loading || !url.trim()}
          >
            {loading
              ? <><span className="spinner-border spinner-border-sm me-2" role="status" />Summarizing…</>
              : 'Summarize'}
          </button>
        </div>

        {error && (
          <div className="alert alert-danger py-2 mb-0" role="alert">
            {error}
          </div>
        )}

        {/* While loading show skeleton; after response show the result textarea */}
        {loading
          ? <SkeletonLoader />
          : <textarea
              className="form-control result-area"
              placeholder="Summary will appear here…"
              value={result}
              readOnly
            />
        }
      </div>
    </div>
  )
}
