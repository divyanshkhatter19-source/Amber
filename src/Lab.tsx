import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Environment, Lightformer, Line } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import * as THREE from 'three'
import { parseFormula, hill, molarMass, type Counts } from './chem/formula'
import { buildLocal, buildPubChem, type Mol } from './chem/build'
import { FACTS, MAKE, type Make } from './chem/facts'
import { EL } from './chem/elements'
import { Shell } from './Water'
import { note } from './sound'
import gsap from 'gsap'
import Mol3D, { type Look } from './Mol3D'

const DUR = 8
const UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0)
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const sm = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x) }
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
const back = (t: number) => { t = clamp(t); const c = 1.7; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2 }
const rad = (el: string) => 0.18 + (EL[el]?.r ?? 0.7) * 0.28
const perpOf = (d: THREE.Vector3) => new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? X : UP).normalize()
const SUGGEST = ['NH3', 'H2O', 'CO2', 'CH4', 'BF3', 'PCl5', 'SF6', 'XeF4', 'SO2', 'HCl', 'C6H6', 'C2H5OH']

// formula with real subscripts: only digits that follow an element or a bracket
export function Fml({ f }: { f: string }) {
  return <span className="fml">{f.split(/(?<=[A-Za-z)\]])(\d+)/).map((p, i) => (i % 2 ? <sub key={i}>{p}</sub> : p))}</span>
}
function usePhase(onPhase: (i: number) => void) {
  const cur = useRef(-1)
  return (i: number) => { if (cur.current !== i) { cur.current = i; onPhase(i) } }
}
function setBond(g: THREE.Group | null | undefined, A: THREE.Vector3, B: THREE.Vector3, k: number, grow: boolean) {
  if (!g) return
  const d = B.clone().sub(A), len = d.length()
  g.position.copy(A); g.quaternion.setFromUnitVectors(UP, d.normalize())
  g.scale.set(grow ? 1 : Math.max(0.001, k), Math.max(0.001, grow ? len * k : len), grow ? 1 : Math.max(0.001, k))
}
const BondMesh = ({ o }: { o: number }) => (
  <>{(o === 1 ? [0] : o === 2 ? [-1, 1] : [-1.4, 0, 1.4]).map((k) => (
    <mesh key={k} position={[k * 0.075, 0.5, 0]}>
      <cylinderGeometry args={[o === 1 ? 0.07 : 0.045, o === 1 ? 0.07 : 0.045, 1, 16]} />
      <meshPhysicalMaterial color="#d6dbe6" metalness={0.6} roughness={0.25} clearcoat={1} />
    </mesh>
  ))}</>
)
const AtomMesh = ({ el, s = 1 }: { el: string; s?: number }) => (
  <>
    <sphereGeometry args={[rad(el) * s, 40, 40]} />
    <meshPhysicalMaterial color={EL[el]?.c ?? '#999'} emissive={EL[el]?.c ?? '#999'} emissiveIntensity={0} roughness={0.22} clearcoat={1} clearcoatRoughness={0.12} />
  </>
)

