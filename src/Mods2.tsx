import { useEffect, useMemo, useRef, useState } from 'react'
import { note } from './sound'
import { Fml } from './Lab'
import { parseFormula } from './chem/formula'

// ---------- shared pieces ----------
type Q = { q: string; o: string[]; ok: number; ex: string }
function Quiz({ q }: { q: Q }) {
  const [p, setP] = useState<number | null>(null)
  return (
    <div className="panel"><h4>Predict</h4><p>{q.q}</p>
      {q.o.map((o, i) => <button key={o} className={`opt ${p !== null ? (i === q.ok ? 'good' : i === p ? 'bad' : '') : ''}`} onClick={() => { if (p === null) { setP(i); note(i === q.ok ? 660 : 200) } }}>{o}</button>)}
      {p !== null && <p className="ex">{p === q.ok ? '✓ ' : '✗ '}{q.ex}</p>}
    </div>
  )
}
function Shell({ tag, title, em, lead, children }: { tag: string; title: string; em: string; lead: string; children: React.ReactNode }) {
  return (
    <section className="studio m2">
      <small className="tag"><i className="bond" />{tag}</small>
      <h2 className="mega sm rv">{title} <em>{em}</em></h2>
      <p className="lead">{lead}</p>
      {children}
    </section>
  )
}
function Range({ label, v, set, min, max, step = 1, fmt }: { label: string; v: number; set: (n: number) => void; min: number; max: number; step?: number; fmt?: (n: number) => string }) {
  return <label className="slider wide"><span>{label}: <b>{fmt ? fmt(v) : v}</b></span><input type="range" min={min} max={max} step={step} value={v} onChange={(e) => set(+e.target.value)} /></label>
}
function useRaf(fn: (t: number, dt: number) => void) {
  const r = useRef(fn); r.current = fn
  useEffect(() => { let id = 0, last = performance.now(); const loop = (n: number) => { r.current(n / 1000, Math.min(0.05, (n - last) / 1000)); last = n; id = requestAnimationFrame(loop) }; id = requestAnimationFrame(loop); return () => cancelAnimationFrame(id) }, [])
}
function useClock() { const [t, setT] = useState(0); useRaf((now) => setT(now)); return t }
const sci = (x: number) => { const e = Math.floor(Math.log10(Math.abs(x) || 1)); return `${(x / 10 ** e).toFixed(2)} × 10${[...String(e)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(c)] ?? '⁻').join('')}` }
const Chips = <T extends string | number>({ items, v, set }: { items: [T, string][]; v: T; set: (x: T) => void }) => (
  <div className="ctl"><div>{items.map(([k, t]) => <button key={String(k)} className={`chip ${v === k ? 'on' : ''}`} onClick={() => { set(k); note(420) }}>{t}</button>)}</div></div>
)

// ---------- Class 11 · Ch 1 · Mole concept ----------
const SUBS: [string, string, number][] = [['H2O', 'Water', 18.015], ['CO2', 'Carbon dioxide', 44.01], ['NaCl', 'Sodium chloride', 58.44], ['C6H12O6', 'Glucose', 180.16], ['Fe', 'Iron', 55.845]]
export function Mole() {
  const [si, setSi] = useState(0), [g, setG] = useState(36), [h2, setH2] = useState(4), [o2, setO2] = useState(1)
  const [f, name, M] = SUBS[si], n = g / M, N = n * 6.022e23
  const ext = Math.min(h2 / 2, o2), water = ext * 2, lh = h2 - 2 * ext, lo = o2 - ext
  const lim = Math.abs(h2 / 2 - o2) < 1e-9 ? 'Neither: exact 2 : 1 ratio' : h2 / 2 < o2 ? 'H₂ runs out first' : 'O₂ runs out first'
  const icons = (k: number, cls: string) => Array.from({ length: Math.round(k) }, (_, i) => <span key={cls + i} className={`mi ${cls}`} style={{ animationDelay: `${i * 40}ms` }} />)
  return (
    <Shell tag="Class 11 · Ch 1 · Some Basic Concepts" title="The mole," em="made countable" lead="A mole is just a count: 6.022 × 10²³ particles. Weigh something, and you have counted it.">
      <Chips items={SUBS.map((s, i) => [i, s[1]] as [number, string])} v={si} set={setSi} />
      <div className="stage-grid">
        <div className="panel">
          <Range label="Mass" v={g} set={setG} min={1} max={400} fmt={(x) => `${x} g`} />
          <div className="jar"><i style={{ height: `${Math.min(100, (n / 10) * 100)}%` }} /><span><Fml f={f} /></span></div>
          <div className="kv"><span>Molar mass</span><b>{M} g/mol</b><span>Moles</span><b>{n.toFixed(3)} mol</b><span>Particles</span><b>{sci(N)}</b></div>
          <p className="dim">The jar fills to 10 mol. Moles = mass ÷ molar mass; particles = moles × 6.022 × 10²³.</p>
        </div>
        <div className="side">
          <div className="panel"><h4>Limiting reagent · 2H₂ + O₂ → 2H₂O</h4>
            <Range label="H₂" v={h2} set={setH2} min={0} max={8} fmt={(x) => `${x} mol`} />
            <Range label="O₂" v={o2} set={setO2} min={0} max={6} fmt={(x) => `${x} mol`} />
            <div className="react-row"><div>{icons(water, 'w')}</div><small>H₂O made: {water} mol</small></div>
            <div className="react-row"><div>{icons(lh, 'h')}{icons(lo, 'o')}</div><small>Left over: {lh} mol H₂, {lo} mol O₂</small></div>
            <p className="ex">{lim}</p>
          </div>
          <Quiz q={{ q: `How many molecules are in 9 g of water?`, o: ['3.011 × 10²³', '6.022 × 10²³', '1.204 × 10²⁴'], ok: 0, ex: '9 g ÷ 18 g/mol = 0.5 mol, and 0.5 × 6.022 × 10²³ = 3.011 × 10²³.' }} />
        </div>
      </div>
      <p className="dim note2">{name}: values use standard molar masses.</p>
    </Shell>
  )
}

