import { useEffect, useRef, useState } from 'react'
import { note } from './sound'
import { glide } from './nav'

type BProps = { style: React.CSSProperties; depth?: number; dur?: number; delay?: number; cls?: string; f?: number; children: React.ReactNode }
function Badge({ style, depth = 20, dur = 6, delay = 0, cls = '', f = 440, children }: BProps) {
  const inner = useRef<HTMLDivElement>(null)
  const s = useRef({ x: 0, y: 0, vx: 0, vy: 0, drag: false, sx: 0, sy: 0, raf: 0 })
  const apply = () => { const o = s.current; if (inner.current) inner.current.style.transform = `translate(${o.x}px,${o.y}px) rotate(${Math.max(-12, Math.min(12, o.vx * 0.8))}deg) scale(${o.drag ? 1.08 : 1})` }
  const run = () => {
    const o = s.current; cancelAnimationFrame(o.raf)
    const step = () => {
      if (!o.drag) { o.vx += -o.x * 0.12; o.vy += -o.y * 0.12; o.vx *= 0.82; o.vy *= 0.82; o.x += o.vx; o.y += o.vy }
      apply()
      if (o.drag || Math.abs(o.x) + Math.abs(o.y) + Math.abs(o.vx) + Math.abs(o.vy) > 0.05) o.raf = requestAnimationFrame(step)
      else { o.x = o.y = 0; apply() }
    }
    o.raf = requestAnimationFrame(step)
  }
  return (
    <div className={`fb ${cls}`} style={{ ...style, ['--d' as string]: depth }}>
      <div className="fb-m" style={{ ['--dur' as string]: dur + 's', ['--dl' as string]: delay + 's' }}>
        <div ref={inner} className="fb-in"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); const o = s.current; o.drag = true; o.sx = e.clientX - o.x; o.sy = e.clientY - o.y; note(f); run() }}
          onPointerMove={(e) => { const o = s.current; if (o.drag) { o.vx = e.clientX - o.sx - o.x; o.vy = e.clientY - o.sy - o.y; o.x = e.clientX - o.sx; o.y = e.clientY - o.sy } }}
          onPointerUp={() => { s.current.drag = false; run() }}>
          {children}
        </div>
      </div>
    </div>
  )
}

const Tag = ({ tone, text }: { tone: string; text: string }) => (
  <span className="ctag">
    <svg width="18" height="18" viewBox="0 0 24 24" fill={tone} stroke="#0e0f11" strokeWidth="1.2"><path d="M4 3l7 17 2.5-7L21 10.5 4 3Z" /></svg>
    <b style={{ background: tone }}>{text}</b>
  </span>
)

// each tool takes you to the part of the page that does it
const TOOLS: [string, string, () => void][] = [
  ['Predict', 'P', () => glide('.story .step:nth-child(1)', { pulse: '.story .step:nth-child(1) h2' })],
  ['Watch', 'W', () => glide('.lab-stage', { then: () => dispatchEvent(new Event('lab-watch')) })],
  ['Toggle', 'T', () => glide('.story .step:nth-child(2)', { pulse: '.story .step:nth-child(2) .btn' })],
  ['Quiz', 'Q', () => glide('.story .step.quiz', { pulse: '.story .step.quiz .quiz-o' })],
  ['PYQ', 'Y', () => glide('.mods', { center: false, pulse: '.mods .grid.ch' })],
]

export function HeroFloaters({ onOpenChat }: { onOpenChat?: () => void }) {
  const [tool, setTool] = useState(0)
  const use = (i: number) => { setTool(i); note(300 + i * 90); TOOLS[i][2]() }
  // the keys printed on the buttons work too, unless you are typing or a module is open
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest?.("input,textarea,select,[contenteditable]") || document.querySelector('.gx,.mv')) return
      if (e.key.toUpperCase() === 'D' && onOpenChat) { e.preventDefault(); note(660); onOpenChat(); return }
      const i = TOOLS.findIndex(([, key]) => key === e.key.toUpperCase()); if (i >= 0) { e.preventDefault(); use(i) }
    }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  })
  return (
    <>
      <Badge style={{ top: '18%', right: '10%' }} depth={30} dur={7} f={560} cls="hm"><Tag tone="#ff9f5a" text="Student: predict 109.5°?" /></Badge>
      <Badge style={{ top: '36%', right: '3%' }} depth={22} dur={6} delay={0.6} f={420}><span className="pill glass"><i style={{ background: '#7fc4ff' }} />Lone pairs · 2</span></Badge>
      <Badge style={{ top: '58%', right: '8%' }} depth={36} dur={8} delay={1.1} f={500}><span className="pill glass mono">∠HOH 104.5°</span></Badge>
      <Badge style={{ top: '72%', right: '30%' }} depth={18} dur={5.5} delay={0.3} f={380} cls="hm"><span className="pill glass"><i style={{ background: '#c6ff00' }} />σ bond · O–H 96 pm</span></Badge>
      <Badge style={{ top: '14%', right: '36%' }} depth={26} dur={9} delay={1.6} f={620} cls="hm"><span className="pill glass mono">sp³</span></Badge>
      <Badge style={{ top: '80%', right: '4%' }} depth={32} dur={7.5} delay={0.9} f={340} cls="hm"><Tag tone="#6fb2ff" text="Tutor: why does it bend?" /></Badge>
      <div className="toolbar glass">
        {TOOLS.map(([t, key], i) => (
          <button key={t} className={i === tool ? 'on' : ''} onClick={() => use(i)}>{t}<kbd>{key}</kbd></button>
        ))}
        <button className="chat-btn" onClick={() => { note(660); onOpenChat?.() }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
          Doubt Solver
          <kbd>D</kbd>
        </button>
      </div>
    </>
  )
}
