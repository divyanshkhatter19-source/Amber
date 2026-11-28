import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import * as THREE from 'three'
import { note } from './sound'

type V = [number, number, number]
type Fn = (x: number, y: number, z: number) => number
const R3 = Math.sqrt(3)

const PURE: Record<string, { f: Fn; label: string; nodes: string }> = {
  s: { f: () => 1, label: 's', nodes: 'Spherical · 0 nodal planes' },
  px: { f: (x) => x, label: 'pₓ', nodes: 'Dumbbell on x · 1 nodal plane (yz)' },
  py: { f: (_, y) => y, label: 'p_y', nodes: 'Dumbbell on y · 1 nodal plane (xz)' },
  pz: { f: (_, __, z) => z, label: 'p_z', nodes: 'Dumbbell on z · 1 nodal plane (xy)' },
  dxy: { f: (x, y) => R3 * x * y, label: 'd_xy', nodes: '4 lobes between axes · 2 nodal planes (xz, yz)' },
  dyz: { f: (_, y, z) => R3 * y * z, label: 'd_yz', nodes: '4 lobes between axes · 2 nodal planes (xy, xz)' },
  dzx: { f: (x, _, z) => R3 * x * z, label: 'd_zx', nodes: '4 lobes between axes · 2 nodal planes (xy, yz)' },
  dx2: { f: (x, y) => (R3 / 2) * (x * x - y * y), label: 'd_x²–y²', nodes: '4 lobes ALONG axes · 2 nodal planes bisecting x and y' },
  dz2: { f: (_, __, z) => (3 * z * z - 1) / 2, label: 'd_z²', nodes: '2 lobes on z + a ring (torus) · 2 nodal cones' },
}
const GROUPS: [string, string[]][] = [['s', ['s']], ['p', ['px', 'py', 'pz']], ['d', ['dxy', 'dyz', 'dzx', 'dx2', 'dz2']]]

const norm = (v: V): V => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l] }
const HY: Record<string, { n: number; axes: V[]; pure: string[]; left: string[]; ex: string; ang: string; s: string; cc: string; ch: string; bonds: string; why: string }> = {
  sp3: { n: 3, axes: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((a) => norm(a as V)), pure: ['s', 'px', 'py', 'pz'], left: [], ex: 'CH₄ · C₂H₆', ang: '109.5°', s: '25%', cc: '154 pm', ch: '109 pm', bonds: '4 σ', why: '1 s + 3 p → four equivalent hybrids, pointing to the corners of a tetrahedron.' },
  sp2: { n: 2, axes: [[1, 0, 0], [-0.5, R3 / 2, 0], [-0.5, -R3 / 2, 0]], pure: ['s', 'px', 'py'], left: ['pz'], ex: 'C₂H₄ · BF₃', ang: '120°', s: '33%', cc: '134 pm (C=C)', ch: '108 pm', bonds: '3 σ + 1 π', why: '1 s + 2 p → three planar hybrids. The leftover p_z (cyan) stays perpendicular and makes the π bond by sideways overlap.' },
  sp: { n: 1, axes: [[0, 0, 1], [0, 0, -1]], pure: ['s', 'pz'], left: ['px', 'py'], ex: 'C₂H₂ · BeCl₂', ang: '180°', s: '50%', cc: '120 pm (C≡C)', ch: '106 pm', bonds: '2 σ + 2 π', why: '1 s + 1 p → two collinear hybrids. Two leftover p orbitals (cyan) form the two π bonds of a triple bond.' },
}

