import { useEffect, useState } from 'react'
import { note } from './sound'

const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const sm = (x: number) => { x = cl(x); return x * x * (3 - 2 * x) }
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const g = (x: number, c: number, w: number) => Math.exp(-((x - c) ** 2) / (2 * w * w))
const sg = (x: number, c: number) => 1 / (1 + Math.exp(-(x - c) / 0.04))

type Sub = 'methyl' | 'primary' | 'secondary' | 'tertiary'
const SUBS: [Sub, string][] = [['methyl', 'CH₃–Br'], ['primary', 'CH₃CH₂–Br'], ['secondary', '(CH₃)₂CH–Br'], ['tertiary', '(CH₃)₃C–Br']]

function decide(s: Sub, protic: boolean): { m: 'sn1' | 'sn2'; why: string } {
  if (s === 'methyl' || s === 'primary')
    return { m: 'sn2', why: 'Carbon is uncrowded, so backside attack is easy. A methyl/primary carbocation would be far too unstable, so SN1 is shut off.' }
  if (s === 'tertiary')
    return { m: 'sn1', why: 'Three alkyl groups block backside attack, but they stabilise the carbocation (hyperconjugation + inductive effect) → SN1.' }
  return protic
    ? { m: 'sn1', why: 'Secondary carbon is borderline. A polar PROTIC solvent (water, ROH) stabilises the carbocation and Br⁻ by H-bonding → SN1 competes.' }
    : { m: 'sn2', why: 'Secondary carbon is borderline. A polar APROTIC solvent (DMSO, acetone) leaves the nucleophile "naked" and strong → SN2 wins.' }
}

const QUIZ = {
  sn2: { q: 'From which side does the nucleophile attack?', opts: ['Same side as Br (frontside)', 'Opposite side to Br (backside)', 'Either side, equally'], ok: 1, ex: 'Backside: the Nu meets the C–Br σ* lobe and avoids repulsion from Br. That flips the carbon like an umbrella (Walden inversion).' },
  sn1: { q: 'What happens in the slow, rate-determining step?', opts: ['Nu attacks the carbon', 'C–Br breaks to form a carbocation', 'Both happen together'], ok: 1, ex: 'The leaving group departs first. Rate = k[RX], independent of [Nu]. The planar cation is then attacked from either face → racemisation.' },
}

function energy(m: 'sn1' | 'sn2', x: number) {
  if (m === 'sn2') return 0.25 * (1 - sm(x)) + 0.7 * g(x, 0.5, 0.17)
  return 0.2 + 0.35 * sg(x, 0.27) - 0.55 * sg(x, 0.73) + 0.35 * g(x, 0.25, 0.06) + 0.2 * g(x, 0.75, 0.06)
}

function Arrow({ x1, y1, x2, y2, bend, op, clk }: { x1: number; y1: number; x2: number; y2: number; bend: number; op: number; clk: number }) {
  const cx = (x1 + x2) / 2, cy = Math.min(y1, y2) + bend
  return (
    <g opacity={op}>
      <path d={`M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`} fill="none" stroke="#ff2bd6" strokeWidth="9" opacity=".18" />
      <path d={`M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`} fill="none" stroke="#ff6bdf" strokeWidth="3.5" markerEnd="url(#ah)" />
      {[0, 1, 2].map((i) => { const u = (clk * 0.9 + i / 3) % 1, a = (1 - u) ** 2, b = 2 * (1 - u) * u, c = u * u; return <circle key={i} cx={a * x1 + b * cx + c * x2} cy={a * y1 + b * cy + c * y2} r="3.5" fill="#fff" /> })}
    </g>
  )
}

const T = (p: { x: number; y: number; c?: string; s?: number; o?: number; children: React.ReactNode }) => (
  <text x={p.x} y={p.y} fill={p.c ?? '#fff'} fontSize={p.s ?? 26} fontFamily="Gabarito" fontWeight="600" textAnchor="middle" opacity={p.o ?? 1}>{p.children}</text>
)