// ---------- Class 11 · Ch 3 · Periodicity ----------
const PT: [string, number, number, number, number, number, number][] = [ // symbol, Z, group, period, IE1 kJ/mol, EN, covalent radius pm
  ['H', 1, 1, 1, 1312, 2.2, 31], ['He', 2, 18, 1, 2372, 0, 28], ['Li', 3, 1, 2, 520, 0.98, 128], ['Be', 4, 2, 2, 899, 1.57, 96], ['B', 5, 13, 2, 801, 2.04, 84], ['C', 6, 14, 2, 1086, 2.55, 76], ['N', 7, 15, 2, 1402, 3.04, 71], ['O', 8, 16, 2, 1314, 3.44, 66], ['F', 9, 17, 2, 1681, 3.98, 57], ['Ne', 10, 18, 2, 2081, 0, 58],
  ['Na', 11, 1, 3, 496, 0.93, 166], ['Mg', 12, 2, 3, 738, 1.31, 141], ['Al', 13, 13, 3, 578, 1.61, 121], ['Si', 14, 14, 3, 787, 1.9, 111], ['P', 15, 15, 3, 1012, 2.19, 107], ['S', 16, 16, 3, 1000, 2.58, 105], ['Cl', 17, 17, 3, 1251, 3.16, 102], ['Ar', 18, 18, 3, 1521, 0, 106],
  ['K', 19, 1, 4, 419, 0.82, 203], ['Ca', 20, 2, 4, 590, 1.0, 176], ['Sc', 21, 3, 4, 633, 1.36, 170], ['Ti', 22, 4, 4, 659, 1.54, 160], ['V', 23, 5, 4, 651, 1.63, 153], ['Cr', 24, 6, 4, 653, 1.66, 139], ['Mn', 25, 7, 4, 717, 1.55, 139], ['Fe', 26, 8, 4, 762, 1.83, 132], ['Co', 27, 9, 4, 760, 1.88, 126], ['Ni', 28, 10, 4, 737, 1.91, 124], ['Cu', 29, 11, 4, 745, 1.9, 132], ['Zn', 30, 12, 4, 906, 1.65, 122], ['Ga', 31, 13, 4, 579, 1.81, 122], ['Ge', 32, 14, 4, 762, 2.01, 120], ['As', 33, 15, 4, 947, 2.18, 119], ['Se', 34, 16, 4, 941, 2.55, 120], ['Br', 35, 17, 4, 1140, 2.96, 120], ['Kr', 36, 18, 4, 1351, 3.0, 116],
]
export function Periodic() {
  const [tr, setTr] = useState<4 | 5 | 6>(6), [sel, setSel] = useState(10)
  const vals = PT.map((p) => p[tr]).filter((x) => x > 0), lo = Math.min(...vals), hi = Math.max(...vals)
  const label = { 4: 'Ionisation enthalpy', 5: 'Electronegativity', 6: 'Atomic radius' }[tr], unit = { 4: ' kJ/mol', 5: '', 6: ' pm' }[tr]
  const e = PT[sel]
  return (
    <Shell tag="Class 11 · Ch 3 · Periodicity" title="Trends you" em="can see" lead="Pick a property. Taller and brighter means larger. Watch it climb across a period and fall down a group.">
      <Chips items={[[6, 'Atomic radius'], [4, 'Ionisation enthalpy'], [5, 'Electronegativity']]} v={tr} set={setTr} />
      <div className="stage-grid">
        <div className="panel ptable">{PT.map((p, i) => { const v = p[tr], t = v > 0 ? (v - lo) / (hi - lo) : 0; return (
          <button key={p[0]} className={`pt ${i === sel ? 'on' : ''}`} style={{ gridColumn: p[2], gridRow: p[3], ['--t' as string]: t, ['--d' as string]: `${i * 18}ms` }} onClick={() => { setSel(i); note(300 + t * 600) }}>
            <i /><b>{p[0]}</b><small>{p[1]}</small>
          </button>
        ) })}</div>
        <div className="side">
          <div className="panel"><h4>{e[0]} · Z = {e[1]}</h4>
            <div className="kv"><span>Group, period</span><b>{e[2]}, {e[3]}</b><span>Atomic radius</span><b>{e[6]} pm</b><span>1st ionisation enthalpy</span><b>{e[4]} kJ/mol</b><span>Electronegativity</span><b>{e[5] || '—'}</b><span>{label}</span><b>{e[tr] || '—'}{e[tr] ? unit : ''}</b></div>
            <p className="dim">Across a period nuclear charge rises with the same shell, so radius shrinks and ionisation enthalpy climbs. Down a group a new shell is added, so the reverse happens.</p>
          </div>
          <Quiz q={{ q: 'Why is the first ionisation enthalpy of N higher than that of O?', o: ['N is larger', 'N has a half-filled, extra-stable 2p³', 'O has more protons'], ok: 1, ex: 'N has 2p³, half-filled and stable. In O (2p⁴) one paired electron is easier to remove because of repulsion.' }} />
        </div>
      </div>
    </Shell>
  )
}