type Cloud = { pos: Float32Array; col: Float32Array }
function sample(f: Fn, fmax: number, n: number, tint?: [number, number, number], pw = 2): Cloud {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3)
  let k = 0, guard = 0
  while (k < n && guard++ < n * 400) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u)
    const x = s * Math.cos(a), y = s * Math.sin(a), z = u
    const v = f(x, y, z)
    if (Math.random() > Math.abs(v / fmax) ** pw) continue
    const r = 0.45 + 1.5 * Math.pow(Math.random(), 0.6)
    pos.set([x * r, y * r, z * r], k * 3)
    const c = tint ?? (v >= 0 ? [0.78, 1, 0] : [1, 0.17, 0.84])
    col.set(c, k * 3)
    k++
  }
  return { pos, col }
}
function fmaxOf(f: Fn) { let m = 0; for (let i = 0; i < 4000; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, s = Math.sqrt(1 - u * u); m = Math.max(m, Math.abs(f(s * Math.cos(a), s * Math.sin(a), u))) } return m }
const pureCloud = (id: string, n = 5000, tint?: [number, number, number]) => sample(PURE[id].f, fmaxOf(PURE[id].f), n, tint)
const hybCloud = (n: number, ax: V, cnt = 3000) => {
  const a = Math.sqrt(1 / (1 + n)), b = Math.sqrt((3 * n) / (1 + n))
  return sample((x, y, z) => a + b * (x * ax[0] + y * ax[1] + z * ax[2]), a + b, cnt, undefined, 14)
}

function Pts({ c, o, size = 0.032 }: { c: Cloud; o: number; size?: number }) {
  return (
    <points visible={o > 0.01}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[c.pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[c.col, 3]} />
      </bufferGeometry>
      <pointsMaterial size={size} vertexColors transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  )
}

// One persistent cloud for the orbital zoo: switching orbitals morphs every point from the old shape
// to the new one (with a soft outward breath mid-way), points shimmer at rest, and a tap sends a ripple.
function Morph({ c, kick }: { c: Cloud; kick: number }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(c.pos), 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c.col), 3))
    return g
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const st = useRef({ from: new Float32Array(c.pos), fromC: new Float32Array(c.col), to: c, t: 1, rip: 0 })
  useEffect(() => {
    const o = st.current
    o.from.set(geo.attributes.position.array as Float32Array); o.fromC.set(geo.attributes.color.array as Float32Array); o.to = c; o.t = 0
  }, [c, geo])
  useEffect(() => { if (kick) st.current.rip = 1 }, [kick])
  useFrame((s, dt) => {
    const o = st.current, T = s.clock.elapsedTime
    o.t = Math.min(1, o.t + dt / 0.9); o.rip = Math.max(0, o.rip - dt * 1.6)
    const e = o.t < 0.5 ? 4 * o.t ** 3 : 1 - (-2 * o.t + 2) ** 3 / 2, puff = Math.sin(Math.PI * o.t) * 0.22
    const p = geo.attributes.position.array as Float32Array, cc = geo.attributes.color.array as Float32Array
    const to = o.to.pos, toC = o.to.col
    for (let i = 0; i < p.length; i += 3) {
      const x = o.from[i] + (to[i] - o.from[i]) * e, y = o.from[i + 1] + (to[i + 1] - o.from[i + 1]) * e, z = o.from[i + 2] + (to[i + 2] - o.from[i + 2]) * e
      const r = Math.hypot(x, y, z), k = 1 + puff + o.rip * 0.18 * Math.sin(r * 6 - (1 - o.rip) * 14) + Math.sin(T * 2 + i * 0.37) * 0.012
      p[i] = x * k; p[i + 1] = y * k; p[i + 2] = z * k
      cc[i] = o.fromC[i] + (toC[i] - o.fromC[i]) * e; cc[i + 1] = o.fromC[i + 1] + (toC[i + 1] - o.fromC[i + 1]) * e; cc[i + 2] = o.fromC[i + 2] + (toC[i + 2] - o.fromC[i + 2]) * e
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true
  })
  return <points geometry={geo} frustumCulled={false}><pointsMaterial size={0.034} vertexColors transparent opacity={0.92} depthWrite={false} blending={THREE.AdditiveBlending} /></points>
}

