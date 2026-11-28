import { useEffect, useRef, useState } from 'react'
import { note } from './sound'

const N = 80, W = 640, H = 320, R = 5
const lf = [0]
for (let i = 1; i <= N; i++) lf[i] = lf[i - 1] + Math.log(i)
const lnW = (k: number) => lf[N] - lf[k] - lf[N - k]
const MAXS = lnW(N / 2)
const TMAX = 1500

type P = { x: number; y: number; vx: number; vy: number }
const mk = (): P[] => Array.from({ length: N }, () => {
  const a = Math.random() * 6.283, s = 0.6 + Math.random() * 0.8
  return { x: R + Math.random() * (W / 2 - 2 * R), y: R + Math.random() * (H - 2 * R), vx: Math.cos(a) * s * 2.4, vy: Math.sin(a) * s * 2.4 }
})

const PRESETS: [string, number, number][] = [
  ['Ice melts', 6.01, 22], ['C + O₂ → CO₂', -393.5, 2.9], ['N₂ + 3H₂ → 2NH₃', -92.2, -198.7], ['CaCO₃ → CaO + CO₂', 178, 160.6],
]
const CASES = [
  ['−', '+', 'Always spontaneous', 'ΔG < 0 at every T'],
  ['+', '−', 'Never spontaneous', 'ΔG > 0 at every T'],
  ['−', '−', 'Spontaneous at LOW T', 'enthalpy wins when T is small'],
  ['+', '+', 'Spontaneous at HIGH T', 'entropy wins when T is large'],
]
const QS = [
  { q: 'Which has the HIGHEST entropy per mole?', o: ['H₂O (s)', 'H₂O (l)', 'H₂O (g)'], ok: 2, ex: 'Gas particles have far more positions and speeds available, so many more microstates.' },
  { q: 'Sign of ΔS for N₂(g) + 3H₂(g) → 2NH₃(g)?', o: ['Positive', 'Negative', 'Zero'], ok: 1, ex: '4 mol of gas → 2 mol of gas: fewer free particles, so less disorder → ΔS < 0.' },
]