// ---------- Class 11 · Ch 6 · Equilibrium ----------
type Pt = { x: number; y: number; vx: number; vy: number; d: boolean }
export function Equil() {
  const [T, setT] = useState(320), [P, setP] = useState(1)
  const Kp = 0.15 * Math.exp(-(57200 / 8.314) * (1 / T - 1 / 298)), a = Math.sqrt(Kp / (Kp + 4 * P))
  const U = 24, targetM = Math.round(2 * U * a / 2) * 2
  const cv = useRef<HTMLCanvasElement>(null), ps = useRef<Pt[]>(Array.from({ length: U }, () => ({ x: Math.random() * 300, y: Math.random() * 260, vx: Math.random() - 0.5, vy: Math.random() - 0.5, d: true })))
  const prev = useRef({ T, P })
  const shift = T > prev.current.T + 0.5 || P < prev.current.P - 0.01 ? 'right: more brown NO₂' : T < prev.current.T - 0.5 || P > prev.current.P + 0.01 ? 'left: more colourless N₂O₄' : ''
  useEffect(() => { const id = setTimeout(() => { prev.current = { T, P } }, 900); return () => clearTimeout(id) }, [T, P])
  useRaf((_, dt) => {
    const c = cv.current; if (!c) return
    const ctx = c.getContext('2d')!, W = c.width, H = c.height, box = W * (0.35 + 0.65 / Math.sqrt(P)), sp = 25 + ((T - 260) / 140) ** 1.2 * 210
    const list = ps.current, mono = list.filter((p) => !p.d).length
    if (mono < targetM && Math.random() < 0.3) { const d = list.find((p) => p.d); if (d) { d.d = false; list.push({ ...d, vx: -d.vx, vy: -d.vy }) } }
    else if (mono > targetM && Math.random() < 0.3) { const ms = list.filter((p) => !p.d); if (ms.length >= 2) { ms[0].d = true; list.splice(list.indexOf(ms[1]), 1) } }
    const brown = list.filter((p) => !p.d).length / Math.max(1, list.length)
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = `rgba(200,100,42,${0.08 + brown * 0.35})`; ctx.fillRect(0, 0, box, H)
    ctx.fillStyle = '#c9ff2e'; ctx.fillRect(box, 0, 4, H)
    for (const p of list) {
      p.x += p.vx * sp * dt; p.y += p.vy * sp * dt
      if (p.x < 8) { p.x = 8; p.vx = Math.abs(p.vx) } if (p.x > box - 8) { p.x = box - 8; p.vx = -Math.abs(p.vx) }
      if (p.y < 8) { p.y = 8; p.vy = Math.abs(p.vy) } if (p.y > H - 8) { p.y = H - 8; p.vy = -Math.abs(p.vy) }
      ctx.fillStyle = p.d ? '#e9e4d4' : '#d66a2c'
      ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, 6.28); ctx.fill()
      if (p.d) { ctx.beginPath(); ctx.arc(p.x + 9, p.y, 6, 0, 6.28); ctx.fill() }
    }
  })
  return (
    <Shell tag="Class 11 · Ch 6 · Equilibrium" title="Push it," em="watch it push back" lead="N₂O₄ (colourless) ⇌ 2NO₂ (brown), ΔH = +57 kJ/mol. Heat it or squeeze it and the mixture shifts to undo the change.">
      <div className="stage-grid">
        <div className="panel">
          <canvas ref={cv} width={640} height={300} className="simbox" />
          <Range label="Temperature" v={T} set={setT} min={260} max={400} fmt={(x) => `${x} K`} />
          <Range label="Pressure" v={P} set={setP} min={0.2} max={5} step={0.1} fmt={(x) => `${x.toFixed(1)} bar`} />
          {shift && <p className="ex">Le Chatelier: equilibrium shifts {shift}</p>}
        </div>
        <div className="side">
          <div className="panel"><h4>Live numbers</h4>
            <div className="kv"><span>Kp at {T} K</span><b>{Kp.toFixed(3)}</b><span>Fraction dissociated α</span><b>{(a * 100).toFixed(1)}%</b><span>Mole fraction NO₂</span><b>{(2 * a / (1 + a)).toFixed(2)}</b></div>
            <p className="dim">Only temperature changes K. Pressure changes the position, not K.</p>
          </div>
          <Quiz q={{ q: 'You compress the flask at constant temperature. What happens to the colour?', o: ['Browner', 'Paler', 'No change'], ok: 1, ex: 'Higher pressure favours fewer gas moles: 2NO₂ → N₂O₄, so the mixture turns paler (after a brief darkening from compression).' }} />
        </div>
      </div>
    </Shell>
  )
}

// ---------- Class 11 · Ch 7 · Redox ----------
function oxState(raw: string, charge: number, target: string) {
  const { counts } = parseFormula(raw)
  if (!counts[target]) throw new Error(`${target} is not in ${raw}`)
  const els = Object.keys(counts), others = els.filter((e) => e !== target)
  const peroxide = /^(H2O2|Na2O2|BaO2|K2O2)$/.test(raw.replace(/\s/g, ''))
  const hydride = els.length === 2 && els.includes('H') && els.some((e) => ['Li', 'Na', 'K', 'Ca', 'Mg'].includes(e))
  let known = 0
  for (const e of others) {
    let v: number | undefined
    if (e === 'F') v = -1
    else if (e === 'O') v = peroxide ? -1 : -2
    else if (e === 'H') v = hydride ? -1 : 1
    else if (['Li', 'Na', 'K'].includes(e)) v = 1
    else if (['Mg', 'Ca', 'Ba'].includes(e)) v = 2
    else if (e === 'Al') v = 3
    else if (['Cl', 'Br', 'I'].includes(e) && !counts.O) v = -1
    if (v === undefined) throw new Error(`Both ${target} and ${e} are unknown here; pick a species where only one element is unknown`)
    known += v * counts[e]
  }
  return (charge - known) / counts[target]
}
const EXS: [string, number, string][] = [['KMnO4', 0, 'Mn'], ['K2Cr2O7', 0, 'Cr'], ['H2SO4', 0, 'S'], ['Na2S2O3', 0, 'S'], ['Fe3O4', 0, 'Fe'], ['NO3', -1, 'N'], ['NH4', 1, 'N'], ['H2O2', 0, 'O']]
export function Redox() {
  const [f, setF] = useState('KMnO4'), [ch, setCh] = useState(0), [tg, setTg] = useState('Mn')
  const t = useClock()
  let out = '', err = ''
  try { const v = oxState(f, ch, tg); out = Number.isInteger(v) ? `${v > 0 ? '+' : ''}${v}` : `${v > 0 ? '+' : ''}${v.toFixed(2)} (an average)` } catch (e) { err = (e as Error).message }
  const k = (t * 0.6) % 1
  return (
    <Shell tag="Class 11 · Ch 7 · Redox Reactions" title="Follow the" em="electrons" lead="Oxidation is loss of electrons, reduction is gain. Zinc hands two electrons to copper ions, over and over.">
      <div className="stage-grid">
        <div className="panel">
          <svg viewBox="0 0 600 220" width="100%">
            <circle cx="130" cy="110" r="52" fill="#9aa3b5" /><text x="130" y="117" textAnchor="middle" fill="#0b1033" fontSize="22">Zn</text>
            <circle cx="470" cy="110" r="46" fill="#4d8bff" /><text x="470" y="117" textAnchor="middle" fill="#fff" fontSize="20">Cu²⁺</text>
            {[0, 1].map((i) => { const u = (k + i * 0.12) % 1, x = 185 + u * 230, y = 110 - Math.sin(u * Math.PI) * 70; return <g key={i}><circle cx={x} cy={y} r="9" fill="#c9ff2e" /><text x={x} y={y + 4} textAnchor="middle" fontSize="11" fill="#0b1033">e⁻</text></g> })}
            <text x="130" y="200" textAnchor="middle" fill="#ffb09c" fontSize="15">oxidised: Zn → Zn²⁺ + 2e⁻</text>
            <text x="470" y="200" textAnchor="middle" fill="#c9ff2e" fontSize="15">reduced: Cu²⁺ + 2e⁻ → Cu</text>
          </svg>
          <h4>Oxidation-number solver</h4>
          <div className="fx-form"><input value={f} onChange={(e) => setF(e.target.value)} aria-label="Species" /><input className="small-in" type="number" value={ch} onChange={(e) => setCh(+e.target.value)} aria-label="Charge" /><input className="small-in" value={tg} onChange={(e) => setTg(e.target.value)} aria-label="Element" /></div>
          <div className="fx-chips">{EXS.map(([a, b, c]) => <button key={a + b} className="chip" onClick={() => { setF(a); setCh(b); setTg(c) }}><Fml f={a} />{b ? (b > 0 ? '⁺' : '⁻') : ''}</button>)}</div>
          {err ? <p className="fx-err">{err}</p> : <p className="big2">{tg} in <Fml f={f} />{ch ? `${Math.abs(ch) > 1 ? Math.abs(ch) : ''}${ch > 0 ? '+' : '−'}` : ''}: {out}</p>}
        </div>
        <div className="side">
          <div className="panel"><h4>Rules the solver uses</h4><ul className="rx"><li>F is always −1</li><li>O is −2, but −1 in peroxides</li><li>H is +1, but −1 in metal hydrides</li><li>Group 1 is +1, group 2 is +2, Al is +3</li><li>All oxidation numbers add up to the charge</li></ul></div>
          <Quiz q={{ q: 'Oxidation state of Cr in K₂Cr₂O₇?', o: ['+3', '+6', '+7'], ok: 1, ex: '2(+1) + 2x + 7(−2) = 0, so 2x = 12 and x = +6.' }} />
        </div>
      </div>
    </Shell>
  )
}

