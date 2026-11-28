import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Trail, Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import * as THREE from 'three'
import { note } from './sound'
import { cur as ptr } from './pointer'

const L = 1.3
const COUNTS = [700, 220, 220, 260, 260, 520, 520] // O, H1, H2, bond1, bond2, lone pair 1, lone pair 2
const SIG: [number, number, number][] = [[0.42, 0.42, 0.42], [0.2, 0.2, 0.2], [0.2, 0.2, 0.2], [0.26, 0.26, 0.26], [0.26, 0.26, 0.26], [0.3, 0.45, 0.3], [0.3, 0.45, 0.3]]
const COL: [number, number, number][] = [[0.85, 0.9, 1], [0.85, 0.9, 1], [0.85, 0.9, 1], [0.8, 0.9, 1], [0.8, 0.9, 1], [0.55, 0.85, 1], [0.55, 0.85, 1]]
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))

const VERT = /* glsl */ `
attribute float aBlob; attribute vec3 aOff; attribute vec4 aSeed;
uniform vec3 uC[7]; uniform vec3 uSig[7]; uniform vec3 uCol[7];
uniform float uTime, uLP, uPix;
varying vec3 vCol; varying float vA;
void main(){
  int b = int(aBlob + 0.5);
  vec3 p = aOff * uSig[b];
  float w = uTime * (0.35 + aSeed.x * 1.3) * (aSeed.y > 0.5 ? 1.0 : -1.0);
  float cs = cos(w), sn = sin(w);
  p = vec3(p.x*cs - p.z*sn, p.y, p.x*sn + p.z*cs);
  p *= 1.0 + 0.08 * sin(uTime * 1.5 + aSeed.z * 6.2832);
  vec3 pos = uC[b] + p;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  float lp = b >= 5 ? uLP : 1.0;
  gl_PointSize = min(uPix * (0.6 + aSeed.w * 1.2) * lp / -mv.z, 22.0);
  vCol = uCol[b];
  vA = lp * (0.08 + 0.22 * aSeed.w);
  gl_Position = projectionMatrix * mv;
}`
const FRAG = /* glsl */ `
varying vec3 vCol; varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  gl_FragColor = vec4(vCol, smoothstep(0.5, 0.0, d) * vA);
}`

export function Cloud({ cur, lpOn }: { cur: React.MutableRefObject<number>; lpOn: boolean }) {
  const lp = useRef(1)
  const { geo, uniforms } = useMemo(() => {
    const total = COUNTS.reduce((a, b) => a + b, 0)
    const blob = new Float32Array(total), off = new Float32Array(total * 3), seed = new Float32Array(total * 4), pos = new Float32Array(total * 3)
    const g = () => Math.sqrt(-2 * Math.log(Math.random() || 1e-6)) * Math.cos(6.2832 * Math.random())
    let k = 0
    COUNTS.forEach((n, b) => { for (let i = 0; i < n; i++, k++) { blob[k] = b; off.set([g(), g(), g()], k * 3); seed.set([Math.random(), Math.random(), Math.random(), Math.random()], k * 4) } })
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aBlob', new THREE.BufferAttribute(blob, 1))
    geo.setAttribute('aOff', new THREE.BufferAttribute(off, 3))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4))
    const uniforms = {
      uC: { value: Array.from({ length: 7 }, () => new THREE.Vector3()) },
      uSig: { value: SIG.map((s) => new THREE.Vector3(...s)) },
      uCol: { value: COL.map((c) => new THREE.Vector3(...c)) },
      uTime: { value: 0 }, uLP: { value: 1 }, uPix: { value: 60 },
    }
    return { geo, uniforms }
  }, [])

  useFrame((s, dt) => {
    const C = uniforms.uC.value, a = THREE.MathUtils.degToRad(cur.current) / 2, sx = Math.sin(a) * L, cy = Math.cos(a) * L
    C[0].set(0, 0, 0); C[1].set(sx, cy, 0); C[2].set(-sx, cy, 0); C[3].set(sx / 2, cy / 2, 0); C[4].set(-sx / 2, cy / 2, 0); C[5].set(0, -0.75, 0.85); C[6].set(0, -0.75, -0.85)
    lp.current = THREE.MathUtils.damp(lp.current, lpOn ? 1 : 0, 4, dt)
    uniforms.uLP.value = lp.current
    uniforms.uTime.value = s.clock.elapsedTime
    uniforms.uPix.value = (0.026 * s.size.height * s.gl.getPixelRatio()) / 0.828
  })
  return (
    <points geometry={geo} frustumCulled={false}>
      <shaderMaterial uniforms={uniforms} vertexShader={VERT} fragmentShader={FRAG} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  )
}