export default function Entropy() {
  const cv = useRef<HTMLCanvasElement>(null)
  const ps = useRef<P[]>(mk())
  const open = useRef(false)
  const Tref = useRef(300)
  const [isOpen, setOpen] = useState(false)
  const [T, setT] = useState(300)
  const [nL, setNL] = useState(N)
  const [hist, setHist] = useState<number[]>([0])
  const [dH, setDH] = useState(178)
  const [dS, setDS] = useState(160.6)
  const [qi, setQi] = useState(0)
  const [pick, setPick] = useState<number | null>(null)

  useEffect(() => { Tref.current = T }, [T])
  useEffect(() => {
    const c = cv.current!, ctx = c.getContext('2d')!
    let raf = 0, f = 0
    const loop = () => {
      const fac = Math.pow(Tref.current / 300, 0.9) // kinetic energy ∝ T: hotter gas visibly moves faster
      const half = W / 2
      for (const p of ps.current) {
        p.x += p.vx * fac * 0.5; p.y += p.vy * fac * 0.5
        if (p.x < R) { p.x = R; p.vx = Math.abs(p.vx) }
        if (p.x > W - R) { p.x = W - R; p.vx = -Math.abs(p.vx) }
        if (!open.current && p.x > half - R) { p.x = half - R; p.vx = -Math.abs(p.vx) }
        if (p.y < R) { p.y = R; p.vy = Math.abs(p.vy) }
        if (p.y > H - R) { p.y = H - R; p.vy = -Math.abs(p.vy) }
      }
      ctx.fillStyle = 'rgba(11,13,20,0.28)'; ctx.fillRect(0, 0, W, H)
      if (!open.current) { ctx.fillStyle = '#c6ff00'; ctx.fillRect(half - 2, 0, 4, H) }
      const hot = Math.min(1, Tref.current / TMAX)
      for (const p of ps.current) {
        ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, 6.283)
        ctx.fillStyle = `hsl(${90 - hot * 90 + (p.x > half ? 80 : 0)} 100% 60%)`
        ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8; ctx.fill()
      }
      ctx.shadowBlur = 0
      if (++f % 6 === 0) {
        const k = ps.current.filter((p) => p.x < half).length
        setNL(k)
        setHist((h) => [...h.slice(-199), lnW(k)])
        if (open.current && f % 24 === 0) note(200 + (lnW(k) / MAXS) * 500)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  const release = () => { open.current = true; setOpen(true) }
  const reset = () => { ps.current = mk(); open.current = false; setOpen(false); setHist([0]) }

  const S = lnW(nL)
  const pts = hist.map((v, i) => `${(i / 199) * 400},${100 - (v / MAXS) * 90}`).join(' ')
  const dG = (t: number) => dH - (t * dS) / 1000
  const g = dG(T)
  const gmax = Math.max(Math.abs(dG(0)), Math.abs(dG(TMAX)), 50)
  const line = `0,${100 - (dG(0) / gmax) * 90} 400,${100 - (dG(TMAX) / gmax) * 90}`
  const Tx = dS !== 0 ? (dH * 1000) / dS : NaN
  const caseIdx = dH <= 0 ? (dS >= 0 ? 0 : 2) : dS >= 0 ? 3 : 1
  const Q = QS[qi]

  return (
    <section id="entropy" className="studio">
      <small className="tag"><i className="bond" />Module 05 · Entropy Arena</small>
      <h2 className="mega sm rv">Disorder is<br /><em>a number</em></h2>
      <p className="lead">Entropy is just counting: how many ways can the particles be arranged? Release the gas, watch the count explode, then turn the temperature and see ΔG flip.</p>

      <div className="ctl"><div className="player" style={{ width: '100%', maxWidth: 560 }}>
        <b>T = {T} K</b><input type="range" min="50" max={TMAX} step="10" value={T} onChange={(e) => setT(+e.target.value)} />
      </div></div>

      <div className="stage-grid">
        <div className="panel">
          <canvas ref={cv} width={W} height={H} style={{ width: '100%', background: '#0b0d14' }} />
          <div className="player">
            <button className="btn" onClick={release} disabled={isOpen}>Remove partition</button>
            <button className="chip" onClick={reset}>Reset</button>
            <span className="dim">{nL} left · {N - nL} right</span>
          </div>
          <p>Microstates W = C({N},{nL}) ≈ <b>10<sup>{(S / Math.LN10).toFixed(1)}</sup></b> &nbsp; → &nbsp; S = k ln W</p>
          <svg viewBox="0 0 400 110" width="100%">
            <line x1="0" x2="400" y1={100 - 90} y2={100 - 90} stroke="#fff3" strokeDasharray="4 4" />
            <text x="4" y="9" fill="#fff8" fontSize="10">max entropy (50 : 50)</text>
            <polyline points={pts} fill="none" stroke="#ff2bd6" strokeWidth="3" />
          </svg>
          {isOpen && nL < N * 0.62 && nL > N * 0.38 && <p className="ex">Volume doubled: ΔS = R ln 2 = +5.76 J mol⁻¹ K⁻¹. The 50 : 50 split has the most microstates, which is why gases spread out.</p>}
        </div>

        <div className="side">
          <div className="panel"><h4>Gibbs: who wins?</h4>
            <div>{PRESETS.map(([n, h, s]) => <button key={n} className={`chip ${dH === h ? 'on' : ''}`} onClick={() => { setDH(h); setDS(s); note(300) }}>{n}</button>)}</div>
            <div className="player"><span>ΔH {dH.toFixed(1)} kJ</span><input type="range" min="-400" max="400" step="1" value={dH} onChange={(e) => setDH(+e.target.value)} /></div>
            <div className="player"><span>ΔS {dS.toFixed(1)} J/K</span><input type="range" min="-300" max="300" step="1" value={dS} onChange={(e) => setDS(+e.target.value)} /></div>
            <p className="eq big2" style={{ fontSize: '1.4rem' }}>ΔG = {dH.toFixed(0)} − ({T})({(dS / 1000).toFixed(3)}) = {g.toFixed(1)} kJ</p>
            <p><b style={{ color: g < 0 ? '#c6ff00' : '#ff2e4d' }}>{g < 0 ? 'Spontaneous at this T' : 'Not spontaneous at this T'}</b></p>
            <svg viewBox="0 0 400 200" width="100%">
              <line x1="0" x2="400" y1="100" y2="100" stroke="#fff5" />
              <polyline points={line} fill="none" stroke="#c6ff00" strokeWidth="3" />
              <circle cx={(T / TMAX) * 400} cy={100 - (g / gmax) * 90} r="7" fill="#ff2bd6" />
              {Tx > 0 && Tx < TMAX && <><line x1={(Tx / TMAX) * 400} x2={(Tx / TMAX) * 400} y1="0" y2="200" stroke="#00e5ff" strokeDasharray="4 4" /><text x={(Tx / TMAX) * 400 + 4} y="14" fill="#00e5ff" fontSize="11">T = ΔH/ΔS = {Tx.toFixed(0)} K</text></>}
              <text x="4" y="195" fill="#fff8" fontSize="10">ΔG vs T (0 → {TMAX} K)</text>
            </svg>
          </div>
          <div className="panel"><h4>Four cases</h4>
            {CASES.map((c, i) => <p key={i} style={{ opacity: i === caseIdx ? 1 : 0.35, fontWeight: i === caseIdx ? 700 : 400 }}>ΔH {c[0]}, ΔS {c[1]} → {c[2]} <span className="dim">({c[3]})</span></p>)}
          </div>
          <div className="panel"><h4>Predict</h4><p>{Q.q}</p>
            {Q.o.map((o, i) => <button key={o} className={`opt ${pick !== null ? (i === Q.ok ? 'good' : i === pick ? 'bad' : '') : ''}`} onClick={() => pick === null && setPick(i)}>{o}</button>)}
            {pick !== null && <><p className="ex">{pick === Q.ok ? '✓ ' : '✗ '}{Q.ex}</p><button className="chip" onClick={() => { setQi((qi + 1) % QS.length); setPick(null) }}>Next question</button></>}
          </div>
        </div>
      </div>
    </section>
  )
}