function SN2({ t, clk }: { t: number; clk: number }) {
  const cx = 300, cy = 150
  const nuP = sm((t - 0.1) / 0.7), brP = sm((t - 0.35) / 0.65)
  const hx = (-1 + 2 * sm((t - 0.3) / 0.4)) * 24
  const nuX = lerp(90, 222, nuP), brX = lerp(420, 520, brP)
  const arrOp = sm(t / 0.1) * (1 - sm((t - 0.75) / 0.15))
  const ts = Math.abs(t - 0.5) < 0.12
  return (
    <>
      {[[hx, -58], [hx - 32, 40], [hx + 32, 40]].map(([x, y], i) => (
        <g key={i}><line x1={cx} y1={cy} x2={cx + x} y2={cy + y} stroke="#fff" strokeWidth="4" /><circle cx={cx + x} cy={cy + y} r="15" fill="url(#gH)" /><T x={cx + x} y={cy + y + 8} c="#000" s={20}>H</T></g>
      ))}
      <ellipse cx={(nuX + cx) / 2} cy={cy} rx={Math.max(4, Math.abs(cx - nuX) / 2)} ry="16" fill="url(#hNu)" opacity={nuP * 0.7} />
      <ellipse cx={(cx + brX) / 2} cy={cy} rx={Math.max(4, Math.abs(brX - cx) / 2)} ry="16" fill="url(#hBr)" opacity={(1 - brP) * 0.6} />
      <line x1={cx} y1={cy} x2={nuX + 26} y2={cy} stroke="#00e5ff" strokeWidth="4" strokeDasharray={t < 0.88 ? '8 7' : undefined} opacity={sm(t / 0.2)} />
      <line x1={cx} y1={cy} x2={brX - 22} y2={cy} stroke="#ff2e4d" strokeWidth="4" strokeDasharray={t > 0.3 ? '8 7' : undefined} opacity={1 - sm((t - 0.55) / 0.35)} />
      <circle cx={cx} cy={cy} r="34" fill="url(#hC)" /><circle cx={cx} cy={cy} r="26" fill="url(#gC)" /><T x={cx} y={cy + 9} s={28}>C</T>
      <circle cx={nuX} cy={cy} r="40" fill="url(#hNu)" opacity=".8" />
      <T x={nuX} y={cy + 9} c="#00e5ff" s={32}>{t < 0.7 ? 'HO⁻' : 'HO'}</T>
      <circle cx={brX} cy={cy} r="40" fill="url(#hBr)" opacity=".8" />
      <T x={brX} y={cy + 9} c="#ff2e4d" s={32}>{t < 0.6 ? 'Br' : 'Br⁻'}</T>
      <Arrow clk={clk} x1={nuX + 8} y1={cy - 24} x2={cx - 14} y2={cy - 16} bend={-55} op={arrOp} />
      <Arrow clk={clk} x1={(cx + brX) / 2} y1={cy - 6} x2={brX - 6} y2={cy - 26} bend={-50} op={arrOp} />
      {ts && <T x={cx} y={290} c="#c6ff00" s={20}>[HO···C···Br]⁻‡ · five groups on C, partial bonds</T>}
      {t > 0.85 && <T x={cx} y={290} c="#c6ff00" s={22}>Walden inversion: the umbrella has flipped</T>}
    </>
  )
}

