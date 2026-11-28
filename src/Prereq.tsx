import { useEffect, useMemo, useState } from 'react'
import { note } from './sound'

type N = { id: string; t: string; x: number; y: number; pre: string[]; q: string; o: string[]; ok: number; go?: string; why: string }
// listed in topological order (prerequisites first)
const NODES: N[] = [
  { id: 'mole', t: 'Mole Concept', x: 90, y: 50, pre: [], q: 'How many moles are in 36 g of water (M = 18 g/mol)?', o: ['1 mol', '2 mol', '18 mol'], ok: 1, why: 'n = mass ÷ molar mass = 36 ÷ 18.' },
  { id: 'atom', t: 'Atomic Structure', x: 90, y: 250, pre: [], q: 'Which experiment showed a small, dense, positive nucleus?', o: ['Cathode ray tube', 'Gold foil scattering', 'Oil drop'], ok: 1, why: 'Rutherford: most α-particles passed through, a few bounced back.' },
  { id: 'iupac', t: 'IUPAC Naming', x: 430, y: 400, pre: [], q: 'IUPAC name of CH₃CH₂CH(CH₃)CH₃?', o: ['2-methylbutane', '3-methylbutane', 'pentane'], ok: 0, why: 'Longest chain is 4 C; number from the end that gives the methyl the lowest locant.' },
  { id: 'stoich', t: 'Stoichiometry', x: 260, y: 50, pre: ['mole'], q: '2H₂ + O₂ → 2H₂O. How many moles of O₂ burn 4 mol H₂?', o: ['1', '2', '4'], ok: 1, go: '', why: 'Mole ratio H₂ : O₂ = 2 : 1.' },
  { id: 'thermo', t: 'Thermodynamics', x: 260, y: 140, pre: ['mole'], q: 'For an exothermic reaction, ΔH is…', o: ['positive', 'negative', 'zero'], ok: 1, go: '#entropy', why: 'Heat is released to the surroundings, so the system loses enthalpy.' },
  { id: 'config', t: 'Electron Config.', x: 260, y: 250, pre: ['atom'], q: 'Configuration of Fe²⁺ (Z = 26)?', o: ['[Ar] 3d⁶', '[Ar] 3d⁴ 4s²', '[Ar] 4s² 3d⁶'], ok: 0, go: '#orbitals', why: '4s electrons leave first: Fe = [Ar] 3d⁶ 4s², Fe²⁺ = [Ar] 3d⁶.' },
  { id: 'equil', t: 'Equilibrium', x: 430, y: 90, pre: ['thermo', 'stoich'], q: 'Adding more reactant to a system at equilibrium shifts it…', o: ['towards products', 'towards reactants', 'no shift'], ok: 0, go: '#entropy', why: 'Le Chatelier: the system opposes the change by using up reactant.' },
  { id: 'period', t: 'Periodic Trends', x: 430, y: 220, pre: ['config'], q: 'Across a period (left → right), atomic radius generally…', o: ['increases', 'decreases', 'stays same'], ok: 1, why: 'Nuclear charge rises while shells stay the same, pulling electrons in.' },
  { id: 'bond', t: 'Chemical Bonding', x: 600, y: 250, pre: ['period', 'config'], q: 'Which has the HIGHEST bond order?', o: ['N₂', 'O₂', 'F₂'], ok: 0, go: '.story', why: 'N₂ is 3, O₂ is 2, F₂ is 1 (from MO theory).' },
  { id: 'vsepr', t: 'Shape & Polarity', x: 770, y: 170, pre: ['bond'], q: 'Shape of NH₃ (one lone pair)?', o: ['trigonal planar', 'trigonal pyramidal', 'tetrahedral'], ok: 1, go: '.story', why: '4 electron pairs → tetrahedral arrangement, but only 3 atoms are visible → pyramidal.' },
  { id: 'hybrid', t: 'Hybridisation', x: 770, y: 310, pre: ['bond', 'config'], q: 'Hybridisation of carbon in C₂H₄?', o: ['sp³', 'sp²', 'sp'], ok: 1, go: '#orbitals', why: '3 σ bonds and one π bond → 3 hybrid orbitals → sp².' },
  { id: 'isom', t: 'Isomerism & Stereo', x: 940, y: 170, pre: ['iupac', 'vsepr'], q: 'Max stereoisomers for a molecule with 2 different chiral centres?', o: ['2', '4', '3'], ok: 1, why: '2ⁿ = 2² = 4.' },
  { id: 'goc', t: 'GOC (I, R, H effects)', x: 940, y: 310, pre: ['bond', 'hybrid'], q: 'Most stable carbocation?', o: ['CH₃⁺', '(CH₃)₂CH⁺', '(CH₃)₃C⁺'], ok: 2, go: '#arrows', why: 'Three alkyl groups donate electrons by hyperconjugation and the inductive effect.' },
  { id: 'mech', t: 'Reaction Mechanisms', x: 1110, y: 230, pre: ['goc', 'isom'], q: 'SN2 at a chiral carbon gives…', o: ['retention', 'inversion', 'racemisation'], ok: 1, go: '#arrows', why: 'Backside attack flips the carbon: Walden inversion.' },
  { id: 'coord', t: 'Coordination Cpds', x: 1110, y: 400, pre: ['config', 'iupac', 'isom'], q: 'Oxidation state of Fe in [Fe(CN)₆]⁴⁻?', o: ['+2', '+3', '+4'], ok: 0, go: '#complex', why: 'x + 6(−1) = −4 → x = +2.' },
]
const BY = Object.fromEntries(NODES.map((n) => [n.id, n]))
const TARGETS = ['mech', 'coord', 'equil', 'vsepr', 'goc']
const W = 150, Hn = 46