// ---------- Class 11 · Ch 9 · Hydrocarbons ----------
const BUT: [number, number][] = [[0, 19], [60, 3.8], [120, 16], [180, 0], [240, 16], [300, 3.8], [360, 19]]
const eBut = (d: number) => { d = ((d % 360) + 360) % 360; const i = Math.min(5, Math.floor(d / 60)), [a, ea] = BUT[i], [, eb] = BUT[i + 1], u = (d - a) / 60, w = (1 - Math.cos(u * Math.PI)) / 2; return ea + (eb - ea) * w }
const eEth = (d: number) => 6.25 * (1 + Math.cos((3 * d * Math.PI) / 180))
export function Hydro() {
  const [mol, setMol] = useState<'eth' | 'but'>('eth'), [d, setD] = useState(60), [spin, setSpin] = useState(false)
  useRaf((_, dt) => { if (spin) setD((x) => (x + dt * 60) % 360) })
  const E = mol === 'eth' ? eEth : eBut, e = E(d), max = mol === 'eth' ? 12.5 : 19
  const name = mol === 'eth' ? (e < 0.5 ? 'Staggered' : e > 12 ? 'Eclipsed' : 'Skew') : (e < 0.5 ? 'Anti' : Math.abs(e - 3.8) < 0.6 ? 'Gauche' : e > 18 ? 'Fully eclipsed' : e > 15 ? 'Eclipsed' : 'Skew')
  const pts = Array.from({ length: 73 }, (_, i) => `${(i / 72) * 400},${150 - (E(i * 5) / max) * 120}`).join(' ')
  const lab = (i: number) => (mol === 'but' && i === 0 ? 'CH₃' : 'H')
  return (
    <Shell tag="Class 11 · Ch 9 · Hydrocarbons" title="Spin the" em="C–C bond" lead="Look straight down the carbon–carbon bond (a Newman projection). Rotate the back carbon and feel the torsional strain.">
      <Chips items={[['eth', 'Ethane'], ['but', 'Butane (C2–C3)']]} v={mol} set={setMol} />
      <div className="stage-grid">
        <div className="panel">
          <svg viewBox="0 0 300 300" width="100%" style={{ maxHeight: 340 }}>
            {[0, 120, 240].map((a, i) => { const r = ((a + d - 90) * Math.PI) / 180; return <g key={'b' + a}><line x1={150 + Math.cos(r) * 62} y1={150 + Math.sin(r) * 62} x2={150 + Math.cos(r) * 118} y2={150 + Math.sin(r) * 118} stroke="#ffb09c" strokeWidth="5" /><text x={150 + Math.cos(r) * 136} y={155 + Math.sin(r) * 136} textAnchor="middle" fill="#ffb09c" fontSize="15">{lab(i)}</text></g> })}
            <circle cx="150" cy="150" r="62" fill="#1c2252" stroke="#e8ecf4" strokeWidth="3" />
            {[0, 120, 240].map((a, i) => { const r = ((a - 90) * Math.PI) / 180; return <g key={'f' + a}><line x1="150" y1="150" x2={150 + Math.cos(r) * 110} y2={150 + Math.sin(r) * 110} stroke="#e8ecf4" strokeWidth="5" /><text x={150 + Math.cos(r) * 128} y={155 + Math.sin(r) * 128} textAnchor="middle" fill="#fff" fontSize="15">{lab(i)}</text></g> })}
          </svg>
          <Range label="Dihedral angle" v={Math.round(d)} set={(x) => { setSpin(false); setD(x) }} min={0} max={360} fmt={(x) => `${x}°`} />
          <button className="chip" onClick={() => setSpin(!spin)}>{spin ? 'Stop spinning' : 'Spin it'}</button>
        </div>
        <div className="side">
          <div className="panel"><h4>{name} · {e.toFixed(1)} kJ/mol</h4>
            <svg viewBox="0 0 400 160" width="100%"><polyline points={pts} fill="none" stroke="#c9ff2e" strokeWidth="3" /><circle cx={(d / 360) * 400} cy={150 - (e / max) * 120} r="8" fill="#ff9a3c" /><text x="4" y="14" fill="#fff8" fontSize="11">energy vs dihedral angle</text></svg>
            <p className="dim">{mol === 'eth' ? 'The ethane barrier is about 12.5 kJ/mol, small enough that rotation is free at room temperature.' : 'Anti is lowest; gauche has CH₃ groups 60° apart (about 3.8 kJ/mol); fully eclipsed is highest.'}</p>
          </div>
          <Quiz q={{ q: 'Which conformation of ethane is the most stable?', o: ['Eclipsed', 'Staggered', 'Both equal'], ok: 1, ex: 'Staggered keeps the C–H bonds farthest apart, so torsional strain is lowest.' }} />
        </div>
      </div>
    </Shell>
  )
}