function Spin({ children }: { children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useFrame((s, dt) => { if (g.current) { g.current.rotation.y += dt * 0.25; g.current.rotation.x = Math.sin(s.clock.elapsedTime * 0.5) * 0.08 } })
  return <group rotation={[0.95, 0, 0]} scale={0.75}><group ref={g}>{children}</group></group>
}

function Scene({ mode, orb, hyb, m, kick }: { mode: 'orb' | 'hyb'; orb: string; hyb: string; m: number; kick: number }) {
  const one = useMemo(() => pureCloud(orb), [orb])
  const H = HY[hyb]
  const hybs = useMemo(() => H.axes.map((ax) => hybCloud(H.n, ax)), [hyb])
  const pures = useMemo(() => H.pure.map((id) => pureCloud(id, 2500)), [hyb])
  const left = useMemo(() => H.left.map((id) => sample(PURE[id].f, fmaxOf(PURE[id].f), 3000, [0, 0.9, 1], 8)), [hyb])
  return (
    <Spin>
      <mesh><sphereGeometry args={[0.12, 24, 24]} /><meshBasicMaterial color="#fff" /></mesh>
      {mode === 'orb' ? <Morph c={one} kick={kick} /> : (
        <>
          {pures.map((c, i) => <Pts key={'p' + hyb + i} c={c} o={(1 - m) * 0.9} />)}
          {hybs.map((c, i) => <Pts key={'h' + hyb + i} c={c} o={m * 0.95} />)}
          {left.map((c, i) => <Pts key={'l' + hyb + i} c={c} o={0.85} />)}
        </>
      )}
    </Spin>
  )
}

function Ladder({ hyb, m }: { hyb: string; m: number }) {
  const H = HY[hyb]
  const k = H.pure.length
  const lines: React.ReactElement[] = [<g key="s"><line x1="40" x2="90" y1={100 + (60 - 100) * m} y2={100 + (60 - 100) * m} stroke="#c6ff00" strokeWidth="4" /><text x="4" y={104 + (60 - 100) * m} fill="#fff9" fontSize="12">2s</text></g>]
  H.pure.slice(1).forEach((id, i) => {
    const y = 30 + (60 - 30) * m
    lines.push(<g key={id}><line x1={100 + i * 56} x2={146 + i * 56} y1={y} y2={y} stroke="#ff2bd6" strokeWidth="4" /><text x={108 + i * 56} y={y - 6} fill="#fff9" fontSize="12">{m > 0.9 ? `sp${H.n > 1 ? H.n : ''}` : PURE[id].label}</text></g>)
  })
  if (H.pure.length > 1 && m > 0.9) lines.push(<text key="h" x="40" y="14" fill="#c6ff00" fontSize="12">{k} equal-energy hybrids</text>)
  H.left.forEach((id, i) => lines.push(<g key={id}><line x1={230 + i * 56} x2={276 + i * 56} y1="30" y2="30" stroke="#00e5ff" strokeWidth="4" /><text x={236 + i * 56} y="24" fill="#00e5ff" fontSize="12">{PURE[id].label}</text></g>))
  return <svg viewBox="0 0 340 120" width="100%">{lines}</svg>
}

export default function Orbitals() {
  const [mode, setMode] = useState<'orb' | 'hyb'>('orb')
  const [orb, setOrb] = useState('px')
  const [hyb, setHyb] = useState('sp3')
  const [m, setM] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [auto, setAuto] = useState(false)
  const [kick, setKick] = useState(0)
  useEffect(() => {
    if (!auto) return
    let raf = 0, last = performance.now(), v = 0, k = -1
    const loop = (now: number) => {
      v = Math.min(1, v + (now - last) / 2800); last = now; setM(v)
      const q = Math.floor(v * 16); if (q !== k) { k = q; note(220 + v * 660) }
      if (v >= 1) return setAuto(false)
      raf = requestAnimationFrame(loop)
    }
    setM(0); raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [auto])
  const H = HY[hyb]
  const QS = ['sp³ (25% s)', 'sp² (33% s)', 'sp (50% s)']

  return (
    <section id="orbitals" className="studio">
      <small className="tag"><i className="bond" />Module 04 · Orbital Forge</small>
      <h2 className="mega sm rv">Forge the<br /><em>orbitals</em></h2>
      <p className="lead">Every dot is a place an electron is likely to be. Lime = positive phase, pink = negative. Drag to rotate, scroll to fly into the cloud.</p>

      <div className="ctl">
        <div>
          <button className={`chip ${mode === 'orb' ? 'on' : ''}`} onClick={() => setMode('orb')}>Orbital zoo</button>
          <button className={`chip ${mode === 'hyb' ? 'on' : ''}`} onClick={() => { setMode('hyb'); note(520) }}>Hybridisation</button>
        </div>
      </div>

      {mode === 'orb' ? (
        <div className="ctl"><div>{GROUPS.map(([, ids]) => ids.map((id) => <button key={id} className={`chip ${orb === id ? 'on' : ''}`} onClick={() => { setOrb(id); note(260 + ids.length * 60 + ids.indexOf(id) * 40) }}>{PURE[id].label}</button>))}</div></div>
      ) : (
        <div className="ctl"><div>{Object.keys(HY).map((k) => <button key={k} className={`chip ${hyb === k ? 'on' : ''}`} onClick={() => { setHyb(k); setM(0); setPick(null); note(300 + HY[k].n * 120) }}>{k.replace('sp3', 'sp³').replace('sp2', 'sp²')}</button>)}</div></div>
      )}

      <div className="stage-grid">
        <div className="panel canvas" onPointerDown={() => { setKick((k) => k + 1); note(380 + Math.random() * 200) }}>
          <Canvas camera={{ position: [0, 1.5, 5.2], fov: 45 }} dpr={[1, 1.5]}>
            <Scene mode={mode} orb={orb} hyb={hyb} m={m} kick={kick} />
            <OrbitControls enablePan={false} enableDamping minDistance={0.7} maxDistance={9} />
            <EffectComposer><Bloom intensity={0.7} luminanceThreshold={0.15} mipmapBlur /></EffectComposer>
          </Canvas>
        </div>
        <div className="side">
          {mode === 'orb' ? (
            <div className="panel"><h4>{PURE[orb].label} orbital</h4><p>{PURE[orb].nodes}</p>
              <div className="kv"><span>Subshell</span><b>{orb[0] === 'd' ? 'd (l = 2)' : orb[0] === 'p' ? 'p (l = 1)' : 's (l = 0)'}</b>
                <span>Orbitals in subshell</span><b>{orb[0] === 'd' ? 5 : orb[0] === 'p' ? 3 : 1}</b>
                <span>Angular nodes</span><b>{orb[0] === 'd' ? 2 : orb[0] === 'p' ? 1 : 0} (= l)</b></div>
              <p className="dim">Shapes show the angular part; radial nodes are not drawn.</p></div>
          ) : (
            <>
              <div className="panel"><h4>Mix them</h4>
                <div className="player"><span>Pure</span><input type="range" min="0" max="1" step="0.01" value={m} onChange={(e) => setM(+e.target.value)} /><span>Hybrid</span></div>
                <button className="chip" style={{ justifySelf: 'start' }} onClick={() => setAuto(true)} disabled={auto}>Play hybridisation</button>
                <Ladder hyb={hyb} m={m} />
                <p>{H.why}</p></div>
              <div className="panel"><h4>What it means</h4>
                <div className="kv"><span>Example</span><b>{H.ex}</b><span>Bond angle</span><b>{H.ang}</b><span>s-character</span><b>{H.s}</b>
                  <span>C–C length</span><b>{H.cc}</b><span>C–H length</span><b>{H.ch}</b><span>Bonds on C</span><b>{H.bonds}</b></div>
                <p className="dim">More s-character → electrons held closer to the nucleus → shorter, stronger bonds, higher electronegativity, more acidic C–H.</p></div>
              <div className="panel"><h4>Predict</h4><p>Which carbon has the MOST acidic C–H bond?</p>
                {QS.map((o, i) => <button key={o} className={`opt ${pick !== null ? (i === 2 ? 'good' : i === pick ? 'bad' : '') : ''}`} onClick={() => pick === null && setPick(i)}>{o}</button>)}
                {pick !== null && <p className="ex">{pick === 2 ? '✓ ' : '✗ '}sp carbon (alkyne) is the most electronegative because of 50% s-character, so it stabilises the conjugate base best.</p>}</div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
