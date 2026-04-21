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

export default function App() {
  const [url, setUrl] = useState('')
  const [summary, setSummary] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sessionId, setSessionId] = useState(null)

  const [question, setQuestion] = useState('')
  const [asking, setAsking] = useState(false)
  const [conversation, setConversation] = useState([])

  async function handleSummarize() {
    if (!url.trim()) return
    setLoading(true)
    setError('')
    setSummary('')
    setSessionId(null)
    setConversation([])

    try {
      const response = await fetch('/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.detail || `Server error ${response.status}`)
      }

      await consumeSSE(response, {
        onText: (text) => setSummary((prev) => prev + text),
        onSession: (sid) => setSessionId(sid),
      })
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