function Ball({ r, color, f }: { r: number; color: string; f: number }) {
  const m = useRef<THREE.Mesh>(null)
  const hov = useRef(false), bump = useRef(0)
  useFrame((_, dt) => {
    bump.current = Math.max(0, bump.current - dt * 2.2)
    const t = 1 + (hov.current ? 0.1 : 0) + bump.current * 0.28 * Math.sin(bump.current * 11)
    m.current!.scale.setScalar(THREE.MathUtils.damp(m.current!.scale.x, t, 10, dt))
  })
  return (
    <mesh ref={m}
      onPointerOver={(e) => { e.stopPropagation(); hov.current = true; document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { hov.current = false; document.body.style.cursor = '' }}
      onClick={(e) => { e.stopPropagation(); bump.current = 1; note(f) }}>
      <sphereGeometry args={[r, 96, 96]} />
      <meshPhysicalMaterial color={color} roughness={0.22} clearcoat={1} clearcoatRoughness={0.12} iridescence={0.5} iridescenceIOR={1.3} sheen={1} sheenColor={color} />
    </mesh>
  )
}

function Electron({ i }: { i: number }) {
  const r = useRef<THREE.Mesh>(null)
  const p = useMemo(() => ({ R: 1.0 + (i % 4) * 0.32, sp: (0.5 + (i % 3) * 0.22) * (i % 2 ? 1 : -1), tilt: i * 0.9, ph: i * 1.1 }), [i])
  useFrame(() => {
    const a = p.ph + (performance.now() / 1000) * p.sp, x = Math.cos(a) * p.R, z = Math.sin(a) * p.R
    r.current!.position.set(x, -z * Math.sin(p.tilt), z * Math.cos(p.tilt))
  })
  return (
    <Trail width={0.22} length={3.5} color="#bfe0ff" attenuation={(t) => t * t}>
      <mesh ref={r}><sphereGeometry args={[0.05, 16, 16]} /><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>
    </Trail>
  )
}

export function Molecule({ angle, lonePairs, spin }: { angle: number; lonePairs: boolean; spin: boolean }) {
  const cur = useRef(angle)
  const g = useRef<THREE.Group>(null), h1 = useRef<THREE.Group>(null), h2 = useRef<THREE.Group>(null), b1 = useRef<THREE.Group>(null), b2 = useRef<THREE.Group>(null)
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), [])
  useFrame((_, dt) => {
    cur.current = THREE.MathUtils.damp(cur.current, angle, 4, dt)
    const a = THREE.MathUtils.degToRad(cur.current) / 2
    const p1 = new THREE.Vector3(Math.sin(a) * L, Math.cos(a) * L, 0), p2 = new THREE.Vector3(-Math.sin(a) * L, Math.cos(a) * L, 0)
    h1.current!.position.copy(p1); h2.current!.position.copy(p2)
    for (const [ref, p] of [[b1, p1], [b2, p2]] as const) {
      const r = ref.current!
      r.position.copy(p).multiplyScalar(0.5); r.quaternion.setFromUnitVectors(up, p.clone().normalize()); r.scale.set(1, p.length(), 1)
    }
    if (spin && g.current) g.current.rotation.y = (performance.now() / 1000) * 0.12
  })
  return (
    <group ref={g}>
      <Ball r={0.55} color="#e0604f" f={330} />
      <Shell r={0.84} col="#ffb4a6" a={0.38} />
      {[h1, h2].map((r, i) => <group ref={r} key={i}><Ball r={0.32} color="#f2f4f8" f={520} /><Shell r={0.5} col="#cfe2ff" a={0.32} /></group>)}
      {[b1, b2].map((r, i) => (
        <group ref={r} key={i}><mesh><cylinderGeometry args={[0.07, 0.07, 1, 24]} /><meshPhysicalMaterial color="#cfd4dc" metalness={0.7} roughness={0.2} clearcoat={1} /></mesh></group>
      ))}
      {[1, -1].map((s) => (
        <Shell key={s} r={0.55} col="#7fd4ff" a={0.55} position={[0, -0.75, s * 0.85]} scale={[0.62, 0.95, 0.62]} visible={lonePairs} />
      ))}
      {Array.from({ length: 7 }, (_, i) => <Electron key={i} i={i} />)}
    </group>
  )
}

