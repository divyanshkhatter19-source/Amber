import { useEffect, useRef, useState } from 'react'

type Msg = { role: 'user' | 'model'; content: string; via?: 'groq' | 'gemini'; err?: boolean }

// light formatting for model replies: **bold** and `code`, nothing else
const fmt = (line: string) => line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) =>
  part.startsWith('**') && part.endsWith('**') ? <b key={i}>{part.slice(2, -2)}</b>
    : part.startsWith('`') && part.endsWith('`') ? <code key={i}>{part.slice(1, -1)}</code>
      : part)

export default function ChatBot({ onClose }: { onClose: () => void }) {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottom = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs, loading])

  const send = async () => {
    const q = input.trim()
    if (!q || loading) return
    const userMsg: Msg = { role: 'user', content: q }
    const next = [...msgs, userMsg]
    setMsgs(next)
    setInput('')
    setLoading(true)

    // the server holds the keys: Groq answers first, Gemini steps in if Groq fails (see api/chat.ts)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.filter((m) => !m.err).map(({ role, content }) => ({ role, content })) }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.reply) throw new Error(data.error || `The doubt solver is unavailable (HTTP ${res.status}).`)
      setMsgs((prev) => [...prev, { role: 'model', content: data.reply, via: data.provider }])
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      const hint = /no key set/.test(message) ? '\n\nAdd GROQ_API_KEY and/or GEMINI_API_KEY to app/.env (see app/.env.example).' : ''
      setMsgs((prev) => [...prev, { role: 'model', content: `Could not get an answer. ${message}${hint}`, err: true }])
    } finally {
      setLoading(false)
    }
  }

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  return (
    <div className="chatbot-overlay" data-lenis-prevent>
      <div className="chatbot glass">
        {/* header */}
        <div className="cb-header">
          <div className="cb-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--acc)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span>AmBEr Doubt Solver</span>
          </div>
          <button className="cb-close" onClick={onClose} aria-label="Close chatbot">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* messages */}
        <div className="cb-messages">
          {msgs.length === 0 && (
            <div className="cb-welcome">
              <p className="cb-wave">👋</p>
              <h3>Hey there!</h3>
              <p>I'm your AI chemistry doubt solver. Ask me anything about Class 11 & 12 Chemistry — NCERT, JEE, NEET, or Boards!</p>
              <div className="cb-suggestions">
                {['Explain hybridization of SF₆', 'What is Le Chatelier\'s principle?', 'Solve: Find pH of 0.01M HCl', 'Difference between SN1 and SN2'].map((s) => (
                  <button key={s} className="chip" onClick={() => { setInput(s); inputRef.current?.focus() }}>{s}</button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={`cb-msg ${m.role === 'user' ? 'user' : 'assistant'}`}>
              {m.role === 'model' && (
                <div className="cb-avatar">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--acc)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </div>
              )}
              <div className="cb-bubble">
                {m.content.split('\n').map((line, j) => <p key={j}>{line ? fmt(line) : '\u00a0'}</p>)}
                {m.via && <small className="cb-via">answered via {m.via === 'groq' ? 'Groq' : 'Gemini'}</small>}
              </div>
            </div>
          ))}
          {loading && (
            <div className="cb-msg assistant">
              <div className="cb-avatar">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--acc)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <div className="cb-bubble"><span className="cb-typing"><i /><i /><i /></span></div>
            </div>
          )}
          <div ref={bottom} />
        </div>

        {/* input */}
        <div className="cb-input">
          <input
            ref={inputRef}
            type="text"
            placeholder="Ask a chemistry doubt..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
          />
          <button className="cb-send" onClick={send} disabled={!input.trim() || loading} aria-label="Send">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
