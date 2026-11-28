import { useMemo, useState } from 'react'
import * as THREE from 'three'
import Mol3D, { type Look } from './Mol3D'
import { complexMol } from './chem/complex'
import { note } from './sound'

type Lig = { id: string; f: string; name: string; q: number; dent: number; s: number; col: string; multi?: boolean }
const LIGS: Lig[] = [
  { id: 'Cl', f: 'Cl', name: 'chlorido', q: -1, dent: 1, s: 1, col: '#7CFC00' },
  { id: 'ox', f: 'ox', name: 'oxalato', q: -2, dent: 2, s: 2, col: '#ffb300' },
  { id: 'H2O', f: 'H₂O', name: 'aqua', q: 0, dent: 1, s: 3, col: '#4da6ff' },
  { id: 'NH3', f: 'NH₃', name: 'ammine', q: 0, dent: 1, s: 4, col: '#b388ff' },
  { id: 'en', f: 'en', name: 'ethane-1,2-diamine', q: 0, dent: 2, s: 4.5, col: '#ff2bd6', multi: true },
  { id: 'CN', f: 'CN', name: 'cyanido', q: -1, dent: 1, s: 6, col: '#ff2e4d' },
]
type Metal = { k: string; sym: string; ox: number; d: number; anion: string }
const METALS: Metal[] = [
  { k: 'Ti³⁺', sym: 'titanium', ox: 3, d: 1, anion: 'titanate' }, { k: 'Cr³⁺', sym: 'chromium', ox: 3, d: 3, anion: 'chromate' },
  { k: 'Mn²⁺', sym: 'manganese', ox: 2, d: 5, anion: 'manganate' }, { k: 'Fe³⁺', sym: 'iron', ox: 3, d: 5, anion: 'ferrate' },
  { k: 'Fe²⁺', sym: 'iron', ox: 2, d: 6, anion: 'ferrate' }, { k: 'Co³⁺', sym: 'cobalt', ox: 3, d: 6, anion: 'cobaltate' },
  { k: 'Co²⁺', sym: 'cobalt', ox: 2, d: 7, anion: 'cobaltate' }, { k: 'Ni²⁺', sym: 'nickel', ox: 2, d: 8, anion: 'nickelate' },
  { k: 'Cu²⁺', sym: 'copper', ox: 2, d: 9, anion: 'cuprate' }, { k: 'Zn²⁺', sym: 'zinc', ox: 2, d: 10, anion: 'zincate' },
]
const ROMAN = ['0', 'I', 'II', 'III', 'IV']
const MULT = ['', '', 'di', 'tri', 'tetra', 'penta', 'hexa']
const BIS = ['', '', 'bis', 'tris', 'tetrakis']
const SUP = (n: number) => (n === 0 ? '' : (Math.abs(n) > 1 ? '⁰¹²³⁴⁵⁶⁷⁸⁹'[Math.abs(n)] : '') + (n > 0 ? '⁺' : '⁻'))
const S3 = Math.sqrt(1 / 3)

const GEO: Record<string, THREE.Vector3[]> = {
  octahedral: ['+x', '+y', '-x', '+z', '-y', '-z'].map((s) => new THREE.Vector3(s[1] === 'x' ? +(s[0] + '1') : 0, s[1] === 'y' ? +(s[0] + '1') : 0, s[1] === 'z' ? +(s[0] + '1') : 0).multiplyScalar(1.8)),
  tetrahedral: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((a) => new THREE.Vector3(...a).multiplyScalar(S3 * 1.8)),
  'square planar': [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]].map((a) => new THREE.Vector3(...a).multiplyScalar(1.8)),
  linear: [new THREE.Vector3(0, 0, 1.8), new THREE.Vector3(0, 0, -1.8)],
}
// site index pairs that are mutually adjacent (cis) so chelates look right
const PAIRS: Record<string, number[][]> = {
  octahedral: [[0, 1], [2, 3], [4, 5]], tetrahedral: [[0, 1], [2, 3]], 'square planar': [[0, 1], [2, 3]], linear: [],
}