function ancestors(id: string, s = new Set<string>()) { s.add(id); BY[id].pre.forEach((p) => ancestors(p, s)); return s }
const MOD: Record<string, string> = { '#complex': 'complex', '#arrows': 'arrows', '#orbitals': 'orbitals', '#entropy': 'entropy' }
const jump = (sel?: string) => { if (!sel) return; if (MOD[sel]) window.dispatchEvent(new CustomEvent('open-module', { detail: MOD[sel] })); else document.querySelector(sel)?.scrollIntoView({ behavior: 'smooth' }) }

export default function Prereq() {
  const [target, setTarget] = useState('mech')
  const [idx, setIdx] = useState(0)
  const [res, setRes] = useState<Record<string, boolean>>({})
  const [pick, setPick] = useState<number | null>(null)

  const anc = useMemo(() => ancestors(target), [target])
  const steps = useMemo(() => NODES.filter((n) => anc.has(n.id)), [anc])
  useEffect(() => { setIdx(0); setRes({}); setPick(null) }, [target])

  const cur = steps[idx]
  const done = idx >= steps.length
  const gaps = steps.filter((s) => res[s.id] === false)
  const answer = (i: number) => {
    if (pick !== null || !cur) return
    setPick(i); setRes({ ...res, [cur.id]: i === cur.ok }); note(i === cur.ok ? 660 : 180)
  }
  const next = () => { setIdx(idx + 1); setPick(null) }

  const fill = (n: N) => (res[n.id] === true ? '#c6ff0033' : res[n.id] === false ? '#ff2e4d44' : '#0b0d14')
  const stroke = (n: N) => (cur?.id === n.id && !done ? '#ff2bd6' : res[n.id] === true ? '#c6ff00' : res[n.id] === false ? '#ff2e4d' : anc.has(n.id) ? '#fff' : '#fff3')

  return (
    <section id="prereq" className="studio">
      <small className="tag"><i className="bond" />Module 06 · Prereq Map</small>
      <h2 className="mega sm rv">Find the gap,<br /><em>fix the path</em></h2>
      <p className="lead">Advanced chapters feel impossible when an earlier idea is missing. Pick the topic you're stuck on. We test the ideas underneath it, in order, and show where to start.</p>

      <div className="ctl"><div>{TARGETS.map((id) => <button key={id} className={`chip ${target === id ? 'on' : ''}`} onClick={() => setTarget(id)}>{BY[id].t}</button>)}</div></div>

      <div className="mapwrap">
        <svg viewBox="0 0 1200 460" style={{ minWidth: 900 }} width="100%">
          {NODES.flatMap((n) => n.pre.map((p) => {
            const a = BY[p], x1 = a.x + W / 2, x2 = n.x - W / 2, m = (x1 + x2) / 2, on = anc.has(n.id) && anc.has(p)
            return <path key={p + n.id} d={`M${x1} ${a.y} C${m} ${a.y} ${m} ${n.y} ${x2} ${n.y}`} fill="none" stroke={on ? '#c6ff00' : '#fff2'} strokeWidth={on ? 2.5 : 1.5} opacity={on ? 0.9 : 1} />
          }))}
          {NODES.map((n) => (
            <g key={n.id} style={{ cursor: 'pointer' }} onClick={() => TARGETS.includes(n.id) ? setTarget(n.id) : jump(n.go)}>
              <rect x={n.x - W / 2} y={n.y - Hn / 2} width={W} height={Hn} rx="6" fill={fill(n)} stroke={stroke(n)} strokeWidth={cur?.id === n.id && !done ? 4 : 2.5}>{cur?.id === n.id && !done && <animate attributeName="stroke-opacity" values="1;0.25;1" dur="1.4s" repeatCount="indefinite" />}</rect>
              <text x={n.x} y={n.y + 5} textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700" opacity={anc.has(n.id) ? 1 : 0.4}>{n.t}</text>
            </g>
          ))}
        </svg>
      </div>

      <div className="panel" style={{ marginTop: 20 }}>
        {!done && cur ? (
          <>
            <h4>Check {idx + 1} of {steps.length} · {cur.t}</h4>
            <p>{cur.q}</p>
            {cur.o.map((o, i) => <button key={o} className={`opt ${pick !== null ? (i === cur.ok ? 'good' : i === pick ? 'bad' : '') : ''}`} onClick={() => answer(i)}>{o}</button>)}
            {pick !== null && <><p className="ex">{pick === cur.ok ? '✓ ' : '✗ '}{cur.why}</p><button className="btn" style={{ justifySelf: 'start' }} onClick={next}>{idx + 1 < steps.length ? 'Next' : 'See my path'}</button></>}
          </>
        ) : (
          <>
            <h4>Your path to {BY[target].t}</h4>
            {gaps.length === 0 ? <p className="ex">✓ No gaps found in {steps.length} prerequisites. You're ready, so go straight to the module.</p> : (
              <>
                <p>{gaps.length} gap{gaps.length > 1 ? 's' : ''} found. Fix them in this order (foundations first):</p>
                {gaps.map((g, i) => (
                  <p key={g.id}><b style={{ color: '#ff2e4d' }}>{i + 1}. {g.t}</b> <span className="dim">: {g.why}</span> {g.go && <button className="chip" onClick={() => jump(g.go)}>Open module</button>}</p>
                ))}
              </>
            )}
            <button className="chip" style={{ justifySelf: 'start' }} onClick={() => { setIdx(0); setRes({}); setPick(null) }}>Retake</button>
          </>
        )}
      </div>
    </section>
  )
}