function SN1({ t, clk }: { t: number; clk: number }) {
  const cx = 300, cy = 150
  const leave = sm(t / 0.4), flat = sm((t - 0.15) / 0.3) * (1 - sm((t - 0.7) / 0.25)), nuP = sm((t - 0.5) / 0.45)
  const brX = lerp(cx + 90, cx + 250, leave), brY = lerp(cy - 80, cy - 125, leave)
  const lobe = sm((t - 0.35) / 0.1) * (1 - sm((t - 0.62) / 0.1))
  const nuOp = sm((t - 0.45) / 0.1)
  return (
    <>
      {[[-85, 45], [85, 45], [-5, 78]].map(([x, y], i) => (
        <g key={i}><line x1={cx} y1={cy} x2={cx + x} y2={cy + y * (1 - flat * 0.9)} stroke="#fff" strokeWidth="4" /><circle cx={cx + x} cy={cy + y * (1 - flat * 0.9)} r="22" fill="url(#gH)" /><T x={cx + x} y={cy + y * (1 - flat * 0.9) + 7} c="#000" s={17}>CH₃</T></g>
      ))}
      <line x1={cx} y1={cy} x2={brX - 14} y2={brY + 8} stroke="#ff2e4d" strokeWidth="4" opacity={1 - sm((t - 0.2) / 0.3)} />
      <ellipse cx={cx} cy={cy - 58} rx="22" ry="34" fill="#00e5ff22" stroke="#00e5ff" strokeDasharray="5 5" opacity={lobe} />
      <ellipse cx={cx} cy={cy + 58} rx="22" ry="34" fill="#00e5ff22" stroke="#00e5ff" strokeDasharray="5 5" opacity={lobe} />
      {lobe > 0.5 && <T x={cx + 110} y={cy - 50} c="#00e5ff" s={18}>empty p orbital · C⁺ is planar</T>}
      <circle cx={cx} cy={cy} r="34" fill="url(#hC)" /><circle cx={cx} cy={cy} r="26" fill="url(#gC)" /><T x={cx} y={cy + 9} s={28}>C</T>
      <circle cx={brX} cy={brY} r="40" fill="url(#hBr)" opacity=".8" />
      <T x={brX} y={brY + 10} c="#ff2e4d" s={32}>{t < 0.4 ? 'Br' : 'Br⁻'}</T>
      <T x={cx} y={lerp(cy - 175, cy - 78, nuP)} c="#00e5ff" s={30} o={nuOp * (t > 0.92 ? 1 : 1)}>{t < 0.85 ? 'HO⁻' : 'HO'}</T>
      <T x={cx} y={lerp(cy + 200, cy + 110, nuP)} c="#00e5ff" s={26} o={nuOp * 0.35 * (1 - sm((t - 0.85) / 0.1))}>HO⁻ (or from below)</T>
      <Arrow clk={clk} x1={(cx + brX) / 2} y1={(cy + brY) / 2 - 4} x2={brX - 6} y2={brY - 20} bend={-30} op={sm(t / 0.08) * (1 - sm((t - 0.4) / 0.08))} />
      <Arrow clk={clk} x1={cx + 22} y1={cy - 150} x2={cx + 18} y2={cy - 40} bend={0} op={nuOp * (1 - sm((t - 0.9) / 0.08))} />
      {t > 0.9 && <T x={cx} y={290} c="#c6ff00" s={22}>Attack from either face gives a racemic 50:50 mixture</T>}
    </>
  )
}