function layout(counts: Record<string, number>, geo: string) {
  const sites: (string | null)[] = Array(GEO[geo].length).fill(null)
  const pairs = [...PAIRS[geo]]
  const bi: string[] = [], mono: string[] = []
  LIGS.forEach((l) => { for (let i = 0; i < (counts[l.id] || 0); i++) (l.dent === 2 ? bi : mono).push(l.id) })
  const chel: [number, number, string][] = []
  bi.forEach((id) => { const p = pairs.shift(); if (p) { sites[p[0]] = id; sites[p[1]] = id; chel.push([p[0], p[1], id]) } })
  mono.forEach((id) => { const i = sites.indexOf(null); if (i >= 0) sites[i] = id })
  return { sites, chel }
}

function fillD(d: number, geo: string, strong: boolean) {
  if (geo === 'octahedral') {
    let t = 0, e = 0
    if (strong) { t = Math.min(d, 6); e = d - t } else if (d <= 5) { t = Math.min(d, 3); e = d - t } else { t = 3 + Math.min(d - 5, 3); e = 2 + Math.max(d - 8, 0) }
    const unp = (n: number, cap: number) => (n <= cap ? n : 2 * cap - n)
    return { lo: t, hi: e, loCap: 3, hiCap: 2, unpaired: unp(t, 3) + unp(e, 2), cfse: -0.4 * t + 0.6 * e, unit: 'Δo', loName: 't₂g', hiName: 'e_g', hiUp: true }
  }
  if (geo === 'tetrahedral') {
    const e = d <= 5 ? Math.min(d, 2) : 2 + Math.min(d - 5, 2), t = d - e
    const unp = (n: number, cap: number) => (n <= cap ? n : 2 * cap - n)
    return { lo: e, hi: t, loCap: 2, hiCap: 3, unpaired: unp(e, 2) + unp(t, 3), cfse: -0.6 * e + 0.4 * t, unit: 'Δt', loName: 'e', hiName: 't₂', hiUp: true }
  }
  return { lo: d, hi: 0, loCap: 5, hiCap: 0, unpaired: d === 8 ? 0 : d % 2, cfse: 0, unit: '', loName: 'd', hiName: '', hiUp: true }
}

function isomers(geo: string, counts: Record<string, number>) {
  const monos = LIGS.filter((l) => l.dent === 1 && counts[l.id]).map((l) => counts[l.id])
  const bis = LIGS.filter((l) => l.dent === 2 && counts[l.id]).map((l) => counts[l.id])
  const nm = monos.reduce((a, b) => a + b, 0), nb = bis.reduce((a, b) => a + b, 0)
  if (geo === 'octahedral') {
    if (nb === 3 && nm === 0) return 'Optical isomers (Δ / Λ): a tris-chelate has no mirror plane.'
    if (nb === 2 && nm === 2) return 'cis / trans geometrical isomers, and the cis form is also optically active.'
    if (monos.length === 2 && nb === 0 && ((monos[0] === 4 && monos[1] === 2) || (monos[0] === 2 && monos[1] === 4))) return 'cis / trans geometrical isomers (MA₄B₂).'
    if (monos.length === 2 && nb === 0 && monos[0] === 3 && monos[1] === 3) return 'fac / mer geometrical isomers (MA₃B₃).'
    if (monos.length === 1 && nb === 0) return 'Only one arrangement: all ligands identical, so no isomers.'
    return 'Try MA₄B₂, MA₃B₃, M(AA)₂B₂ or M(AA)₃ to see isomerism appear.'
  }
  if (geo === 'square planar') return monos.length === 2 && monos[0] === 2 ? 'cis / trans geometrical isomers (MA₂B₂), like cisplatin.' : 'Try MA₂B₂ for cis / trans.'
  if (geo === 'tetrahedral') return 'Tetrahedral MA₂B₂ has no geometrical isomers: all positions are equivalent.'
  return ''
}

