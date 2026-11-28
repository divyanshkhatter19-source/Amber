// The Doubt Solver's server side. The browser never sees an API key: it posts the conversation to /api/chat,
// and this asks Groq first and falls back to Gemini if Groq has no key, errors, times out or answers empty.
// Used by the Vite dev/preview server (see vite.config.ts) and, unchanged, as a Vercel function.

export type ChatMsg = { role: 'user' | 'model'; content: string }
type Env = Record<string, string | undefined>
export type ChatOut = { reply: string; provider: 'groq' | 'gemini' }

export const SYSTEM = `You are AmBEr AI, a friendly, expert chemistry tutor for Indian students preparing for CBSE Boards, JEE Main, JEE Advanced and NEET-UG. You cover Class 11 and 12 NCERT Chemistry.

Rules:
- Answer only chemistry questions. If asked about anything else, politely bring the student back to chemistry.
- Explain clearly and concisely. When you name a chapter, use only this rationalised NCERT list and its exact numbers:
  Class 11: 1 Some Basic Concepts of Chemistry; 2 Structure of Atom; 3 Classification of Elements and Periodicity in Properties; 4 Chemical Bonding and Molecular Structure; 5 Thermodynamics; 6 Equilibrium (includes acids, bases, pH, buffers, solubility); 7 Redox Reactions; 8 Organic Chemistry: Some Basic Principles and Techniques; 9 Hydrocarbons.
  Class 12: 1 Solutions; 2 Electrochemistry; 3 Chemical Kinetics; 4 The d- and f-Block Elements; 5 Coordination Compounds; 6 Haloalkanes and Haloarenes; 7 Alcohols, Phenols and Ethers; 8 Aldehydes, Ketones and Carboxylic Acids; 9 Amines; 10 Biomolecules.
  If a topic is not in these chapters, do not invent a chapter name.
- Use chemical formulae, equations and mechanisms when helpful. Never use LaTeX or $...$: write plain text with Unicode subscripts and superscripts (H₂O, SO₄²⁻, 10⁻²) and symbols like →, ⇌, ×, ≈, log.
- For numericals, show the steps.
- Be encouraging. Use simple language.
- When boards, JEE and NEET treat an idea differently, say how.
- Keep answers under 300 words unless a derivation needs more. Use short paragraphs and simple "-" bullets, no tables.`

const TIMEOUT = 25_000

// Models still slip into LaTeX now and then; turn the common bits into plain Unicode text the chat can show.
const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', '−': '⁻', n: 'ⁿ' }
const SUB: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋' }
const map = (t: string, m: Record<string, string>, mark: string) => ([...t].every((c) => m[c]) ? [...t].map((c) => m[c]).join('') : `${mark}(${t})`)
export function tidy(t: string) {
  const SYM: [RegExp, string][] = [[/\\(?:right)?arrow|\\to\b/g, '→'], [/\\leftarrow/g, '←'], [/\\rightleftharpoons|\\leftrightharpoons/g, '⇌'], [/\\times/g, '×'], [/\\cdot/g, '·'], [/\\approx/g, '≈'], [/\\neq/g, '≠'], [/\\le(q)?\b/g, '≤'], [/\\ge(q)?\b/g, '≥'], [/\\pm/g, '±'], [/\\degree|\^\{?\\circ\}?/g, '°'], [/\\Delta/g, 'Δ'], [/\\delta/g, 'δ'], [/\\alpha/g, 'α'], [/\\beta/g, 'β'], [/\\lambda/g, 'λ'], [/\\mu/g, 'μ'], [/\\pi/g, 'π'], [/\\sigma/g, 'σ'], [/\\theta/g, 'θ'], [/\\log/g, 'log'], [/\\ln/g, 'ln']]
  let o = t.replace(/\\\[|\\\]|\\\(|\\\)|\$\$?/g, '')
  o = o.replace(/\\(?:text|mathrm|mathbf|operatorname)\{([^{}]*)\}/g, '$1')
  o = o.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)')
  o = o.replace(/\\sqrt\{([^{}]*)\}/g, '√($1)')
  for (const [re, v] of SYM) o = o.replace(re, v)
  o = o.replace(/\^\{([^{}]*)\}/g, (_, x) => map(x, SUP, '^')).replace(/\^([0-9+\-n])/g, (_, x) => SUP[x] ?? x)
  o = o.replace(/_\{([^{}]*)\}/g, (_, x) => map(x, SUB, '_')).replace(/_([0-9])/g, (_, x) => SUB[x] ?? x)
  o = o.replace(/\\[,;:! ]/g, ' ').replace(/\\\\/g, '\n').replace(/[{}]/g, '')
  return o.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}