// ---------- How it takes shape: atoms gather, electrons pair into bonds, leftovers become lone pairs ----------
function ShapeStory({ mol, t0, onPhase }: { mol: Mol; t0: number; onPhase: (i: number) => void }) {
  const setPhase = usePhase(onPhase)
  const vs = mol.source === 'vsepr', n = mol.atoms.length
  const fin = useMemo(() => mol.atoms.map((a) => new THREE.Vector3(a.x, a.y, a.z)), [mol])
  const scat = useMemo(() => mol.atoms.map((_, i) => { const y = 1 - 2 * ((i + 0.5) / n), r = Math.sqrt(1 - y * y), a = i * 2.399; return new THREE.Vector3(Math.cos(a) * r * 2.8, y * 1.9, Math.sin(a) * r * 2.8) }), [mol, n])
  const arr = useMemo(() => mol.atoms.map((_, i) => (vs ? (i === 0 ? 0.12 : 0.36 + (i - 1) * (0.3 / Math.max(1, n - 1))) : 0.12 + i * (0.6 / n))), [mol, n, vs])
  const V = vs ? EL[mol.atoms[0].el]?.v ?? 0 : 0
  const lpDirs = useMemo(() => mol.lp.map((p) => new THREE.Vector3(...p).normalize()), [mol])
  type Dot = { kind: 'b' | 'l' | 's'; i: number; j: number; lig: boolean }
  const dots = useMemo(() => {
    const d: Dot[] = []
    if (!vs) return d
    mol.bonds.forEach((b, bi) => { for (let j = 0; j < b.o; j++) { d.push({ kind: 'b', i: bi, j, lig: false }); d.push({ kind: 'b', i: bi, j, lig: true }) } })
    const rem = V - mol.bonds.reduce((a, b) => a + b.o, 0)
    for (let j = 0; j < rem; j++) d.push({ kind: Math.floor(j / 2) < lpDirs.length ? 'l' : 's', i: Math.floor(j / 2), j: j % 2, lig: false })
    return d
  }, [mol, vs, V, lpDirs])
  const arc = useMemo(() => {
    if (!vs || n < 3) return null
    const a = fin[1].clone().normalize(), b = fin[2].clone().normalize()
    if (a.dot(b) < -0.98) return null
    const pts: [number, number, number][] = []
    for (let k = 0; k <= 24; k++) { const v = a.clone().lerp(b, k / 24).normalize().multiplyScalar(0.55); pts.push([v.x, v.y, v.z]) }
    return { pts, mid: a.clone().add(b).normalize().multiplyScalar(0.85) }
  }, [vs, n, fin])
  const atomR = useRef<(THREE.Mesh | null)[]>([]), bondR = useRef<(THREE.Group | null)[]>([]), dotR = useRef<(THREE.Mesh | null)[]>([]), lpR = useRef<(THREE.Group | null)[]>([]), arcR = useRef<THREE.Group>(null)
  const pos = useMemo(() => mol.atoms.map(() => new THREE.Vector3()), [mol])
  useFrame(() => {
    const T = (performance.now() - t0) / 1000, t = Math.min(1, T / DUR)
    setPhase(vs ? (t < 0.1 ? 0 : t < 0.22 ? 1 : t < 0.36 ? 2 : t < 0.68 ? 3 : t < 0.82 ? 4 : 5) : t < 0.12 ? 0 : t < 0.75 ? 1 : 2)
    mol.atoms.forEach((a, i) => {
      const drift = new THREE.Vector3(Math.sin(T * 0.9 + i) * 0.12, Math.cos(T * 0.7 + i * 2) * 0.12, Math.sin(T * 0.6 + i * 3) * 0.12)
      pos[i].copy(scat[i]).add(drift).lerp(fin[i], sm(seg(t, arr[i], arr[i] + 0.1)))
      const m = atomR.current[i]; if (!m) return
      m.position.copy(pos[i]); m.scale.setScalar(Math.max(0.001, back(seg(t, i * 0.008, 0.07 + i * 0.008))))
      if (vs && i === 0) (m.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.7 * Math.sin(Math.PI * seg(t, 0.1, 0.32))
      void a
    })
    mol.bonds.forEach((b, bi) => { const at = Math.max(arr[b.a], arr[b.b]); setBond(bondR.current[bi], pos[b.a], pos[b.b], sm(seg(t, at + 0.06, at + 0.14)), true) })
    dots.forEach((d, di) => {
      const m = dotR.current[di]; if (!m) return
      const oa = T * 2 + di * 2.1, orbit = new THREE.Vector3(Math.cos(oa) * 0.62, Math.sin(oa * 1.3) * 0.35, Math.sin(oa) * 0.62).add(pos[0])
      let p: THREE.Vector3, show: number
      if (d.kind === 'b') {
        const b = mol.bonds[d.i], lig = b.b, a0 = arr[lig] + 0.06
        const start = d.lig ? new THREE.Vector3(Math.cos(T * 3 + di) * 0.38, Math.sin(T * 3 + di) * 0.38, 0).add(pos[lig]) : orbit
        const dir = pos[lig].clone().sub(pos[0]).normalize()
        const target = pos[0].clone().lerp(pos[lig], 0.5).add(perpOf(dir).multiplyScalar(d.lig ? 0.08 : -0.08)).add(dir.multiplyScalar((d.j - (b.o - 1) / 2) * 0.16))
        p = start.lerp(target, sm(seg(t, a0, a0 + 0.07)))
        show = d.lig ? seg(t, arr[lig] - 0.02, arr[lig] + 0.03) : seg(t, 0.22, 0.3)
      } else {
        const dir = d.kind === 'l' ? lpDirs[d.i] : UP
        const target = dir.clone().multiplyScalar(0.7).add(perpOf(dir).multiplyScalar(d.j ? 0.08 : -0.08)).add(pos[0])
        p = orbit.lerp(target, sm(seg(t, 0.68, 0.78))); show = seg(t, 0.22, 0.3)
      }
      m.position.copy(p); m.scale.setScalar(Math.max(0.001, show))
    })
    lpR.current.forEach((g) => { if (g) g.scale.setScalar(Math.max(0.001, back(seg(t, 0.74, 0.84)))) })
    if (arcR.current) arcR.current.scale.setScalar(Math.max(0.001, sm(seg(t, 0.84, 0.92))))
  })
  return (
    <>
      {mol.atoms.map((a, i) => <mesh key={i} ref={(el) => { atomR.current[i] = el }}><AtomMesh el={a.el} /></mesh>)}
      {mol.bonds.map((b, i) => <group key={i} ref={(el) => { bondR.current[i] = el }}><BondMesh o={b.o} /></group>)}
      {dots.map((d, i) => <mesh key={i} ref={(el) => { dotR.current[i] = el }}><sphereGeometry args={[0.055, 12, 12]} /><meshBasicMaterial color={d.lig ? '#c9ff2e' : '#ffffff'} toneMapped={false} /></mesh>)}
      {lpDirs.map((d, i) => (
        <group key={i} ref={(el) => { lpR.current[i] = el }} position={[d.x * 0.7, d.y * 0.7, d.z * 0.7]} quaternion={new THREE.Quaternion().setFromUnitVectors(UP, d)}>
          <Shell r={0.36} col="#7fd4ff" a={0.7} scale={[0.75, 1.15, 0.75]} />
        </group>
      ))}
      {arc && <group ref={arcR}><Line points={arc.pts} color="#c9ff2e" lineWidth={2.5} /><AngleTag text={mol.angle} pos={arc.mid} /></group>}
    </>
  )
}

// ---------- How it is made: reactants meet, bonds break, the same atoms regroup into products ----------
type MolL = { f: string; atoms: { el: string; local: THREE.Vector3 }[]; bonds: { a: number; b: number; o: number }[] }
function species(list: [number, string][]): MolL[] {
  const out: MolL[] = []
  list.forEach(([c, f]) => {
    const m = buildLocal(parseFormula(f).counts, f); if (!m) return
    for (let k = 0; k < c; k++) out.push({ f, atoms: m.atoms.map((a) => ({ el: a.el, local: new THREE.Vector3(a.x, a.y, a.z).multiplyScalar(0.72) })), bonds: m.bonds })
  })
  return out
}
const column = (N: number, x: number) => Array.from({ length: N }, (_, i) => {
  const cols = N > 4 ? 2 : 1, col = i % cols, row = Math.floor(i / cols), rows = Math.ceil(N / cols)
  return new THREE.Vector3(x + (col - (cols - 1) / 2) * 1.5 * Math.sign(x || 1), ((rows - 1) / 2 - row) * 1.45, 0)
})
// the bond-angle label as a sprite drawn on a canvas (an Html portal crashed when the stage unmounted mid-render)
function AngleTag({ text, pos }: { text: string; pos: THREE.Vector3 }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128
    const x = c.getContext('2d')!; x.font = '700 64px Gabarito'
    const w = Math.min(500, x.measureText(text).width + 56)
    x.fillStyle = '#c9ff2e'; x.beginPath(); x.roundRect((512 - w) / 2, 14, w, 100, 50); x.fill()
    x.fillStyle = '#0b0d14'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 68)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
  }, [text])
  return <sprite position={pos} scale={[1.2, 0.3, 1]}><spriteMaterial map={tex} transparent depthTest={false} toneMapped={false} /></sprite>
}
function MakeStory({ make, t0, onPhase }: { make: Make; t0: number; onPhase: (i: number) => void }) {
  const setPhase = usePhase(onPhase)
  const plan = useMemo(() => {
    const R = species(make.r), P = species(make.p)
    const rC = column(R.length, -3.4), pExit = column(P.length, 3.2)
    const pRing = P.map((_, i) => (P.length === 1 ? new THREE.Vector3() : new THREE.Vector3(Math.cos((i / P.length) * 6.283) * 1.1, Math.sin((i / P.length) * 6.283) * 0.9, 0)))
    const G: { el: string; rm: number; rl: THREE.Vector3; pm: number; pl: THREE.Vector3 }[] = []
    R.forEach((m, mi) => m.atoms.forEach((a) => G.push({ el: a.el, rm: mi, rl: a.local, pm: -1, pl: new THREE.Vector3() })))
    const pIdx = P.map((m, pj) => m.atoms.map((a) => { const g = G.findIndex((x) => x.pm < 0 && x.el === a.el); if (g >= 0) { G[g].pm = pj; G[g].pl = a.local } return g }))
    const rB: [number, number, number][] = []; let off = 0
    R.forEach((m) => { m.bonds.forEach((b) => rB.push([off + b.a, off + b.b, b.o])); off += m.atoms.length })
    const pB: [number, number, number][] = []
    P.forEach((m, pj) => m.bonds.forEach((b) => { const a = pIdx[pj][b.a], c = pIdx[pj][b.b]; if (a >= 0 && c >= 0) pB.push([a, c, b.o]) }))
    return { G, rB, pB, rC, pExit, pRing, rStart: rC.map((c) => c.clone().add(new THREE.Vector3(-4.5, 0, 0))) }
  }, [make])
  const atomR = useRef<(THREE.Mesh | null)[]>([]), rBR = useRef<(THREE.Group | null)[]>([]), pBR = useRef<(THREE.Group | null)[]>([])
  const flash = useRef<THREE.Mesh>(null), cat = useRef<THREE.Group>(null), heat = useRef<THREE.PointLight>(null)
  const pos = useMemo(() => plan.G.map(() => new THREE.Vector3()), [plan])
  useFrame(() => {
    const T = (performance.now() - t0) / 1000, t = Math.min(1, T / DUR)
    setPhase(t < 0.22 ? 0 : t < 0.36 ? 1 : t < 0.48 ? 2 : t < 0.76 ? 3 : 4)
    plan.G.forEach((g, i) => {
      const rc = plan.rStart[g.rm].clone().lerp(plan.rC[g.rm], sm(seg(t, 0, 0.18))).lerp(plan.rC[g.rm].clone().multiplyScalar(0.22), sm(seg(t, 0.22, 0.36)))
      const at = rc.add(g.rl), dir = at.length() > 1e-3 ? at.clone().normalize() : X.clone()
      const shake = seg(t, 0.32, 0.46) * (1 - seg(t, 0.46, 0.52)) * 0.04
      const out = at.clone().add(dir.multiplyScalar(0.75 * sm(seg(t, 0.36, 0.48)))).add(new THREE.Vector3(Math.sin(T * 40 + i) * shake, Math.cos(T * 37 + i) * shake, 0))
      const pm = Math.max(0, g.pm), pt = plan.pRing[pm].clone().lerp(plan.pExit[pm], sm(seg(t, 0.78, 1))).add(g.pl)
      pos[i].copy(out).lerp(pt, sm(seg(t, 0.48, 0.74)))
      const m = atomR.current[i]; if (m) { m.position.copy(pos[i]); m.scale.setScalar(Math.max(0.001, sm(seg(t, 0, 0.06)))) }
    })
    plan.rB.forEach(([a, b], i) => setBond(rBR.current[i], pos[a], pos[b], 1 - sm(seg(t, 0.36, 0.44)), false))
    plan.pB.forEach(([a, b], i) => setBond(pBR.current[i], pos[a], pos[b], sm(seg(t, 0.6, 0.76)), true))
    if (flash.current) { const f = seg(t, 0.35, 0.47); flash.current.visible = f > 0 && f < 1; flash.current.scale.setScalar(0.2 + f * 4); (flash.current.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - f) }
    if (cat.current) { const v = make.cat ? sm(seg(t, 0.16, 0.26)) * (1 - sm(seg(t, 0.52, 0.62))) : 0; cat.current.visible = v > 0.01; cat.current.scale.setScalar(0.6 + 0.4 * v); cat.current.rotation.y = T * 0.4 }
    if (heat.current) heat.current.intensity = 40 * Math.sin(Math.PI * seg(t, 0.26, 0.52))
  })
  return (
    <>
      {plan.G.map((g, i) => <mesh key={i} ref={(el) => { atomR.current[i] = el }}><AtomMesh el={g.el} s={0.85} /></mesh>)}
      {plan.rB.map(([, , o], i) => <group key={'r' + i} ref={(el) => { rBR.current[i] = el }}><BondMesh o={o} /></group>)}
      {plan.pB.map(([, , o], i) => <group key={'p' + i} ref={(el) => { pBR.current[i] = el }}><BondMesh o={o} /></group>)}
      <mesh ref={flash} visible={false}><sphereGeometry args={[0.5, 32, 32]} /><meshBasicMaterial color="#ffffff" transparent opacity={0} depthWrite={false} toneMapped={false} /></mesh>
      <pointLight ref={heat} position={[0, 0, 1]} color="#ff9a3c" intensity={0} distance={8} />
      <group ref={cat} position={[0, -1.6, 0]} visible={false}>
        {[0.8, 1.5, 2.2].map((r) => <mesh key={r} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[r, r + 0.04, 6]} /><meshBasicMaterial color="#c9ff2e" transparent opacity={0.8} toneMapped={false} side={THREE.DoubleSide} /></mesh>)}
        <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.3, 6]} /><meshBasicMaterial color="#c9ff2e" transparent opacity={0.12} side={THREE.DoubleSide} /></mesh>
      </group>
    </>
  )
}