export default function Arrows() {
  const [sub, setSub] = useState<Sub>('methyl')
  const [protic, setProtic] = useState(true)
  const [t, setT] = useState(0)
  const [play, setPlay] = useState(false)
  const [pick, setPick] = useState<number | null>(null)
  const [clk, setClk] = useState(0)
  useEffect(() => { let raf = 0; const f = (n: number) => { setClk(n / 1000); raf = requestAnimationFrame(f) }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf) }, [])
  const scrub = (e: React.PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(); setPlay(false); setT(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))) }
  const { m, why } = decide(sub, protic)
  const q = QUIZ[m]
  const stage = m === 'sn2' ? (t < 0.35 ? 0 : t < 0.65 ? 1 : 2) : (t < 0.4 ? 0 : t < 0.7 ? 1 : 2)

  useEffect(() => { setT(0); setPlay(false); setPick(null) }, [m])
  useEffect(() => {
    if (!play) return
    let raf = 0, last = performance.now(), prev = -1
    const loop = (now: number) => {
      const next = Math.min(1, t0 + (now - last) / 6000)
      t0 = next; setT(next)
      const k = Math.floor(next * 24)
      if (k !== prev) { prev = k; note(180 + energy(m, next) * 500) }
      if (next >= 1) return setPlay(false)
      raf = requestAnimationFrame(loop)
    }
    let t0 = t >= 1 ? 0 : t
    last = performance.now()
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play])

  const pts = Array.from({ length: 80 }, (_, i) => `${i * 5},${100 - energy(m, i / 79) * 90}`).join(' ')
  const eq = m === 'sn2'
    ? ['CH₃Br + OH⁻', '[HO···CH₃···Br]⁻‡', 'CH₃OH + Br⁻']
    : ['(CH₃)₃C–Br', '(CH₃)₃C⁺ + Br⁻', '(CH₃)₃C–OH + Br⁻']

  return (
    <section id="arrows" className="studio">
      <small className="tag"><i className="bond" />Module 03 · Curly Arrow Studio</small>
      <h2 className="mega sm rv">Pick the pathway,<br /><em>then watch it</em></h2>
      <p className="lead">Knowing the product isn't enough. Choose the substrate and solvent, see which mechanism wins and why, then replay the electron flow.</p>

      <div className="ctl">
        <div>{SUBS.map(([k, l]) => <button key={k} className={`chip ${sub === k ? 'on' : ''}`} onClick={() => setSub(k)}>{l}</button>)}</div>
        <div className={sub === 'secondary' ? '' : 'dim'}>
          <button className={`chip ${protic ? 'on' : ''}`} onClick={() => setProtic(true)}>Polar protic</button>
          <button className={`chip ${!protic ? 'on' : ''}`} onClick={() => setProtic(false)}>Polar aprotic</button>
        </div>
      </div>
      <p className="verdict"><b>{m.toUpperCase()}</b> {why}</p>

      <div className="stage-grid">
        <div className="panel">
          <svg viewBox="0 0 600 310" width="100%" style={{ touchAction: 'none', cursor: 'ew-resize' }} onPointerDown={scrub} onPointerMove={(e) => e.buttons && scrub(e)}>
            <defs><marker id="ah" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8z" fill="#ff2bd6" /></marker>
              <radialGradient id="gC" cx="35%" cy="30%"><stop offset="0" stopColor="#8a8f99" /><stop offset="1" stopColor="#2a2d33" /></radialGradient>
              <radialGradient id="gH" cx="35%" cy="30%"><stop offset="0" stopColor="#f2ffb0" /><stop offset="1" stopColor="#7fb300" /></radialGradient>
              <radialGradient id="hC"><stop offset="0" stopColor="#9fb4d8" stopOpacity=".35" /><stop offset="1" stopColor="#9fb4d8" stopOpacity="0" /></radialGradient>
              <radialGradient id="hNu"><stop offset="0" stopColor="#00e5ff" stopOpacity=".4" /><stop offset="1" stopColor="#00e5ff" stopOpacity="0" /></radialGradient>
              <radialGradient id="hBr"><stop offset="0" stopColor="#ff4d5e" stopOpacity=".4" /><stop offset="1" stopColor="#ff4d5e" stopOpacity="0" /></radialGradient>
              <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#fff" opacity=".12" /></pattern>
            </defs>
            <rect width="600" height="310" fill="url(#dots)" />
            {m === 'sn2' ? <SN2 t={t} clk={clk} /> : <SN1 t={t} clk={clk} />}
          </svg>
          <div className="player">
            <button className="btn" onClick={() => setPlay(!play)}>{play ? 'Pause' : t >= 1 ? 'Replay' : 'Play'}</button>
            <input type="range" min="0" max="1" step="0.005" value={t} onChange={(e) => { setPlay(false); setT(+e.target.value) }} />
          </div>
        </div>
        <div className="side">
          <div className="panel">
            <h4>Predict</h4>
            <p>{q.q}</p>
            {q.opts.map((o, i) => (
              <button key={o} className={`opt ${pick !== null ? (i === q.ok ? 'good' : i === pick ? 'bad' : '') : ''}`} onClick={() => pick === null && setPick(i)}>{o}</button>
            ))}
            {pick !== null && <p className="ex">{pick === q.ok ? '✓ ' : '✗ '}{q.ex}</p>}
          </div>
          <div className="panel">
            <h4>Symbolic, in sync</h4>
            <p className="eq">{eq.map((e, i) => <span key={e} className={i === stage ? 'act' : ''}>{e}{i < 2 ? ' → ' : ''}</span>)}</p>
            <p>{m === 'sn2' ? 'Rate = k[RX][Nu⁻] · 1 step · 2nd order' : 'Rate = k[RX] · 2 steps · 1st order'}</p>
            <svg viewBox="0 0 400 110" width="100%">
              <polyline points={pts} fill="none" stroke="#c6ff00" strokeWidth="3" />
              <circle cx={t * 395} cy={100 - energy(m, t) * 90} r="7" fill="#ff2bd6" />
              <text x="4" y="12" fill="#fff8" fontSize="10">Energy vs reaction coordinate</text>
            </svg>
          </div>
        </div>
      </div>
    </section>
  )
}