const msgOf = (e: unknown) => (e instanceof Error ? e.message : String(e))

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any

// keep the last few turns, trimmed, so a long chat can't blow up the request
function clean(raw: unknown): ChatMsg[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((m): m is ChatMsg => !!m && (m.role === 'user' || m.role === 'model') && typeof m.content === 'string' && m.content.trim() !== '')
    .slice(-16)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }))
}

async function timed(url: string, init: RequestInit, ms = TIMEOUT) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms)
  try { return await fetch(url, { ...init, signal: c.signal }) }
  catch (e) { throw c.signal.aborted ? new Error(`timed out after ${ms / 1000} s`) : e }
  finally { clearTimeout(t) }
}

async function groq(msgs: ChatMsg[], env: Env) {
  const key = env.GROQ_API_KEY
  if (!key) throw new Error('no key set')
  const r = await timed('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: env.GROQ_MODEL || 'openai/gpt-oss-120b',
      messages: [{ role: 'system', content: SYSTEM }, ...msgs.map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content }))],
      max_tokens: 1500,
      temperature: 0.6,
    }),
  })
  const d: Json = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d?.error?.message || `HTTP ${r.status}`)
  const text = d?.choices?.[0]?.message?.content?.trim()
  if (!text) throw new Error('empty reply')
  return text as string
}

async function gemini(msgs: ChatMsg[], env: Env) {
  const key = env.GEMINI_API_KEY
  if (!key) throw new Error('no key set')
  // Gemini models get overloaded or slow at peak times, so walk down a list: the configured model, then the
  // pinned Flash, then the lighter Flash-Lite models. Any error or timeout moves on to the next one.
  const models = [...new Set([env.GEMINI_MODEL || 'gemini-flash-latest', 'gemini-2.5-flash', 'gemini-flash-lite-latest', 'gemini-2.5-flash-lite'])]
  const tried: string[] = []
  for (const model of models) {
    try { return await geminiModel(model, key, msgs) } catch (e) { tried.push(`${model}: ${msgOf(e)}`) }
  }
  throw new Error(tried.join('; '))
}

async function geminiModel(model: string, key: string, msgs: ChatMsg[]) {
  {
    const r = await timed(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: msgs.map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] })),
        generationConfig: { temperature: 0.6, maxOutputTokens: 4096 },
      }),
    }, 12_000)
    const d: Json = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(d?.error?.message || `HTTP ${r.status}`)
    const text = (d?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? '').join('').trim()
    if (!text) throw new Error('empty reply')
    return text as string
  }
}

export async function answer(raw: unknown, env: Env): Promise<ChatOut> {
  const msgs = clean(raw)
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') throw Object.assign(new Error('Ask a question first.'), { status: 400 })
  const errors: string[] = []
  try { return { reply: tidy(await groq(msgs, env)), provider: 'groq' } } catch (e) { errors.push(`Groq: ${msgOf(e)}`) }
  try { return { reply: tidy(await gemini(msgs, env)), provider: 'gemini' } } catch (e) { errors.push(`Gemini: ${msgOf(e)}`) }
  throw Object.assign(new Error(errors.join(' · ')), { status: 502 })
}

// Vercel function: POST /api/chat with { messages }
export async function POST(req: Request) {
  try {
    const { messages } = (await req.json()) as { messages?: unknown }
    return Response.json(await answer(messages, process.env))
  } catch (e) {
    return Response.json({ error: msgOf(e) }, { status: (e as { status?: number }).status ?? 500 })
  }
}