// ---------- Class 12 · Ch 1 · Solutions ----------
export function Solutions() {
  const [x, setX] = useState(0.5), [dev, setDev] = useState<0 | 1 | -1>(0), [sol, setSol] = useState<1 | 2 | 3>(2), [m, setM] = useState(0.5)
  const PA = 75, PB = 22, w = dev * 0.9
  const pa = (xa: number) => xa * PA * Math.exp(w * (1 - xa) ** 2), pb = (xa: number) => (1 - xa) * PB * Math.exp(w * xa ** 2)
  const line = (fn: (z: number) => number) => Array.from({ length: 51 }, (_, i) => `${(i / 50) * 380 + 10},${170 - (fn(i / 50) / 110) * 160}`).join(' ')
  const P = pa(x) + pb(x), dTb = sol * 0.52 * m
  return (
    <Shell tag="Class 12 · Ch 1 · Solutions" title="Mix two liquids," em="read the vapour" lead="Raoult's law: each liquid's vapour pressure scales with its mole fraction. Real mixtures bend above or below the straight lines.">
      <Chips items={[[0, 'Ideal'], [1, 'Positive deviation'], [-1, 'Negative deviation']]} v={dev} set={setDev} />
      <div className="stage-grid">
        <div className="panel">
          <svg viewBox="0 0 400 190" width="100%">
            <polyline points={line(pa)} fill="none" stroke="#4d8bff" strokeWidth="2.5" /><polyline points={line(pb)} fill="none" stroke="#ff9a3c" strokeWidth="2.5" /><polyline points={line((z) => pa(z) + pb(z))} fill="none" stroke="#c9ff2e" strokeWidth="3.5" />
            <line x1={x * 380 + 10} x2={x * 380 + 10} y1="10" y2="170" stroke="#fff5" strokeDasharray="4 4" /><circle cx={x * 380 + 10} cy={170 - (P / 110) * 160} r="7" fill="#c9ff2e" />
            <text x="12" y="186" fill="#fff8" fontSize="11">x(A) = 0</text><text x="352" y="186" fill="#fff8" fontSize="11">x(A) = 1</text>
          </svg>
          <Range label="Mole fraction of A" v={x} set={setX} min={0} max={1} step={0.01} fmt={(z) => z.toFixed(2)} />
          <div className="kv"><span>p(A) blue</span><b>{pa(x).toFixed(1)} kPa</b><span>p(B) orange</span><b>{pb(x).toFixed(1)} kPa</b><span>Total, lime</span><b>{P.toFixed(1)} kPa</b><span>A in the vapour</span><b>{(pa(x) / P).toFixed(2)}</b></div>
        </div>
        <div className="side">
          <div className="panel"><h4>Boiling-point elevation · ΔTb = i·Kb·m</h4>
            <Chips items={[[1, 'Glucose (i = 1)'], [2, 'NaCl (i = 2)'], [3, 'CaCl₂ (i = 3)']]} v={sol} set={setSol} />
            <Range label="Molality" v={m} set={setM} min={0.1} max={2} step={0.1} fmt={(z) => `${z.toFixed(1)} mol/kg`} />
            <p className="big2">ΔTb = {dTb.toFixed(2)} K → boils at {(373.15 + dTb).toFixed(2)} K</p>
          </div>
          <Quiz q={{ q: 'Acetone and chloroform form H-bonds when mixed. The deviation is…', o: ['Positive', 'Negative', 'None'], ok: 1, ex: 'New A–B attractions are stronger than A–A and B–B, so fewer molecules escape: negative deviation.' }} />
        </div>
      </div>
    </Shell>
  )
}

// ---------- Class 12 · Ch 2 · Electrochemistry ----------
const EL: [string, string, number, number][] = [['Mg', 'Mg²⁺/Mg', -2.37, 2], ['Zn', 'Zn²⁺/Zn', -0.76, 2], ['Fe', 'Fe²⁺/Fe', -0.44, 2], ['Pb', 'Pb²⁺/Pb', -0.13, 2], ['H₂', 'H⁺/H₂', 0, 2], ['Cu', 'Cu²⁺/Cu', 0.34, 2], ['Ag', 'Ag⁺/Ag', 0.8, 1]]
export function Electro() {
  const [a, setA] = useState(1), [b, setB] = useState(5), [lq, setLq] = useState(0)
  const t = useClock()
  const [an, ca] = EL[a][2] <= EL[b][2] ? [EL[a], EL[b]] : [EL[b], EL[a]]
  const n = an[3] === ca[3] ? an[3] : 2, E0 = ca[2] - an[2], E = E0 - (0.0591 / n) * lq, dG = (-n * 96485 * E0) / 1000
  const flow = Math.max(0, E)
  const dots = Array.from({ length: 6 }, (_, i) => { const u = (t * (0.15 + flow * 0.25) + i / 6) % 1; return { x: 120 + u * 360 } })
  return (
    <Shell tag="Class 12 · Ch 2 · Electrochemistry" title="Build a cell," em="light the meter" lead="The electrode with the lower reduction potential becomes the anode and pushes electrons through the wire to the other side.">
      <div className="ctl"><div>{EL.map((e, i) => <button key={'a' + i} className={`chip ${a === i ? 'on' : ''}`} onClick={() => i !== b && setA(i)}>{e[1]}</button>)}</div></div>
      <div className="ctl"><div>{EL.map((e, i) => <button key={'b' + i} className={`chip ${b === i ? 'on' : ''}`} onClick={() => i !== a && setB(i)}>{e[1]}</button>)}</div></div>
      <div className="stage-grid">
        <div className="panel">
          <svg viewBox="0 0 600 260" width="100%">
            <path d="M120 70 V40 H480 V70" fill="none" stroke="#e8ecf4" strokeWidth="3" />
            <rect x="270" y="18" width="60" height="34" rx="8" fill="#0c0e1c" stroke="#c9ff2e" /><text x="300" y="40" textAnchor="middle" fill="#c9ff2e" fontSize="14">{E.toFixed(2)} V</text>
            {dots.map((d, i) => <circle key={i} cx={d.x} cy="40" r="6" fill="#c9ff2e" opacity={flow > 0 ? 1 : 0.2} />)}
            <path d="M200 150 V110 H400 V150" fill="none" stroke="#ffffff55" strokeWidth="14" strokeLinecap="round" /><text x="300" y="104" textAnchor="middle" fill="#fff9" fontSize="11">salt bridge</text>
            {[[120, an, 'Anode (oxidation)'], [480, ca, 'Cathode (reduction)']].map(([x, e, l]) => (
              <g key={String(l)}><rect x={(x as number) - 70} y="120" width="140" height="110" rx="10" fill="#4d8bff33" stroke="#ffffff55" /><rect x={(x as number) - 10} y="70" width="20" height="130" fill="#9aa3b5" /><text x={x as number} y="250" textAnchor="middle" fill="#fff" fontSize="13">{l as string}: {(e as typeof an)[0]}</text></g>
            ))}
          </svg>
          <Range label="log Q (product/reactant ion ratio)" v={lq} set={setLq} min={-4} max={4} step={0.5} />
        </div>
        <div className="side">
          <div className="panel"><h4>Cell numbers</h4>
            <div className="kv"><span>E° cell</span><b>{ca[2].toFixed(2)} − ({an[2].toFixed(2)}) = {E0.toFixed(2)} V</b><span>Electrons n</span><b>{n}</b><span>Nernst E</span><b>{E.toFixed(3)} V</b><span>ΔG°</span><b>{dG.toFixed(1)} kJ/mol</b></div>
            <p className="dim">E = E° − (0.0591 / n) log Q at 298 K. A positive E° means ΔG° is negative and the cell runs on its own.</p>
          </div>
          <Quiz q={{ q: 'In the Daniell cell (Zn | Zn²⁺ || Cu²⁺ | Cu), electrons flow…', o: ['Cu to Zn', 'Zn to Cu', 'Through the salt bridge'], ok: 1, ex: 'Zn has the lower reduction potential, so it is oxidised and its electrons travel through the wire to copper.' }} />
        </div>
      </div>
    </Shell>
  )
}