function Fit({ R, children }: { R: number; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (g.current) g.current.scale.setScalar(THREE.MathUtils.damp(g.current.scale.x, Math.min(1.3, 2.2 / R), 4, dt)) })
  return <group ref={g}>{children}</group>
}

type Res = { mol: Mol; shown: string; key: string; counts: Counts }
const eq = (l: [number, string][]) => l.map(([c, f]) => (c > 1 ? c : '') + f).join(' + ')

export default function Lab() {
  const [input, setInput] = useState('H2O')
  const [res, setRes] = useState<Res | null>(null)
  const [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const [mode, setMode] = useState<'view' | 'shape' | 'make'>('shape')
  // 3D view always shows PubChem's real conformer; the local VSEPR model is only the offline fallback
  const [pc, setPc] = useState<{ key: string; mol: Mol } | null>(null)
  useEffect(() => {
    if (!res || res.mol.source === 'pubchem' || pc?.key === res.key) return
    let live = true
    buildPubChem(res.key, res.counts, res.shown).then((mol) => { if (live) setPc({ key: res.key, mol }) }).catch(() => {})
    return () => { live = false }
  }, [res]) // eslint-disable-line react-hooks/exhaustive-deps
  const viewMol = res ? (res.mol.source === 'pubchem' ? res.mol : pc?.key === res.key ? pc.mol : res.mol) : null
  const [look, setLook] = useState<Look>('ball'), [surf, setSurf] = useState(false), [labels, setLabels] = useState(true)
  const [run, setRun] = useState(0), [phase, setPhase] = useState(0)
  const generate = async (raw: string) => {
    userBuilt.current = true
    setErr('')
    let parsed: { counts: Counts; clean: string }
    try { parsed = parseFormula(raw) } catch (e) { setErr((e as Error).message); return }
    const key = hill(parsed.counts), local = buildLocal(parsed.counts, parsed.clean)
    const done = (mol: Mol) => { setRes({ mol, shown: parsed.clean, key, counts: parsed.counts }); setMode('shape'); setRun((r) => r + 1); setPhase(0); note(520) }
    if (local) return done(local)
    setBusy(true)
    try { done(await buildPubChem(key, parsed.counts, parsed.clean)) }
    catch (e) { setErr(`${(e as Error).message}. Single-centre molecules like NH3 or SF6 build offline; bigger ones need the internet.`) }
    finally { setBusy(false) }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { generate('H2O').then(() => { userBuilt.current = false }) }, [])
  const t0 = useMemo(() => performance.now(), [run, mode]) // eslint-disable-line react-hooks/exhaustive-deps
  const make = res ? MAKE[res.key] : undefined, F = res ? FACTS[res.key] : undefined
  const caps: string[] = !res ? [] : mode === 'make' && make
    ? [eq(make.r), make.cond, 'Old bonds break', 'The same atoms regroup', eq(make.p)]
    : res.mol.source === 'vsepr'
      ? [Object.entries(res.counts).map(([e, n]) => `${n} ${e}`).join(' · '), `Centre: ${EL[res.mol.atoms[0].el].n.toLowerCase()}`, `${EL[res.mol.atoms[0].el].v} valence electrons`, `${res.mol.bonds.length} bond${res.mol.bonds.length === 1 ? '' : 's'}, one shared pair each`, res.mol.lp.length ? `${res.mol.lp.length} lone pair${res.mol.lp.length === 1 ? '' : 's'}` : 'No lone pairs', `${res.mol.hyb} · ${res.mol.geom.toLowerCase()} · ${res.mol.angle}`]
      : [`${res.mol.atoms.length} atoms`, `${res.mol.bonds.length} bonds form`, res.mol.name ? `${res.mol.name} · ${res.mol.hyb}` : res.mol.hyb]
  const stage = useRef<HTMLDivElement>(null), slot = useRef<DOMRect | null>(null)
  const [big, setBig] = useState(false)
  const userBuilt = useRef(false)
  const clipOf = (r: DOMRect) => `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 16px)`
  const expand = () => {
    const el = stage.current; if (!el || big) return
    slot.current = el.getBoundingClientRect(); setBig(true); document.body.style.overflow = 'hidden'
    el.closest('section')?.classList.add('lab-open')
    requestAnimationFrame(() => gsap.fromTo(el, { clipPath: clipOf(slot.current!) }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 0.75, ease: 'expo.inOut' }))
  }
  const collapse = () => {
    const el = stage.current; if (!el || !big) return
    const r = el.parentElement!.getBoundingClientRect()
    gsap.to(el, { clipPath: clipOf(r), duration: 0.6, ease: 'expo.inOut', onComplete: () => { setBig(false); document.body.style.overflow = ''; gsap.set(el, { clearProps: 'clipPath' }); el.closest('section')?.classList.remove('lab-open') } })
  }
  // the hero's Watch tool: replay how the molecule takes shape
  useEffect(() => {
    const w = () => { setMode('shape'); setPhase(0); setRun((r) => r + 1) }
    addEventListener('lab-watch', w); return () => removeEventListener('lab-watch', w)
  }, [])
  useEffect(() => {
    if (!big) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') collapse() }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  })
  useEffect(() => {
    if (mode !== 'shape' || !caps.length || phase < caps.length - 1) return
    const id = setTimeout(() => {
      setMode('view')
      // only take over the screen if the student built this molecule and is looking at the stage
      const r = stage.current?.getBoundingClientRect()
      if (userBuilt.current && r && r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5 && !document.querySelector('.mv')) expand()
    }, 2600)
    return () => clearTimeout(id)
  }, [mode, phase, caps.length])
  const R = res ? Math.max(0.8, ...res.mol.atoms.map((a) => Math.hypot(a.x, a.y, a.z) + rad(a.el))) : 1
  const M = res ? molarMass(res.counts) : 0

  return (
    <section id="lab" className="studio lab sec-grow">
      <small className="tag"><i className="bond" />Molecule Lab</small>
      <h2 className="mega sm rv">Build <em>any</em> molecule</h2>
      <p className="lead">Type a formula and watch it come together, electron by electron. Then switch to how it is made.</p>
      <form className="fx-form" onSubmit={(e) => { e.preventDefault(); generate(input) }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Try NH3, SF6, XeF4, C2H5OH" aria-label="Molecular formula" spellCheck={false} autoComplete="off" />
        <button className="btn" type="submit" disabled={busy}>{busy ? 'Building…' : 'Build it'}</button>
      </form>
      {err && <p className="fx-err">{err}</p>}
      <div className="fx-chips">{SUGGEST.map((f) => <button key={f} className="chip" onClick={() => { setInput(f); generate(f) }}><Fml f={f} /></button>)}</div>

      {res && (
        <div className="lab-grid">
          <div className="lab-slot"><div ref={stage} className={`panel canvas lab-stage ${big ? 'big' : ''}`} data-lenis-prevent>
            {big && <button className="chip on lab-close" onClick={collapse}>Close</button>}
            {mode === 'view' ? <Mol3D mol={viewMol!} look={look} surface={surf} labels={labels} /> : (
            <Canvas key={`${mode}-${run}`} camera={{ position: mode === 'make' ? [0, 0.6, 9] : [0, 1, 6.2], fov: 45 }} dpr={[1, 1.5]} gl={{ antialias: true }}>
              <ambientLight intensity={0.4} />
              <pointLight position={[4, 4, 4]} intensity={45} color="#fff1e0" />
              <Environment resolution={256}>
                <Lightformer form="rect" intensity={2.2} position={[3, 3, 3]} scale={[5, 5, 1]} color="#ffe6cf" />
                <Lightformer form="rect" intensity={1.6} position={[-4, 1, -2]} scale={[4, 4, 1]} color="#8fb4ff" />
              </Environment>
              {mode === 'make' && make
                ? <MakeStory make={make} t0={t0} onPhase={setPhase} />
                : <Fit R={R}><ShapeStory mol={res.mol} t0={t0} onPhase={setPhase} /></Fit>}
              <OrbitControls enablePan={false} enableZoom={false} autoRotate={mode === 'shape' && phase >= caps.length - 1} autoRotateSpeed={0.8} />
              <EffectComposer><Bloom intensity={0.45} luminanceThreshold={0.5} mipmapBlur /></EffectComposer>
            </Canvas>
            )}
            <div className="lab-tabs">
              <button className={`chip ${mode === 'view' ? 'on' : ''}`} onClick={() => { setMode('view'); expand() }}>3D structure</button>
              <button className={`chip ${mode === 'shape' ? 'on' : ''}`} onClick={() => { setMode('shape'); setPhase(0); setRun((r) => r + 1) }}>How it takes shape</button>
              <button className={`chip ${mode === 'make' ? 'on' : ''}`} disabled={!make} onClick={() => { setMode('make'); setPhase(0); setRun((r) => r + 1) }}>{make ? 'How it is made' : 'Making story: coming soon'}</button>
            </div>
            {mode === 'view' ? (
              <div className="lab-look">
                {([['ball', 'Ball & stick'], ['stick', 'Sticks'], ['space', 'Space-filling']] as const).map(([k, t]) => <button key={k} className={`chip ${look === k ? 'on' : ''}`} onClick={() => setLook(k)}>{t}</button>)}
                <button className={`chip ${surf ? 'on' : ''}`} onClick={() => setSurf(!surf)}>Surface</button>
                <button className={`chip ${labels ? 'on' : ''}`} onClick={() => setLabels(!labels)}>Labels</button>
                <span className="lab-credit">Rendered with 3Dmol.js</span>
              </div>
            ) : (<>
              <div className="lab-steps">{caps.map((c, i) => <span key={i} className={i === phase ? 'on' : i < phase ? 'done' : ''}><Fml f={c} /></span>)}</div>
              <div className="lab-cap" key={`${phase}-${run}-${mode}`}><Fml f={caps[phase] ?? ''} /></div>
              <button className="chip lab-replay" onClick={() => { setRun((r) => r + 1); setPhase(0) }}>Replay</button>
            </>)}
          </div>
          </div>
          <div className="side">
            <div className="panel"><h4>{F?.name ?? res.mol.name ?? 'Your molecule'}</h4>
              <p className="lab-big"><Fml f={res.shown} /></p>
              <div className="kv"><span>Shape</span><b>{res.mol.geom}</b><span>Hybridisation</span><b>{res.mol.hyb}</b><span>Bond angle</span><b>{res.mol.angle}</b><span>Molar mass</span><b>{M.toFixed(2)} g/mol</b></div>
            </div>
            <div className="panel"><h4>Elements</h4>
              {Object.entries(res.counts).map(([e, n]) => { const pc = (EL[e].m * n / M) * 100; return (
                <div className="elrow" key={e}><span className="elsym" style={{ background: EL[e].c }}>{e}</span><span>{EL[e].n} × {n}</span><span className="bar"><i style={{ width: pc + '%' }} /></span><b>{pc.toFixed(1)}%</b></div>
              ) })}
            </div>
            {F && <div className="panel"><h4>It also reacts</h4><ul className="rx">{F.reacts.slice(0, 3).map((x) => <li key={x}>{x}</li>)}</ul></div>}
          </div>
        </div>
      )}
    </section>
  )
}