function Splitting({ f }: { f: ReturnType<typeof fillD> }) {
  if (!f.hiName) return <p className="dim">Square-planar d-orbital splitting has four levels. Here we only track the electron count.</p>
  const row = (n: number, cap: number, y: number, label: string) => (
    <g>
      {Array.from({ length: cap }, (_, i) => {
        const x = 60 + i * 56, up = n > i, dn = n > cap + i
        return <g key={i}><line x1={x} y1={y} x2={x + 46} y2={y} stroke="#fff" strokeWidth="3" />
          <text x={x + 12} y={y - 6} fill="#c6ff00" fontSize="20">{up ? '↑' : ''}</text><text x={x + 26} y={y - 6} fill="#ff2bd6" fontSize="20">{dn ? '↓' : ''}</text></g>
      })}
      <text x="4" y={y + 5} fill="#fff9" fontSize="13">{label}</text>
    </g>
  )
  return (
    <svg viewBox="0 0 260 130" width="100%">
      {row(f.hi, f.hiCap, 30, f.hiName)}{row(f.lo, f.loCap, 100, f.loName)}
      <text x="190" y="68" fill="#00e5ff" fontSize="13">{f.unit}</text>
    </svg>
  )
}

export default function Complex() {
  const [look, setLook] = useState<Look>('ball'), [labels, setLabels] = useState(true)
  const [mi, setMi] = useState(5)
  const [counts, setCounts] = useState<Record<string, number>>({ NH3: 6 })
  const metal = METALS[mi]
  const cn = LIGS.reduce((a, l) => a + l.dent * (counts[l.id] || 0), 0)
  const hasStrong = LIGS.some((l) => counts[l.id] && l.s >= 6)
  const geo = cn === 6 ? 'octahedral' : cn === 4 ? (metal.d === 8 && hasStrong ? 'square planar' : 'tetrahedral') : cn === 2 ? 'linear' : ''
  const { sites, chel } = useMemo(() => (geo ? layout(counts, geo) : { sites: [], chel: [] }), [counts, geo])
  const cmol = useMemo(() => (geo ? complexMol(metal.k.slice(0, metal.k.search(/[⁰¹²³⁺]/)) || metal.k, GEO[geo].map((v) => [v.x, v.y, v.z] as [number, number, number]), sites, chel) : null), [geo, sites, chel, metal.k])

  const add = (l: Lig) => { if (cn + l.dent <= 6) { setCounts({ ...counts, [l.id]: (counts[l.id] || 0) + 1 }); note(300 + l.s * 90) } }
  const rem = (l: Lig) => (counts[l.id] || 0) > 0 && setCounts({ ...counts, [l.id]: counts[l.id] - 1 })

  const chargeL = LIGS.reduce((a, l) => a + l.q * (counts[l.id] || 0), 0)
  const total = metal.ox + chargeL
  const used = LIGS.filter((l) => counts[l.id])
  const avg = cn ? LIGS.reduce((a, l) => a + l.s * l.dent * (counts[l.id] || 0), 0) / cn : 0
  const strong = avg >= (metal.ox >= 3 ? 3.8 : 5)
  const f = fillD(metal.d, geo, strong)
  const mu = Math.sqrt(f.unpaired * (f.unpaired + 2))

  const formula = `[${metal.k.slice(0, metal.k.search(/[⁰¹²³⁺]/)) || metal.k}${used.map((l) => (l.id === 'Cl' ? l.f : `(${l.f})`) + (counts[l.id] > 1 ? sub(counts[l.id]) : '')).join('')}]${SUP(total)}`
  const nameLigs = [...used].sort((a, b) => a.name.replace(/\W/g, '').localeCompare(b.name.replace(/\W/g, ''))).map((l) => {
    const n = counts[l.id]
    return n === 1 ? l.name : l.multi ? `${BIS[n]}(${l.name})` : MULT[n] + l.name
  }).join('')
  const nm = total < 0 ? metal.anion : metal.sym
  const full = cn ? `${nameLigs}${nm}(${ROMAN[metal.ox]})` : '—'
  const colour = metal.d === 0 || metal.d === 10 ? 'Colourless (no d–d transition possible)' : 'Coloured: d–d transition between split levels'
  const mag = f.unpaired === 0 ? 'Diamagnetic' : `Paramagnetic, μ = √(${f.unpaired}×${f.unpaired + 2}) ≈ ${mu.toFixed(2)} BM`
  const spin = geo === 'octahedral' && metal.d >= 4 && metal.d <= 7 ? (strong ? ' · LOW spin (strong field)' : ' · HIGH spin (weak field)') : ''

  return (
    <section id="complex" className="studio">
      <small className="tag"><i className="bond" />Module 02 · Complex Builder</small>
      <h2 className="mega sm rv">Build it,<br /><em>then read it</em></h2>
      <p className="lead">Pick a metal ion, click ligands to attach them. Coordination number, geometry, oxidation state, IUPAC name, splitting, magnetism and isomers update live.</p>

      <div className="ctl"><div>{METALS.map((m, i) => <button key={m.k} className={`chip ${mi === i ? 'on' : ''}`} onClick={() => setMi(i)}>{m.k}</button>)}</div></div>
      <div className="ctl"><div>{LIGS.map((l) => (
        <span key={l.id} className="lig" style={{ borderColor: l.col }}>
          <button onClick={() => rem(l)}>−</button><b style={{ color: l.col }}>{l.f}{l.dent === 2 ? ' ⌒' : ''} <em>{counts[l.id] || 0}</em></b><button onClick={() => add(l)}>+</button>
        </span>
      ))}</div></div>

      <div className="stage-grid">
        <div className="panel canvas">
          {geo ? (
            <>
              <Mol3D mol={cmol!} look={look} surface={false} labels={labels} />
              <div className="lab-look">
                {([['ball', 'Ball & stick'], ['stick', 'Sticks'], ['space', 'Space-filling']] as const).map(([k, t]) => <button key={k} className={`chip ${look === k ? 'on' : ''}`} onClick={() => setLook(k)}>{t}</button>)}
                <button className={`chip ${labels ? 'on' : ''}`} onClick={() => setLabels(!labels)}>Labels</button>
                <span className="lab-credit">Rendered with 3Dmol.js</span>
              </div>
            </>
          ) : <div className="empty">{cn === 0 ? 'Attach ligands to begin' : `CN = ${cn}: unusual, try 2, 4 or 6`}</div>}
        </div>
        <div className="side">
          <div className="panel"><h4>Read-out</h4>
            <p className="eq big2">{cn ? formula : '—'}</p>
            <p className="nm">{full}</p>
            <div className="kv"><span>Coordination no.</span><b>{cn}</b><span>Geometry</span><b>{geo || '—'}</b>
              <span>Oxidation state</span><b>{metal.ox}+</b><span>Complex charge</span><b>{total > 0 ? '+' + total : total}</b>
              <span>d electrons</span><b>d{metal.d}</b></div>
          </div>
          {geo && <div className="panel"><h4>Crystal field</h4><Splitting f={f} />
            <p><b>{mag}</b>{spin}</p><p>{f.unit && `CFSE = ${f.cfse.toFixed(1)} ${f.unit}`}</p><p className="dim">{colour}</p></div>}
          {geo && <div className="panel"><h4>Isomers</h4><p>{isomers(geo, counts)}</p></div>}
        </div>
      </div>
      <p className="dim note2">NCERT-level model: spin state uses average ligand field strength (spectrochemical series: Cl⁻ &lt; ox²⁻ &lt; H₂O &lt; NH₃ &lt; en &lt; CN⁻). Real complexes can differ.</p>
    </section>
  )
}

function sub(n: number) { return String(n).split('').map((c) => '₀₁₂₃₄₅₆₇₈₉'[+c]).join('') }