// ---------- Class 12 · Ch 3 · Kinetics ----------
export function Kinetics() {
  const [ord, setOrd] = useState<0 | 1 | 2>(1), [k, setK] = useState(0.2), [T, setT] = useState(300), [Ea, setEa] = useState(50)
  const t = useClock(), tm = (t * 2) % 20
  const A = (s: number) => (ord === 0 ? Math.max(0, 1 - k * 0.1 * s) : ord === 1 ? Math.exp(-k * s) : 1 / (1 + k * s))
  const half = ord === 0 ? 0.5 / (k * 0.1) : ord === 1 ? 0.693 / k : 1 / k
  const pts = Array.from({ length: 81 }, (_, i) => `${(i / 80) * 380 + 10},${170 - A((i / 80) * 20) * 150}`).join(' ')
  const kT = Math.exp((-Ea * 1000) / (8.314 * T)) / Math.exp((-Ea * 1000) / (8.314 * 300))
  const mb = (v: number) => v * v * Math.exp((-v * v * 300) / T)
  const mbPts = Array.from({ length: 81 }, (_, i) => { const v = (i / 80) * 3; return `${(v / 3) * 380 + 10},${150 - mb(v) * 330}` }).join(' ')
  const vE = Math.sqrt(Ea / 25)
  return (
    <Shell tag="Class 12 · Ch 3 · Chemical Kinetics" title="Race the" em="reaction" lead="Choose an order and watch the concentration fall. Then heat it and see why a small temperature rise speeds reactions so much.">
      <Chips items={[[0, 'Zero order'], [1, 'First order'], [2, 'Second order']]} v={ord} set={setOrd} />
      <div className="stage-grid">
        <div className="panel">
          <svg viewBox="0 0 400 190" width="100%"><polyline points={pts} fill="none" stroke="#c9ff2e" strokeWidth="3" /><line x1={(half / 20) * 380 + 10} x2={(half / 20) * 380 + 10} y1="20" y2="170" stroke="#ff9a3c" strokeDasharray="4 4" /><circle cx={(tm / 20) * 380 + 10} cy={170 - A(tm) * 150} r="7" fill="#fff" /><text x="12" y="14" fill="#fff8" fontSize="11">[A] vs time</text></svg>
          <Range label="k" v={k} set={setK} min={0.05} max={1} step={0.05} fmt={(z) => z.toFixed(2)} />
          <p className="big2">t½ = {half.toFixed(2)} s {ord === 1 ? '(independent of [A]₀)' : ''}</p>
        </div>
        <div className="side">
          <div className="panel"><h4>Arrhenius · k = A e^(−Ea/RT)</h4>
            <svg viewBox="0 0 400 160" width="100%"><polyline points={mbPts} fill="none" stroke="#4d8bff" strokeWidth="3" /><line x1={(vE / 3) * 380 + 10} x2={(vE / 3) * 380 + 10} y1="10" y2="150" stroke="#ff9a3c" strokeWidth="2" /><text x={(vE / 3) * 380 + 14} y="22" fill="#ff9a3c" fontSize="11">Ea</text></svg>
            <Range label="Temperature" v={T} set={setT} min={280} max={360} fmt={(z) => `${z} K`} />
            <Range label="Ea" v={Ea} set={setEa} min={20} max={100} fmt={(z) => `${z} kJ/mol`} />
            <p className="ex">k is {kT.toFixed(2)} × its value at 300 K</p>
          </div>
          <Quiz q={{ q: 'For a first-order reaction, doubling [A]₀ makes t½…', o: ['Double', 'Halve', 'Stay the same'], ok: 2, ex: 't½ = 0.693/k has no [A]₀ in it.' }} />
        </div>
      </div>
    </Shell>
  )
}