function Rig({ fly, hero }: { fly: React.MutableRefObject<number>; hero: boolean }) {
  const tgt = useMemo(() => new THREE.Vector3(), [])
  useFrame((s, dt) => {
    if (!hero) return
    const t = performance.now() / 1000, f = fly.current, e = f * f * (3 - 2 * f)
    const px = ptr.on ? (ptr.tx / innerWidth) * 2 - 1 : 0, py = ptr.on ? -((ptr.ty / innerHeight) * 2 - 1) : 0
    const dist = THREE.MathUtils.lerp(6.4, 1.15, e) + 0.2 * Math.sin(t * 0.4) * (1 - e)
    const az = t * 0.1 + px * 0.5 + e * 3.4, el = 0.22 + py * 0.2 - e * 0.15
    tgt.set(dist * Math.sin(az) * Math.cos(el), dist * Math.sin(el), dist * Math.cos(az) * Math.cos(el))
    s.camera.position.lerp(tgt, 1 - Math.exp(-dt * 4))
    s.camera.lookAt(0, -0.2, 0)
  })
  return null
}

export default function Water({ angle, lonePairs, mode = 'story', fly, prog }: { angle: number; lonePairs: boolean; mode?: 'hero' | 'story'; fly?: React.MutableRefObject<number>; prog?: React.MutableRefObject<number> }) {
  const own = useRef(0), own2 = useRef(0), hero = mode === 'hero'
  return (
    <Canvas camera={{ position: hero ? [0, 1.2, 6.4] : [0, 0.4, 5.2], fov: 45, near: 0.05 }} dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: 'high-performance' }}>
      <ambientLight intensity={0.35} />
      <pointLight position={[4, 4, 4]} intensity={45} color="#fff1e0" />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.2} position={[3, 3, 3]} scale={[5, 5, 1]} color="#ffe6cf" />
        <Lightformer form="rect" intensity={1.6} position={[-4, 1, -2]} scale={[4, 4, 1]} color="#8fb4ff" />
        <Lightformer form="rect" intensity={1} position={[0, -4, 2]} scale={[6, 2, 1]} color="#ffffff" />
      </Environment>
      <Rig fly={fly ?? own} hero={hero} />
      {hero
        ? <HeroOffset fly={fly ?? own} hero={hero}><Molecule angle={angle} lonePairs={lonePairs} spin /></HeroOffset>
        : <StoryMove prog={prog ?? own2}><Molecule angle={angle} lonePairs={lonePairs} spin={false} /><Ghost prog={prog ?? own2} /></StoryMove>}
      <EffectComposer>
        <Bloom intensity={0.3} luminanceThreshold={0.55} mipmapBlur />
      </EffectComposer>
    </Canvas>
  )
}

