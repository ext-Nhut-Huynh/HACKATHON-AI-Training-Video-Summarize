import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'

// ── helpers ───────────────────────────────────────────────────────────────────

function mockFetch(payload, { ok = true, status = 200 } = {}) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
    ok,
    status,
    json: async () => payload,
  })
}

// ── render helpers ────────────────────────────────────────────────────────────

const getUrlInput  = () => screen.getByPlaceholderText(/paste youtube url/i)
const getButton    = () => screen.getByRole('button', { name: /summarize/i })
const getTextarea  = () => screen.getByPlaceholderText(/summary will appear here/i)

// ─────────────────────────────────────────────────────────────────────────────

describe('App — initial render', () => {
  it('renders the page heading', () => {
    render(<App />)
    expect(screen.getByText(/youtube video summarizer/i)).toBeInTheDocument()
  })

  it('renders a URL input that is empty', () => {
    render(<App />)
    expect(getUrlInput()).toHaveValue('')
  })

  it('renders the Summarize button', () => {
    render(<App />)
    expect(getButton()).toBeInTheDocument()
  })

  it('Summarize button is disabled when input is empty', () => {
    render(<App />)
    expect(getButton()).toBeDisabled()
  })

  it('renders the read-only result textarea', () => {
    render(<App />)
    expect(getTextarea()).toBeInTheDocument()
    expect(getTextarea()).toHaveAttribute('readonly')
  })

  it('does not show an error alert on initial render', () => {
    render(<App />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

// ─────────────────────────────────────────────────────────────────────────────

describe('App — URL input interaction', () => {
  it('enables the Summarize button when a URL is typed', async () => {
    render(<App />)
    await userEvent.type(getUrlInput(), 'https://www.youtube.com/watch?v=abc123')
    expect(getButton()).toBeEnabled()
  })

  it('keeps the button disabled when input contains only whitespace', async () => {
    render(<App />)
    await userEvent.type(getUrlInput(), '   ')
    expect(getButton()).toBeDisabled()
  })
})

// ─────────────────────────────────────────────────────────────────────────────

describe('App — successful API call', () => {
  afterEach(() => vi.restoreAllMocks())

  it('calls POST /summarize with the typed URL', async () => {
    const spy = mockFetch({ summary: 'Great video.' })
    render(<App />)
    await userEvent.type(getUrlInput(), 'https://youtu.be/abc')
    await userEvent.click(getButton())
    await waitFor(() => expect(spy).toHaveBeenCalledOnce())

    const [url, options] = spy.mock.calls[0]
    expect(url).toBe('http://localhost:8000/summarize')
    expect(JSON.parse(options.body)).toEqual({ url: 'https://youtu.be/abc' })
  })

  it('shows the summary returned by the backend', async () => {
    mockFetch({ summary: 'This video covers React testing.' })
    render(<App />)
    await userEvent.type(getUrlInput(), 'https://youtu.be/abc')
    await userEvent.click(getButton())
    await waitFor(() =>
      expect(getTextarea()).toHaveValue('This video covers React testing.')
    )
  })

  it('clears any previous error when a new request succeeds', async () => {
    // first call fails
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({ detail: 'oops' }) })
      .mockResolvedValueOnce({ ok: true,  status: 200, json: async () => ({ summary: 'ok' }) })

    render(<App />)
    await userEvent.type(getUrlInput(), 'https://youtu.be/abc')
    await userEvent.click(getButton())
    await waitFor(() => screen.getByRole('alert'))

    await userEvent.click(getButton())
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
  })
})

// ─────────────────────────────────────────────────────────────────────────────

describe('App — API error handling', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows the backend detail message on 4xx/5xx', async () => {
    mockFetch({ detail: 'Transcript not available' }, { ok: false, status: 422 })
    render(<App />)
    await userEvent.type(getUrlInput(), 'https://youtu.be/abc')
    await userEvent.click(getButton())
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Transcript not available')
    )
  })

  it('falls back to a generic message when response has no detail', async () => {
    mockFetch({}, { ok: false, status: 500 })
    render(<App />)
    await userEvent.type(getUrlInput(), 'https://youtu.be/abc')
    await userEvent.click(getButton())
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Server error 500')
    )
  })

  it('shows a network error message when fetch rejects', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network failure'))
    render(<App />)
    await userEvent.type(getUrlInput(), 'https://youtu.be/abc')
    await userEvent.click(getButton())
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Network failure')
    )
  })

  it('clears the previous summary when a new request errors', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: true,  status: 200, json: async () => ({ summary: 'old summary' }) })
      .mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({ detail: 'fail' }) })

    render(<App />)
    await userEvent.type(getUrlInput(), 'https://youtu.be/abc')
    await userEvent.click(getButton())
    await waitFor(() => expect(getTextarea()).toHaveValue('old summary'))

    await userEvent.click(getButton())
    await waitFor(() => expect(getTextarea()).toHaveValue(''))
  })
})

// ─────────────────────────────────────────────────────────────────────────────

describe('App — loading state', () => {
  afterEach(() => vi.restoreAllMocks())

  it('disables the button and input while a request is in flight', async () => {
    // never resolves → stays loading
    vi.spyOn(globalThis, 'fetch').mockReturnValueOnce(new Promise(() => {}))
    render(<App />)
    await userEvent.type(getUrlInput(), 'https://youtu.be/abc')
    await userEvent.click(getButton())

    expect(getButton()).toBeDisabled()
    expect(getUrlInput()).toBeDisabled()
  })

  it('shows "Summarizing…" text on the button while loading', async () => {
    vi.spyOn(globalThis, 'fetch').mockReturnValueOnce(new Promise(() => {}))
    render(<App />)
    await userEvent.type(getUrlInput(), 'https://youtu.be/abc')
    await userEvent.click(getButton())

    expect(screen.getByText(/summarizing/i)).toBeInTheDocument()
  })
})

// ─────────────────────────────────────────────────────────────────────────────

describe('App — Enter key submits', () => {
  afterEach(() => vi.restoreAllMocks())

  it('triggers summarize when Enter is pressed in the URL input', async () => {
    const spy = mockFetch({ summary: 'via keyboard' })
    render(<App />)
    await userEvent.type(getUrlInput(), 'https://youtu.be/abc{Enter}')
    await waitFor(() => expect(spy).toHaveBeenCalledOnce())
  })
})