// ---------- Class 12 · Ch 4 · d- and f-block ----------
const DB: [string, string, string, number, string, number[]][] = [ // metal, configuration, common ion, d-count, aqueous colour, oxidation states
  ['Sc', '[Ar] 3d¹ 4s²', 'Sc³⁺', 0, 'transparent', [3]], ['Ti', '[Ar] 3d² 4s²', 'Ti³⁺', 1, '#8a5cc9', [2, 3, 4]], ['V', '[Ar] 3d³ 4s²', 'V³⁺', 2, '#3f9e57', [2, 3, 4, 5]],
  ['Cr', '[Ar] 3d⁵ 4s¹', 'Cr³⁺', 3, '#6d55a8', [2, 3, 4, 5, 6]], ['Mn', '[Ar] 3d⁵ 4s²', 'Mn²⁺', 5, '#f2c6d0', [2, 3, 4, 5, 6, 7]], ['Fe', '[Ar] 3d⁶ 4s²', 'Fe²⁺', 6, '#b9d8a6', [2, 3, 4, 5, 6]],
  ['Co', '[Ar] 3d⁷ 4s²', 'Co²⁺', 7, '#e58fb0', [2, 3, 4]], ['Ni', '[Ar] 3d⁸ 4s²', 'Ni²⁺', 8, '#4fbf6a', [2, 3, 4]], ['Cu', '[Ar] 3d¹⁰ 4s¹', 'Cu²⁺', 9, '#2f7fe0', [1, 2]], ['Zn', '[Ar] 3d¹⁰ 4s²', 'Zn²⁺', 10, 'transparent', [2]],
]
export function DBlock() {
  const [i, setI] = useState(5)
  const [m, cfg, ion, d, col, os] = DB[i], up = d <= 5 ? d : 10 - d, mu = Math.sqrt(up * (up + 2))
  const box = (k: number) => { const a = d > k ? 1 : 0, b = d > 5 + k ? 1 : 0; return <span key={k} className="obox" style={{ animationDelay: `${k * 60}ms` }}>{a ? '↑' : ''}{b ? '↓' : ''}</span> }
  return (
    <Shell tag="Class 12 · Ch 4 · The d- and f-Block Elements" title="Colour, magnetism," em="oxidation states" lead="Ten metals, one rule: count the d electrons. Unpaired ones make the ion magnetic and usually coloured.">
      <Chips items={DB.map((x, k) => [k, x[0]] as [number, string])} v={i} set={setI} />
      <div className="stage-grid">
        <div className="panel">
          <p className="big2">{m}: {cfg}</p>
          <h4>{ion} · 3d{d ? ['', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹', '¹⁰'][d] : '⁰'}</h4>
          <div className="oboxes" key={i}>{[0, 1, 2, 3, 4].map(box)}</div>
          <div className="beaker-row"><div className="beaker"><i style={{ background: col === 'transparent' ? 'rgba(255,255,255,.06)' : col }} /></div><p>{col === 'transparent' ? 'Colourless: no d–d transition possible (d⁰ or d¹⁰)' : `Aqueous ${ion} is coloured: d–d transitions absorb visible light`}</p></div>
        </div>
        <div className="side">
          <div className="panel"><h4>Magnetism and oxidation states</h4>
            <div className="kv"><span>Unpaired electrons</span><b>{up}</b><span>Spin-only μ</span><b>{mu.toFixed(2)} BM</b></div>
            <div className="osbars">{[1, 2, 3, 4, 5, 6, 7].map((o) => <span key={o} className={os.includes(o) ? 'on' : ''}>+{o}</span>)}</div>
            <p className="dim">Mn reaches +7 by using all its 3d and 4s electrons. Lanthanoids show steady size shrinkage (lanthanoid contraction).</p>
          </div>
          <Quiz q={{ q: 'Which ion is colourless?', o: ['Cu²⁺', 'Zn²⁺', 'Fe²⁺'], ok: 1, ex: 'Zn²⁺ is 3d¹⁰: every d orbital is full, so there is no d–d transition.' }} />
        </div>
      </div>
    </Shell>
  )
}

// ---------- Class 12 · Ch 7 · Alcohols, phenols, ethers ----------
const PKA: [string, number, string][] = [['Ethanol', 15.9, 'Ethoxide has no resonance; alkyl groups push electrons in'], ['Water', 15.7, 'Reference'], ['Phenol', 10.0, 'Phenoxide is stabilised by resonance into the ring'], ['m-Nitrophenol', 8.4, '−I effect of NO₂ only'], ['p-Nitrophenol', 7.1, 'NO₂ withdraws by −R and −I, spreading the charge'], ['Picric acid', 0.4, 'Three NO₂ groups: almost a strong acid']]
export function Alcohols() {
  const [al, setAl] = useState<1 | 2 | 3>(3), [run, setRun] = useState(0), [pick, setPick] = useState(2)
  const t0 = useMemo(() => performance.now(), [run, al]) // eslint-disable-line react-hooks/exhaustive-deps
  const t = useClock(), el = (t * 1000 - t0) / 1000
  const delay = al === 3 ? 0.4 : al === 2 ? 3.5 : Infinity, turb = Math.min(1, Math.max(0, (el - delay) / 1.2))
  const label = al === 3 ? 'Turbid at once' : al === 2 ? `Turbid in about 5 min (sped up)` : 'Stays clear at room temperature'
  return (
    <Shell tag="Class 12 · Ch 7 · Alcohols, Phenols and Ethers" title="Tell alcohols apart," em="rank the acids" lead="The Lucas test (conc. HCl + ZnCl₂) turns cloudy as the alkyl chloride forms. The more stable the carbocation, the faster.">
      <Chips items={[[1, '1° Propan-1-ol'], [2, '2° Propan-2-ol'], [3, '3° 2-Methylpropan-2-ol']]} v={al} set={(x) => { setAl(x); setRun((r) => r + 1) }} />
      <div className="stage-grid">
        <div className="panel">
          <div className="tube-row"><div className="tube big"><i style={{ opacity: 0.15 + turb * 0.8 }} /></div><div><p className="big2">{label}</p><p className="dim">Clock: {Math.min(el, 9.9).toFixed(1)} s</p><button className="chip" onClick={() => setRun((r) => r + 1)}>Run again</button></div></div>
        </div>
        <div className="side">
          <div className="panel"><h4>Acidity ladder (lower pKa = stronger acid)</h4>
            {PKA.map(([n, v], k) => <button key={n} className={`ladder ${k === pick ? 'on' : ''}`} onClick={() => setPick(k)}><span>{n}</span><i style={{ width: `${100 - (v / 16) * 92}%` }} /><b>{v}</b></button>)}
            <p className="ex">{PKA[pick][2]}</p>
          </div>
          <Quiz q={{ q: 'Why is phenol more acidic than ethanol?', o: ['Phenol is heavier', 'Phenoxide is resonance-stabilised', 'Ethanol has H-bonding'], ok: 1, ex: 'The negative charge on phenoxide spreads into the ring; ethoxide has no such delocalisation.' }} />
        </div>
      </div>
    </Shell>
  )
}

// ---------- Class 12 · Ch 8 · Aldehydes, ketones, acids ----------
const CPD = ['Methanal', 'Ethanal', 'Propanone', 'Benzaldehyde', 'Ethanoic acid']
const TESTS: [string, string, boolean[], string][] = [
  ['Tollens’', 'silver mirror', [true, true, false, true, false], '#d9dde6'], ['Fehling’s', 'red precipitate', [true, true, false, false, false], '#c0392b'],
  ['Iodoform', 'yellow precipitate', [false, true, true, false, false], '#f4d03f'], ['2,4-DNP', 'orange precipitate', [true, true, true, true, false], '#e67e22'], ['NaHCO₃', 'fizzing CO₂', [false, false, false, false, true], '#ffffff'],
]
export function Carbonyl() {
  const [c, setC] = useState(1), [run, setRun] = useState(0)
  return (
    <Shell tag="Class 12 · Ch 8 · Aldehydes, Ketones and Carboxylic Acids" title="The test-tube" em="bench" lead="Pick a compound and run all five tests at once. Board and NEET questions love exactly these results.">
      <div className="ctl"><div>{CPD.map((n, i) => <button key={n} className={`chip ${c === i ? 'on' : ''}`} onClick={() => { setC(i); setRun((r) => r + 1); note(380 + i * 60) }}>{n}</button>)}</div></div>
      <div className="stage-grid">
        <div className="panel"><div className="bench" key={run + '-' + c}>{TESTS.map(([n, what, res, col], k) => (
          <div key={n} className="bt"><div className={`tube ${res[c] ? 'pos' : ''} ${k === 4 ? 'gas' : ''}`} style={{ ['--c' as string]: col, ['--d' as string]: `${k * 0.25}s` }}><i /></div><b>{n}</b><small>{res[c] ? what : 'no change'}</small></div>
        ))}</div></div>
        <div className="side">
          <div className="panel"><h4>Why</h4><ul className="rx"><li>Aldehydes are easily oxidised: Tollens' (and aliphatic ones Fehling's) positive</li><li>Iodoform needs a CH₃–C=O group: ethanal and propanone</li><li>2,4-DNP: any C=O of an aldehyde or ketone</li><li>Only the acid releases CO₂ with NaHCO₃</li></ul></div>
          <Quiz q={{ q: 'Which compound gives both Tollens’ and iodoform tests?', o: ['Methanal', 'Ethanal', 'Propanone'], ok: 1, ex: 'Ethanal is an aldehyde (Tollens’ +) and has CH₃–C=O (iodoform +).' }} />
        </div>
      </div>
    </Shell>
  )
}

// ---------- Class 12 · Ch 9 · Amines ----------
const AM: [string, string, string, string][] = [['1° Ethylamine', 'Sulfonamide forms and dissolves in KOH', 'clear', 'Soluble in alkali'], ['2° Diethylamine', 'Sulfonamide forms but has no acidic H', 'ppt', 'Insoluble precipitate'], ['3° Triethylamine', 'No N–H, so no reaction with benzenesulfonyl chloride', 'none', 'No reaction']]
const PKB: [string, number][] = [['(C₂H₅)₂NH', 3.0], ['(C₂H₅)₃N', 3.25], ['C₂H₅NH₂', 3.29], ['NH₃', 4.75], ['C₆H₅NH₂ (aniline)', 9.38]]
export function Amines() {
  const [a, setA] = useState(0)
  return (
    <Shell tag="Class 12 · Ch 9 · Amines" title="Hinsberg says" em="1°, 2° or 3°" lead="Shake the amine with benzenesulfonyl chloride and KOH. What happens tells you how many H atoms sit on the nitrogen.">
      <Chips items={AM.map((x, i) => [i, x[0]] as [number, string])} v={a} set={setA} />
      <div className="stage-grid">
        <div className="panel"><div className="tube-row" key={a}><div className={`tube big h-${AM[a][2]}`}><i /></div><div><p className="big2">{AM[a][3]}</p><p>{AM[a][1]}</p></div></div></div>
        <div className="side">
          <div className="panel"><h4>Basicity in water (lower pKb = stronger base)</h4>
            {PKB.map(([n, v]) => <div key={n} className="ladder"><span>{n}</span><i style={{ width: `${100 - (v / 10) * 90}%` }} /><b>{v}</b></div>)}
            <p className="dim">Alkyl groups push electrons onto N, but solvation and crowding decide the order in water. Aniline's lone pair is delocalised into the ring.</p>
          </div>
          <Quiz q={{ q: 'Why is aniline a much weaker base than ethylamine?', o: ['Ring donates electrons', 'Lone pair is delocalised into the ring', 'Aniline is bigger'], ok: 1, ex: 'Resonance pulls the N lone pair into the benzene ring, so it is less available for a proton.' }} />
        </div>
      </div>
    </Shell>
  )
}

// ---------- Class 12 · Ch 10 · Biomolecules ----------
const AA: [string, string, number, string][] = [['Gly', 'Glycine', 75.07, '#c9ff2e'], ['Ala', 'Alanine', 89.09, '#7fd4ff'], ['Val', 'Valine', 117.15, '#ff9a3c'], ['Leu', 'Leucine', 131.17, '#e58fb0'], ['Ser', 'Serine', 105.09, '#b98cff'], ['Cys', 'Cysteine', 121.16, '#f4d03f'], ['Lys', 'Lysine', 146.19, '#4fbf6a'], ['Glu', 'Glutamic acid', 147.13, '#ff5a3c']]
export function Bio() {
  const [chain, setChain] = useState<number[]>([0, 1])
  const mass = chain.reduce((s, i) => s + AA[i][2], 0) - 18.02 * Math.max(0, chain.length - 1)
  const name = chain.length === 1 ? 'amino acid' : chain.length === 2 ? 'dipeptide' : chain.length === 3 ? 'tripeptide' : `${chain.length}-peptide`
  return (
    <Shell tag="Class 12 · Ch 10 · Biomolecules" title="Build a" em="peptide" lead="Every new peptide bond (–CO–NH–) joins two amino acids and squeezes out one water molecule.">
      <div className="ctl"><div>{AA.map((a, i) => <button key={a[0]} className="chip" onClick={() => { if (chain.length < 12) { setChain([...chain, i]); note(300 + i * 50) } }}>+ {a[0]}</button>)}<button className="chip" onClick={() => setChain(chain.slice(0, -1))}>Remove last</button><button className="chip" onClick={() => setChain([])}>Clear</button></div></div>
      <div className="stage-grid">
        <div className="panel"><div className="chain">{chain.map((i, k) => (
          <span key={k} className="bead-wrap">{k > 0 && <span className="pbond"><em className="drop">H₂O</em></span>}<span className="bead" style={{ background: AA[i][3] }}>{AA[i][0]}</span></span>
        ))}</div><p className="dim">N-terminus on the left, C-terminus on the right.</p></div>
        <div className="side">
          <div className="panel"><h4>{chain.length ? name : 'Empty chain'}</h4>
            <div className="kv"><span>Amino acids</span><b>{chain.length}</b><span>Peptide bonds</span><b>{Math.max(0, chain.length - 1)}</b><span>Water released</span><b>{Math.max(0, chain.length - 1)} H₂O</b><span>Molar mass</span><b>{chain.length ? mass.toFixed(2) : 0} g/mol</b></div>
          </div>
          <Quiz q={{ q: 'How many peptide bonds are in a pentapeptide?', o: ['5', '4', '6'], ok: 1, ex: 'n amino acids are joined by n − 1 peptide bonds.' }} />
        </div>
      </div>
    </Shell>
  )
}
