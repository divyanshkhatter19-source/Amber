import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import * as THREE from 'three'
import { Molecule, Ghost } from './Water'
import { cur } from './pointer'

// Scroll positions written by App on every scroll: where the hero dive, the story and the Lab stage are.
export const J = { hero: 0, storyIn: 0, story: 0, lab: 0, labX: 0, labY: 0, labH: 0, labBig: false }

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const sm = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x) }
const L = THREE.MathUtils.lerp
// one keyframe per Bond Theatre step, each on the side opposite that step's text
const KF = [
  { p: 0, x: -1.8, y: 0, s: 1, ry: 0.6, rx: 0.25 },
  { p: 1 / 3, x: 1.7, y: -0.1, s: 1.3, ry: Math.PI + 0.5, rx: -0.12 },
  { p: 2 / 3, x: -1.9, y: 0.15, s: 0.95, ry: 0, rx: 0 },
  { p: 1, x: 1.8, y: 0, s: 1.15, ry: -0.7, rx: 0.15 },
]
// shortest-way angle blend, so the spinning hero molecule doesn't unwind several turns on the way into the story
const angLerp = (a: number, b: number, t: number) => { const d = ((((b - a) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return a + d * t }

function Rig({ wrap, target, prog }: { wrap: React.RefObject<HTMLDivElement | null>; target: React.RefObject<THREE.Group | null>; prog: React.MutableRefObject<number> }) {
  const v = useMemo(() => ({ cam: new THREE.Vector3(), look: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), scratch: new THREE.PerspectiveCamera(45, 1, 0.05, 100), ray: new THREE.Vector3() }), [])
  const look = useRef(new THREE.Vector3(0, -0.2, 0))
  useFrame((st, dt) => {
    prog.current = J.story
    const t = performance.now() / 1000, W = st.size.width, H = st.size.height, wide = W > 900
    const px = cur.on ? (cur.tx / innerWidth) * 2 - 1 : 0, py = cur.on ? -((cur.ty / innerHeight) * 2 - 1) : 0
    const k = 1 - Math.exp(-dt * 6), cam = st.camera as THREE.PerspectiveCamera

    // leg 1, hero: molecule right of the headline, camera dives into the cloud as you scroll
    const e = sm(J.hero)
    const hr = L(6.4, 1.15, e) + 0.2 * Math.sin(t * 0.4) * (1 - e), hz = t * 0.1 + px * 0.5 + e * 3.4, hel = 0.22 + py * 0.2 - e * 0.15
    v.a.set(Math.sin(hz) * Math.cos(hel) * hr, Math.sin(hel) * hr, Math.cos(hz) * Math.cos(hel) * hr)
    const hero = { x: wide ? 1.6 * (1 - e * e) : 0, y: wide ? 0 : -0.9 * (1 - e), s: 1, ry: t * 0.12, rx: 0 }

    // leg 2, Bond Theatre: pull back out and cross the screen opposite each step's text
    const p = clamp(J.story), i = Math.min(KF.length - 2, Math.floor(p * (KF.length - 1))), A = KF[i], B = KF[i + 1], u = sm((p - A.p) / (B.p - A.p))
    const story = { x: wide ? L(A.x, B.x, u) : 0, y: L(A.y, B.y, u) + Math.sin(t * 0.8) * 0.06 + (wide ? 0 : 1.15), s: L(A.s, B.s, u) * (wide ? 1 : 0.72), ry: L(A.ry, B.ry, u) + px * 0.35 + Math.sin(t * 0.4) * 0.1, rx: L(A.rx, B.rx, u) - py * 0.2 }
    v.b.set(0, 0.4, 5.2)

    // leg 3, Molecule Lab: fly into the stage card, sized to fit it
    v.scratch.position.copy(v.b); v.scratch.aspect = W / H; v.scratch.lookAt(0, 0, 0); v.scratch.updateProjectionMatrix(); v.scratch.updateMatrixWorld()
    v.ray.set((J.labX / W) * 2 - 1, -((J.labY - 64) / H) * 2 + 1, 0.5).unproject(v.scratch).sub(v.scratch.position).normalize()
    const dist = -v.scratch.position.z / v.ray.z
    v.c.copy(v.scratch.position).addScaledVector(v.ray, dist)
    const worldH = 2 * 5.2 * Math.tan((45 * Math.PI) / 360), fit = ((0.26 * J.labH) / H) * worldH / 1.7
    const lab = { x: v.c.x, y: v.c.y, s: Math.max(0.2, fit), ry: t * 0.35, rx: 0.1 }

    // blend the legs
    const s = sm(J.storyIn), l = sm(J.lab)
    v.cam.copy(v.a).lerp(v.b, s)
    cam.position.lerp(v.cam, k)
    look.current.lerp(v.look.set(0, -0.2 * (1 - s), 0), k); cam.lookAt(look.current)
    if (Math.abs(cam.fov - 45) > 0.01) { cam.fov = 45; cam.updateProjectionMatrix() }
    const g = target.current
    if (g) {
      const mx = L(L(hero.x, story.x, s), lab.x, l), my = L(L(hero.y, story.y, s), lab.y, l), ms = L(L(hero.s, story.s, s), lab.s, l)
      g.position.x = L(g.position.x, mx, k); g.position.y = L(g.position.y, my, k); g.scale.setScalar(L(g.scale.x, ms, k))
      const ry = angLerp(angLerp(hero.ry, story.ry, s), lab.ry, l), rx = L(L(hero.rx, story.rx, s), lab.rx, l)
      g.rotation.y = angLerp(g.rotation.y, ry, k); g.rotation.x = L(g.rotation.x, rx, k)
    }
    // once it has landed in the Lab card, dissolve into the Lab's own model; rise above the page while landing
    if (wrap.current) {
      // gone by the time the stage's top edge is 60% up the screen, so it never ghosts over the Lab's own model
      const top = J.labY - J.labH / 2
      const o = J.labBig ? 0 : Math.min(1 - sm((J.lab - 0.2) / 0.35), J.labH > 0 ? 1 - sm((innerHeight * 0.95 - top) / (innerHeight * 0.35)) : 1)
      wrap.current.style.opacity = o.toFixed(3)
      const outer = wrap.current.parentElement; if (outer) outer.style.zIndex = '0'
    }
  })
  return null
}

export default function Journey({ angle, lp }: { angle: number; lp: boolean }) {
  const wrap = useRef<HTMLDivElement>(null)
  const prog = useRef(0)
  const target = useRef<THREE.Group>(null)
  return (
    <div className="journey"><div ref={wrap} className="journey-in">
      <Canvas camera={{ position: [0, 1.2, 6.4], fov: 45, near: 0.05 }} dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: 'high-performance' }}>
        <ambientLight intensity={0.35} />
        <pointLight position={[4, 4, 4]} intensity={45} color="#fff1e0" />
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={2.2} position={[3, 3, 3]} scale={[5, 5, 1]} color="#ffe6cf" />
          <Lightformer form="rect" intensity={1.6} position={[-4, 1, -2]} scale={[4, 4, 1]} color="#8fb4ff" />
          <Lightformer form="rect" intensity={1} position={[0, -4, 2]} scale={[6, 2, 1]} color="#ffffff" />
        </Environment>
        <Rig wrap={wrap} target={target} prog={prog} />
        <group ref={target}><Molecule angle={angle} lonePairs={lp} spin={false} /><Ghost prog={prog} /></group>
        <EffectComposer><Bloom intensity={0.3} luminanceThreshold={0.55} mipmapBlur /></EffectComposer>
      </Canvas>
    </div></div>
  )
}
