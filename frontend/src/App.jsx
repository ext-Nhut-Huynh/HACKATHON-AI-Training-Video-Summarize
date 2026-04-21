import { useState } from 'react'

async function consumeSSE(response, { onText, onSession } = {}) {
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue
      const raw = line.slice(6).trim()
      if (!raw) continue

      let event
      try { event = JSON.parse(raw) } catch { continue }

      if (event.type === 'session') onSession?.(event.session_id)
      else if (event.type === 'text') onText?.(event.text)
      else if (event.type === 'error') throw new Error(event.message)
    }
  }
}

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
    setSummary('')
    setSessionId(null)
    setConversation([])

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

  async function handleAsk() {
    if (!question.trim() || !sessionId) return
    const q = question.trim()
    setQuestion('')
    setAsking(true)

    const newIdx = conversation.length
    setConversation((prev) => [...prev, { q, a: '' }])

    try {
      const response = await fetch('/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId, question: q }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || `Server error ${response.status}`)
      }

      await consumeSSE(response, {
        onText: (text) =>
          setConversation((prev) =>
            prev.map((item, i) =>
              i === newIdx ? { ...item, a: item.a + text } : item,
            ),
          ),
      })
    } catch (err) {
      setError(err.message)
      setConversation((prev) => prev.filter((_, i) => i !== newIdx))
    } finally {
      setAsking(false)
    }
  }

  return (
    <div className="summarizer-card card shadow-sm">
      <div className="card-header">YouTube Video Summarizer</div>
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
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status" />
                Summarizing…
              </>
            ) : (
              'Summarize'
            )}
          </button>
        </div>

        {error && (
          <div className="alert alert-danger py-2 mb-0" role="alert">
            {error}
          </div>
        )}
        <textarea
          className="form-control result-area"
          placeholder="Summary will appear here…"
          value={summary}
          readOnly
        />

        {sessionId && (
          <>
            <hr className="my-1" />

            {conversation.length > 0 && (
              <div className="d-flex flex-column gap-3">
                {conversation.map((item, i) => (
                  <div key={i}>
                    <div className="fw-semibold text-primary mb-1">Q: {item.q}</div>
                    <div className="text-body">
                      {item.a || (
                        <span className="spinner-border spinner-border-sm" role="status" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="input-group">
              <input
                type="text"
                className="form-control"
                placeholder="Ask a follow-up question…"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
                disabled={asking}
              />
              <button
                className="btn btn-outline-primary"
                onClick={handleAsk}
                disabled={asking || !question.trim()}
              >
                {asking ? (
                  <span className="spinner-border spinner-border-sm" role="status" />
                ) : (
                  'Ask'
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