// shifts the molecule to the right of the headline until the camera dives in
function HeroOffset({ fly, hero, children }: { fly: React.MutableRefObject<number>; hero: boolean; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useFrame((s, dt) => {
    if (!g.current) return
    const e = clamp(fly.current)
    const tx = hero && s.size.width > 900 ? 1.6 * (1 - e * e) : 0, ty = hero && s.size.width <= 900 ? -0.9 * (1 - e) : 0
    g.current.position.x = THREE.MathUtils.damp(g.current.position.x, tx, 4, dt)
    g.current.position.y = THREE.MathUtils.damp(g.current.position.y, ty, 4, dt)
  })
  return <group ref={g}>{children}</group>
}

// Bond Theatre choreography: the molecule crosses the screen opposite the text of each step.
const sm = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x) }
const KF = [
  { p: 0, x: -1.8, y: 0, s: 1, ry: 0.6, rx: 0.25 },
  { p: 0.5, x: 1.7, y: -0.1, s: 1.3, ry: Math.PI + 0.5, rx: -0.12 },
  { p: 1, x: -1.9, y: 0.15, s: 0.95, ry: 0, rx: 0 },
]
function StoryMove({ prog, children }: { prog: React.MutableRefObject<number>; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useFrame((s, dt) => {
    if (!g.current) return
    const p = clamp(prog.current), i = p < 0.5 ? 0 : 1, a = KF[i], b = KF[i + 1], t = sm((p - a.p) / (b.p - a.p))
    const L = (u: number, v: number) => u + (v - u) * t, mob = s.size.width < 900, T = s.clock.elapsedTime, D = THREE.MathUtils.damp
    const o = g.current
    o.position.x = D(o.position.x, mob ? 0 : L(a.x, b.x), 4, dt)
    o.position.y = D(o.position.y, L(a.y, b.y) + Math.sin(T * 0.8) * 0.06, 4, dt)
    o.scale.setScalar(D(o.scale.x, L(a.s, b.s) * (mob ? 0.8 : 1), 4, dt))
    o.rotation.y = D(o.rotation.y, L(a.ry, b.ry) + s.pointer.x * 0.35 + Math.sin(T * 0.4) * 0.1, 3, dt)
    o.rotation.x = D(o.rotation.x, L(a.rx, b.rx) - s.pointer.y * 0.2, 3, dt)
  })
  return <group ref={g}>{children}</group>
}
// Faint hydrogens where they would sit at a perfect 109.5 degrees; they fade once the lone pairs explain the real angle.
export function Ghost({ prog }: { prog: React.MutableRefObject<number> }) {
  const g = useRef<THREE.Group>(null)
  const a = (109.5 * Math.PI) / 360
  useFrame(() => {
    if (!g.current) return
    const o = 1 - sm((prog.current - 0.22) / 0.18)
    g.current.visible = o > 0.01
    g.current.children.forEach((c) => { ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = o * 0.5 })
  })
  return (
    <group ref={g}>
      {[1, -1].map((k) => (
        <mesh key={k} position={[k * Math.sin(a) * 1.3, Math.cos(a) * 1.3, 0]}>
          <sphereGeometry args={[0.32, 20, 20]} /><meshBasicMaterial color="#c9ff2e" wireframe transparent opacity={0.5} />
        </mesh>
      ))}
    </group>
  )
}

// Soft electron-density shell: bright at the silhouette, clear in the middle, gently breathing.
const SV = `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`
const SF = `uniform vec3 uCol; uniform float uA; varying vec3 vN; varying vec3 vV; void main(){ float d = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0); float f = pow(max(1.0 - d, 0.0), 2.2); gl_FragColor = vec4(uCol * f * uA, f * uA); }`
export function Shell({ r, col, a, scale = [1, 1, 1], position = [0, 0, 0], visible = true }: { r: number; col: string; a: number; scale?: [number, number, number]; position?: [number, number, number]; visible?: boolean }) {
  const u = useMemo(() => ({ uCol: { value: new THREE.Color(col) }, uA: { value: a } }), [col, a])
  const m = useRef<THREE.Mesh>(null), ph = useMemo(() => r * 7.3, [r])
  useFrame(() => { if (m.current) { const k = 1 + Math.sin((performance.now() / 1000) * 1.6 + ph) * 0.04; m.current.scale.set(scale[0] * k, scale[1] * k, scale[2] * k) } })
  return (
    <mesh ref={m} position={position} visible={visible}>
      <sphereGeometry args={[r, 48, 48]} />
      <shaderMaterial uniforms={u} vertexShader={SV} fragmentShader={SF} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  )
}
