import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei'
import { EffectComposer, Bloom, Noise, Vignette, ChromaticAberration } from '@react-three/postprocessing'
import type { ChromaticAberrationEffect, BloomEffect, NoiseEffect, VignetteEffect } from 'postprocessing'
import * as THREE from 'three'
import gsap from 'gsap'
import { cur } from './pointer'
import { Molecule } from './Water'
import { unlock, introWhoosh, isMuted, glassCrack, glassShatter } from './sound'

/*
  The intro, as a surreal dream about chemistry class.
  A real, three-dimensional water molecule floats over a mirror sea, under an atom that hangs in the sky like a moon.
  Behind it hovers a page of glass. The page swallows the molecule and flattens it into a textbook diagram
  (three letters, two lines, "memorise!!"), and the jargon of the syllabus swirls around it. That is the problem.
  Then the page cracks and shatters, the molecule springs back into 3D, the dream drains away and leaves the site.
*/

type St = { swing: number; push: number; flat: number; ink: number; chaos: number; crack: number; burst: number; cam: number; world: number; out: number }
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const sm = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x) }
const L = THREE.MathUtils.lerp
const PW = 6, PH = 4.2, PY = 0.1, PZ = -0.6 // the glass textbook page
const SOL = 'Not your average|chemistry explainer.'
const JARGON = ['sp³', 'VSEPR', '104.5°', 'ΔG = ΔH − TΔS', 'SN2', 'PV = nRT', 'Kc', 'dsp²', 'Aufbau', 'σ and π', 'CFSE', 'pH = −log[H⁺]', 'Markovnikov', 'resonance']
const ELS: [string, number][] = [['H', 1], ['He', 2], ['Li', 3], ['Be', 4], ['B', 5], ['C', 6], ['N', 7], ['O', 8], ['F', 9], ['Ne', 10]]

// one clear glass for every floating object, and a frosted one for the page
let GLASS: THREE.MeshPhysicalMaterial | null = null, FROST: THREE.MeshPhysicalMaterial | null = null
const glass = () => (GLASS ??= new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, roughness: 0.02, thickness: 0.3, ior: 1.45, clearcoat: 1, clearcoatRoughness: 0.03, iridescence: 0.7, iridescenceIOR: 1.3, envMapIntensity: 1.6, specularIntensity: 1 }))
const frost = () => (FROST ??= new THREE.MeshPhysicalMaterial({ color: '#dfe8ff', transmission: 1, roughness: 0.36, thickness: 0.4, ior: 1.4, clearcoat: 1, clearcoatRoughness: 0.1, iridescence: 0.35, envMapIntensity: 1.1 }))

function makeTex(w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const x = c.getContext('2d')!, tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
  const paint = () => { x.clearRect(0, 0, w, h); draw(x, w, h); tex.needsUpdate = true }
  paint(); return { tex, paint }
}
function useTex(w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void) {
  const o = useMemo(() => makeTex(w, h, draw), []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.fonts.ready.then(o.paint) }, [o])
  return o.tex
}
function hand(x: CanvasRenderingContext2D, t: string, px: number, py: number, rot: number, size: number) {
  x.save(); x.translate(px, py); x.rotate(rot); x.font = `700 ${size}px Caveat`; x.fillText(t, 0, 0); x.restore()
}

// ---------- the page: a textbook spread drawn on glass, with the student's own scribbles ----------
const BODY = ['In H₂O, oxygen has two bond', 'pairs and two lone pairs.', 'Lone pair–lone pair repulsion', 'is the strongest, so ∠HOH', 'closes from 109.5° to 104.5°.', 'The molecule is bent.']
function drawPage(x: CanvasRenderingContext2D, w: number, h: number) {
  const ink = (a: number) => `rgba(243,246,255,${a})`, red = '#ff6b7d'
  x.strokeStyle = ink(0.3); x.lineWidth = 3; x.beginPath(); x.roundRect(28, 28, w - 56, h - 56, 26); x.stroke()
  x.fillStyle = ink(0.62); x.font = '600 34px Gabarito'; x.letterSpacing = '6px'; x.fillText('CHAPTER 4 · CHEMICAL BONDING AND MOLECULAR STRUCTURE', 110, 118); x.letterSpacing = '0px'
  x.fillStyle = ink(0.95); x.font = '900 100px Fraunces'; x.fillText('4.6  Why is water bent?', 110, 246)
  x.fillStyle = ink(0.25); x.fillRect(110, 288, w - 220, 3)
  x.fillStyle = ink(0.72); x.font = '500 38px Gabarito'
  BODY.forEach((t, i) => x.fillText(t, 110, 380 + i * 58))
  x.fillStyle = ink(0.15)
  for (let i = 0; i < 7; i++) { x.beginPath(); x.roundRect(110, 760 + i * 52, 360 + ((i * 97) % 130), 18, 9); x.fill() }
  x.fillStyle = ink(0.95); x.font = '900 84px Fraunces'; x.fillText('∠HOH = 104.5°', 1430, 500)
  x.fillStyle = ink(0.65); x.font = '500 42px Gabarito'; x.fillText('sp³ · bent · 2 lone pairs', 1440, 580)
  x.fillStyle = ink(0.15)
  for (let i = 0; i < 6; i++) { x.beginPath(); x.roundRect(1440, 820 + i * 52, 380 + ((i * 61) % 110), 18, 9); x.fill() }
  x.fillStyle = ink(0.85); x.font = '600 40px Gabarito'; x.fillText('Q. Why is ∠HOH smaller than the 109.5° in CH₄?   [2 marks]', 110, 1300)
  x.fillStyle = ink(0.4); x.font = '500 32px Gabarito'; x.fillText('112', w - 160, h - 70)
  // the textbook diagram the real molecule is pressed into: letters, two lines, an arc and a number
  const ox = 1024, oy = 751, hx = 350, hy = 271
  x.strokeStyle = ink(0.95); x.lineWidth = 9; x.beginPath(); x.moveTo(ox - hx, oy - hy); x.lineTo(ox, oy); x.lineTo(ox + hx, oy - hy); x.stroke()
  x.lineWidth = 4; x.strokeStyle = ink(0.7); x.beginPath(); x.arc(ox, oy, 132, -Math.PI / 2 - 0.912, -Math.PI / 2 + 0.912); x.stroke()
  x.textAlign = 'center'; x.textBaseline = 'middle'
  x.fillStyle = ink(0.9); x.font = '600 40px Gabarito'; x.fillText('104.5°', ox, oy - 172)
  const atom = (t: string, px: number, py: number, r: number) => { x.fillStyle = 'rgba(18,26,86,0.92)'; x.beginPath(); x.arc(px, py, r, 0, 6.283); x.fill(); x.strokeStyle = ink(0.95); x.lineWidth = 5; x.stroke(); x.fillStyle = ink(1); x.font = `900 ${Math.round(r * 1.1)}px Fraunces`; x.fillText(t, px, py + 4) }
  atom('O', ox, oy, 78); atom('H', ox - hx, oy - hy, 56); atom('H', ox + hx, oy - hy, 56)
  x.fillStyle = ink(0.95);
  [[-52, 104], [-26, 118], [26, 118], [52, 104]].forEach(([dx, dy]) => { x.beginPath(); x.arc(ox + dx, oy + dy, 9, 0, 6.283); x.fill() })
  x.textAlign = 'left'; x.textBaseline = 'alphabetic'
  // the scribbles
  x.strokeStyle = red; x.fillStyle = red; x.lineWidth = 5; x.lineCap = 'round'
  x.beginPath(); x.ellipse(1690, 472, 300, 80, -0.04, 0.25, Math.PI * 2 + 0.45); x.stroke()
  hand(x, 'memorise!!', 1500, 720, -0.07, 96)
  x.beginPath(); x.moveTo(1500, 745); x.lineTo(1840, 722); x.moveTo(1510, 765); x.lineTo(1800, 745); x.stroke()
  hand(x, 'why??', 1160, 360, 0.12, 84)
  x.beginPath(); x.moveTo(1190, 385); x.quadraticCurveTo(1150, 470, 1060, 560); x.stroke()
  x.beginPath(); x.moveTo(1060, 560); x.lineTo(1066, 528); x.moveTo(1060, 560); x.lineTo(1090, 548); x.stroke()
  hand(x, 'just mug it up', 1330, 1220, -0.05, 76)
}

function Crack({ S }: { S: St }) {
  const o = useMemo(() => {
    const w = 1024, h = 717, c = document.createElement('canvas'); c.width = w; c.height = h
    const x = c.getContext('2d')!, tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
    const cx = w / 2, cy = h / 2 + (PY / PH) * h // the molecule's centre, where the page gives way
    const rays = Array.from({ length: 17 }, (_, i) => {
      let a = (i / 17) * 6.283 + Math.random() * 0.3, px = cx, py = cy
      const pts: [number, number][] = [[px, py]], n = 7 + Math.floor(Math.random() * 4), step = 40 + Math.random() * 55
      for (let k = 0; k < n; k++) { a += (Math.random() - 0.5) * 0.5; px += Math.cos(a) * step; py += Math.sin(a) * step; pts.push([px, py]) }
      return pts
    })
    let last = -1
    const paint = (p: number) => {
      if (Math.abs(p - last) < 0.01) return
      last = p; x.clearRect(0, 0, w, h)
      x.strokeStyle = 'rgba(255,255,255,0.92)'; x.lineWidth = 2.2; x.lineJoin = 'round'; x.shadowColor = '#bfe0ff'; x.shadowBlur = 8
      for (const pts of rays) {
        const m = Math.max(1, Math.floor(p * (pts.length - 1)))
        x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k <= m; k++) x.lineTo(pts[k][0], pts[k][1]); x.stroke()
      }
      for (let ring = 1; ring <= 3; ring++) {
        if (p * 3.4 < ring) continue
        x.globalAlpha = 0.55; x.beginPath()
        rays.forEach((pts, i) => { const q = pts[Math.min(ring * 2, pts.length - 1)]; if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]) })
        x.closePath(); x.stroke(); x.globalAlpha = 1
      }
      x.fillStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.arc(cx, cy, 5 + 10 * p, 0, 6.283); x.fill()
      tex.needsUpdate = true
    }
    return { tex, paint }
  }, [])
  const m = useRef<THREE.Mesh>(null)
  useFrame(() => { if (S.crack > 0) o.paint(S.crack); if (m.current) m.current.visible = S.crack > 0.001 })
  return <mesh ref={m} position={[0, 0, 0.045]} visible={false}><planeGeometry args={[PW, PH]} /><meshBasicMaterial map={o.tex} transparent depthWrite={false} toneMapped={false} /></mesh>
}

// the page breaks into glass shards, each carrying its piece of the printed page, blown toward the viewer
function Shards({ S, tex }: { S: St; tex: THREE.Texture }) {
  const inkMat = useMemo(() => new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), [tex])
  const data = useMemo(() => {
    const nx = 9, ny = 6, V: THREE.Vector2[][] = []
    for (let j = 0; j <= ny; j++) {
      V[j] = []
      for (let i = 0; i <= nx; i++) {
        const edge = i === 0 || j === 0 || i === nx || j === ny
        V[j][i] = new THREE.Vector2(-PW / 2 + (i / nx) * PW + (edge ? 0 : (Math.random() - 0.5) * (PW / nx) * 0.7), -PH / 2 + (j / ny) * PH + (edge ? 0 : (Math.random() - 0.5) * (PH / ny) * 0.7))
      }
    }
    const tris: THREE.Vector2[][] = []
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = V[j][i], b = V[j][i + 1], c = V[j + 1][i + 1], d = V[j + 1][i]
      if ((i + j) % 2) tris.push([a, b, c], [a, c, d]); else tris.push([a, b, d], [b, c, d])
    }
    const imp = new THREE.Vector2(0, -PY)
    return tris.map((t) => {
      const c = new THREE.Vector2().add(t[0]).add(t[1]).add(t[2]).divideScalar(3), shape = new THREE.Shape(t)
      const g = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }); g.translate(-c.x, -c.y, -0.025)
      const f = new THREE.ShapeGeometry(shape), uv = f.attributes.uv as THREE.BufferAttribute, pos = f.attributes.position
      for (let k = 0; k < uv.count; k++) uv.setXY(k, pos.getX(k) / PW + 0.5, pos.getY(k) / PH + 0.5)
      f.translate(-c.x, -c.y, 0.032)
      const d = c.clone().sub(imp), r = d.length()
      const dir = new THREE.Vector3(d.x, d.y, 0).normalize().multiplyScalar(1.2 + Math.random() * 3 + (2.2 - Math.min(2.2, r)) * 1.2)
      dir.z = 2 + Math.random() * 6 * (1.4 - Math.min(1.2, r / 3))
      return { g, f, c, dir, ax: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), spin: 2 + Math.random() * 7 }
    })
  }, [])
  const grp = useRef<THREE.Group>(null), refs = useRef<(THREE.Group | null)[]>([])
  useFrame(() => {
    const b = S.burst
    if (grp.current) grp.current.visible = b > 0 && b < 0.999
    if (b <= 0) return
    data.forEach((s, i) => {
      const m = refs.current[i]; if (!m) return
      m.position.set(s.c.x + s.dir.x * b, s.c.y + s.dir.y * b, s.dir.z * b)
      m.quaternion.setFromAxisAngle(s.ax, s.spin * b)
      m.scale.setScalar(Math.max(0.001, 1 - sm((b - 0.5) / 0.45)))
    })
  })
  return (
    <group ref={grp} visible={false}>
      {data.map((s, i) => (
        <group key={i} ref={(el) => { refs.current[i] = el }} position={[s.c.x, s.c.y, 0]}>
          <mesh geometry={s.g} material={glass()} />
          <mesh geometry={s.f} material={inkMat} />
        </group>
      ))}
    </group>
  )
}

function Page({ S }: { S: St }) {
  const tex = useTex(2048, 1434, drawPage)
  const whole = useRef<THREE.Group>(null), ink = useRef<THREE.MeshBasicMaterial>(null)
  useFrame(() => { if (whole.current) whole.current.visible = S.burst === 0; if (ink.current) ink.current.opacity = S.ink })
  return (
    <group position={[0, PY, PZ]}>
      <group ref={whole}>
        <mesh material={frost()}><boxGeometry args={[PW, PH, 0.06]} /></mesh>
        <mesh position={[0, 0, 0.035]}><planeGeometry args={[PW, PH]} /><meshBasicMaterial ref={ink} map={tex} color="#dfe6ff" transparent opacity={0} depthWrite={false} toneMapped={false} /></mesh>
        <Crack S={S} />
      </group>
      <Shards S={S} tex={tex} />
    </group>
  )
}

// the molecule: pressed flat into the page, then springing back into 3D and drifting to its hero spot
function Held({ S, children }: { S: St; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useFrame((st) => {
    if (!g.current) return
    const o = sm(S.out), wide = st.size.width > 900, pop = 1 + Math.sin(Math.PI * clamp(S.burst * 2.4)) * 0.16
    g.current.visible = !(S.flat > 0.97 && S.burst === 0)
    g.current.scale.set(pop, pop, pop * Math.max(0.03, 1 - 0.97 * S.flat))
    g.current.position.set(wide ? 1.6 * o : 0, wide ? 0 : -0.9 * o, L(0, PZ + 0.05, S.flat))
  })
  return <group ref={g}>{children}</group>
}

// ---------- the dream ----------
function Sky({ S }: { S: St }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { uOp: { value: 1 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uOp; varying vec3 vP;
      void main(){
        float y = vP.y;
        vec3 top = vec3(0.003, 0.005, 0.035), mid = vec3(0.012, 0.047, 0.82), hor = vec3(1.0, 0.43, 0.42), low = vec3(0.006, 0.01, 0.09);
        vec3 c = y > 0.0 ? mix(hor, mix(mid, top, smoothstep(0.22, 0.85, y)), smoothstep(0.0, 0.2, y)) : mix(hor, low, smoothstep(0.0, 0.06, -y));
        gl_FragColor = vec4(c, uOp);
      }`,
  }), [])
  useFrame(() => { mat.uniforms.uOp.value = S.world })
  return <mesh material={mat} renderOrder={-10}><sphereGeometry args={[95, 48, 32]} /></mesh>
}

function Stars({ S }: { S: St }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry(), p = new Float32Array(500 * 3)
    for (let i = 0; i < 500; i++) {
      const a = Math.random() * 6.283, y = 0.12 + Math.random() * 0.88, r = Math.sqrt(1 - y * y)
      p.set([Math.cos(a) * r * 80, y * 80, Math.sin(a) * r * 80], i * 3)
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); return g
  }, [])
  const m = useRef<THREE.PointsMaterial>(null)
  useFrame(() => { if (m.current) m.current.opacity = 0.85 * S.world })
  return <points geometry={geo}><pointsMaterial ref={m} size={0.22} color="#ffffff" transparent depthWrite={false} /></points>
}

// an atom hangs over the horizon like a moon, its electrons tracing rings across the sky
function Moon({ S }: { S: St }) {
  const grp = useRef<THREE.Group>(null), rings = useRef<(THREE.Group | null)[]>([]), mats = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const glow = useMemo(() => new THREE.Color('#ffd6c4').multiplyScalar(1.25), [])
  useFrame((st) => {
    const T = st.clock.elapsedTime
    rings.current.forEach((r, i) => { if (r) r.rotation.z = T * (0.12 + i * 0.05) * (i % 2 ? -1 : 1) })
    mats.current.forEach((m, i) => { if (m) m.opacity = (i === 0 ? 1 : i < 4 ? 0.4 : 1) * S.world })
    if (grp.current) grp.current.visible = S.world > 0.01
  })
  return (
    <group ref={grp} position={[0, 8, -48]}>
      <mesh><sphereGeometry args={[6, 64, 64]} /><meshBasicMaterial ref={(el) => { mats.current[0] = el }} color={glow} transparent toneMapped={false} /></mesh>
      {[[1.2, 0.2], [1.2, 2.3], [0.4, -1.1]].map(([rx, ry], i) => (
        <group key={i} rotation={[rx, ry, 0]}>
          <group ref={(el) => { rings.current[i] = el }}>
            <mesh><torusGeometry args={[11, 0.06, 8, 200]} /><meshBasicMaterial ref={(el) => { mats.current[1 + i] = el }} color="#ffffff" transparent toneMapped={false} /></mesh>
            <mesh position={[11, 0, 0]}><sphereGeometry args={[0.45, 24, 24]} /><meshBasicMaterial ref={(el) => { mats.current[3 + i + 1] = el }} color="#c9ff2e" transparent toneMapped={false} /></mesh>
          </group>
        </group>
      ))}
    </group>
  )
}

function Sea({ S }: { S: St }) {
  const m = useRef<THREE.MeshStandardMaterial>(null)
  useFrame(() => { if (m.current) m.current.opacity = S.world })
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.4, 0]}>
      <planeGeometry args={[220, 220]} />
      <MeshReflectorMaterial ref={m as never} transparent blur={[240, 60]} resolution={512} mixBlur={0.8} mixStrength={2.4} roughness={0.55} depthScale={0.6} minDepthThreshold={0.5} maxDepthThreshold={1.3} color="#141c58" metalness={0.6} mirror={0.75} />
    </mesh>
  )
}

function wordTex(t: string) {
  return makeTex(512, 256, (x, w, h) => {
    let fs = 130; x.font = `900 ${fs}px Fraunces`
    while (x.measureText(t).width > w - 60 && fs > 40) { fs -= 6; x.font = `900 ${fs}px Fraunces` }
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h / 2 + 6)
  })
}

// the syllabus as floating glass tiles; while the student memorises they swirl into a storm around the page
function Tiles({ S }: { S: St }) {
  const items = useMemo(() => JARGON.map((t, i) => ({ a: Math.PI * (1.06 + 0.88 * (i / (JARGON.length - 1))), R: 7 + ((i * 37) % 5), y: -0.9 + ((i * 53) % 9) * 0.5, ph: i * 1.7, r2: 3.9 + (i % 4) * 0.5, sp: 0.6 + (i % 3) * 0.25, b: (i / JARGON.length) * 6.283, tx: wordTex(t) })), [])
  useEffect(() => { document.fonts.ready.then(() => items.forEach((p) => p.tx.paint())) }, [items])
  const refs = useRef<(THREE.Group | null)[]>([])
  const v = useMemo(() => ({ base: new THREE.Vector3(), ring: new THREE.Vector3() }), [])
  useFrame((st) => {
    const T = st.clock.elapsedTime, c = sm(S.chaos), k = 1 + S.burst * 5
    items.forEach((p, i) => {
      const m = refs.current[i]; if (!m) return
      const a = p.a + Math.sin(T * 0.07 + p.ph) * 0.25
      v.base.set(Math.cos(a) * p.R, p.y + Math.sin(T * 0.5 + p.ph) * 0.25, -3 + Math.sin(a) * p.R * 0.7)
      const b = p.b + T * (0.25 + p.sp * 0.6)
      v.ring.set(Math.cos(b) * p.r2 * k, Math.sin(b) * p.r2 * 0.62 * k + 0.1, -0.3 + Math.sin(b * 2 + p.ph) * 0.5 + S.burst * 4)
      m.position.copy(v.base).lerp(v.ring, c)
      m.lookAt(st.camera.position)
      m.scale.setScalar(Math.max(0.001, sm(S.world * 1.3 - i * 0.02)))
    })
  })
  return <>{items.map((p, i) => (
    <group key={i} ref={(el) => { refs.current[i] = el }}>
      <mesh material={glass()}><boxGeometry args={[1.7, 0.86, 0.06]} /></mesh>
      <mesh position={[0, 0, 0.04]}><planeGeometry args={[1.6, 0.8]} /><meshBasicMaterial map={p.tx.tex} transparent depthWrite={false} toneMapped={false} /></mesh>
    </group>
  ))}</>
}

// surreal props: a staircase of elements climbing to the atom-moon, a flask pouring upward, a door standing in the sea, rising glass bubbles
function Props({ S }: { S: St }) {
  const els = useMemo(() => ELS.map(([s, z]) => makeTex(256, 256, (x, w, h) => {
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 4; x.beginPath(); x.roundRect(10, 10, w - 20, h - 20, 22); x.stroke()
    x.fillStyle = 'rgba(255,255,255,.8)'; x.font = '600 34px Gabarito'; x.fillText(String(z), 30, 58)
    x.fillStyle = '#fff'; x.font = '900 120px Fraunces'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, w / 2, h / 2 + 18)
  })), [])
  useEffect(() => { document.fonts.ready.then(() => els.forEach((e) => e.paint())) }, [els])
  const door = useMemo(() => makeTex(256, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#c9ff2e'); g.addColorStop(0.55, '#7fe7ff'); g.addColorStop(1, '#ffb0a8')
    x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(w * 0.62, h * 0.3, 34, 0, 6.283); x.fill()
  }).tex, [])
  const flaskG = useMemo(() => new THREE.LatheGeometry([[0, 0], [0.85, 0], [0.9, 0.06], [0.32, 1.15], [0.2, 1.3], [0.2, 1.85], [0.27, 1.9]].map(([a, b]) => new THREE.Vector2(a, b)), 48), [])
  const liquidG = useMemo(() => new THREE.LatheGeometry([[0, 0.05], [0.8, 0.05], [0.52, 0.6], [0, 0.6]].map(([a, b]) => new THREE.Vector2(a, b)), 40), [])
  const drops = useMemo(() => Array.from({ length: 28 }, (_, i) => ({ ph: i / 28, r: 0.05 + Math.random() * 0.06, sw: Math.random() * 6.283 })), [])
  const bubbles = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ x: (Math.random() * 2 - 1) * 10, z: -12 + Math.random() * 11, r: 0.15 + Math.random() * 0.32, sp: 0.18 + Math.random() * 0.3, ph: Math.random() * 9, i })), [])
  const parts = useRef<(THREE.Object3D | null)[]>([]), dropR = useRef<(THREE.Mesh | null)[]>([]), bubR = useRef<(THREE.Mesh | null)[]>([])
  useFrame((st) => {
    const T = st.clock.elapsedTime, w = S.world
    parts.current.forEach((p, i) => { if (p) { const s = Math.max(0.001, sm(w * 1.4 - i * 0.03)); p.scale.setScalar(s); p.visible = s > 0.002 } })
    drops.forEach((d, i) => {
      const m = dropR.current[i]; if (!m) return
      const u = (T * 0.22 + d.ph) % 1
      m.position.set(Math.sin(u * 9 + d.sw) * 0.12 * u, 1.95 + u * 6, Math.cos(u * 7 + d.sw) * 0.12 * u); m.scale.setScalar(d.r * (1 - u) * 10)
    })
    bubbles.forEach((b, i) => {
      const m = bubR.current[i]; if (!m) return
      const y = -2.4 + (((T * b.sp + b.ph) % 9))
      m.position.set(b.x + Math.sin(T * 0.6 + b.ph) * 0.3, y, b.z); m.scale.setScalar(b.r * Math.max(0.001, sm(w * 1.5 - 0.3)) * clamp((y + 2.4) * 2))
    })
  })
  const P = (k: number) => (el: THREE.Object3D | null) => { parts.current[k] = el }
  return (
    <>
      {ELS.map((_, i) => (
        <group key={i} ref={P(i)} position={[-3.6 + i * 0.28, -1.9 + i * 0.75, -2.6 - i * 3.6]} rotation={[0, 0.35, 0]}>
          <mesh material={glass()}><boxGeometry args={[0.95, 0.95, 0.12]} /></mesh>
          <mesh position={[0, 0, 0.07]}><planeGeometry args={[0.9, 0.9]} /><meshBasicMaterial map={els[i].tex} transparent depthWrite={false} toneMapped={false} /></mesh>
        </group>
      ))}
      <group ref={P(10)} position={[4.9, 0.1, -3.6]} rotation={[0.1, 0, -0.14]}>
        <mesh geometry={flaskG} material={glass()} />
        <mesh geometry={liquidG}><meshStandardMaterial color="#c9ff2e" emissive="#9fd81a" emissiveIntensity={0.9} transparent opacity={0.85} /></mesh>
        {drops.map((_, i) => <mesh key={i} ref={(el) => { dropR.current[i] = el }}><sphereGeometry args={[0.1, 12, 12]} /><meshBasicMaterial color="#d8ff6a" toneMapped={false} /></mesh>)}
      </group>
      <group ref={P(11)} position={[8.5, -2.4, -11]} rotation={[0, -0.5, 0]}>
        {[[-0.95, 1.8, 0.16, 3.6], [0.95, 1.8, 0.16, 3.6], [0, 3.6, 2.06, 0.16]].map(([x, y, w, h], i) => <mesh key={i} position={[x, y, 0]}><boxGeometry args={[w, h, 0.18]} /><meshStandardMaterial color="#eef1ff" roughness={0.35} /></mesh>)}
        <mesh position={[0, 1.78, 0]}><planeGeometry args={[1.74, 3.52]} /><meshBasicMaterial map={door} toneMapped={false} /></mesh>
      </group>
      {bubbles.map((b) => <mesh key={b.i} ref={(el) => { bubR.current[b.i] = el }} material={glass()}><sphereGeometry args={[1, 32, 32]} /></mesh>)}
    </>
  )
}

function Card({ caps, i, cls, children }: { caps: React.MutableRefObject<(HTMLElement | null)[]>; i: number; cls: string; children: React.ReactNode }) {
  return <div ref={(el) => { caps.current[i] = el }} className={`gq ${cls}`}><div className="gq-in">{children}</div></div>
}

type FX = { bloom: React.MutableRefObject<BloomEffect | null>; noise: React.MutableRefObject<NoiseEffect | null>; vig: React.MutableRefObject<VignetteEffect | null>; ca: React.MutableRefObject<ChromaticAberrationEffect | null> }
function Rig({ S, fx }: { S: St; fx: FX }) {
  const v = useMemo(() => ({ w: new THREE.Vector3(), c: new THREE.Vector3(), orbit: new THREE.Vector3(), hero: new THREE.Vector3(), look: new THREE.Vector3() }), [])
  useFrame((st) => {
    const T = st.clock.elapsedTime, cam = st.camera as THREE.PerspectiveCamera, o = sm(S.out)
    const px = cur.on ? (cur.tx / innerWidth) * 2 - 1 : 0, py = cur.on ? -((cur.ty / innerHeight) * 2 - 1) : 0
    const w = st.size.width, h = st.size.height
    if (S.burst > 0) {
      // after the shatter: orbit the freed molecule, then settle exactly on the hero camera
      const e = sm(S.cam), r = L(6.4, 5, e), az = e * 2.4, el = 0.05 + e * 0.2
      const t = performance.now() / 1000, hr = 6.4 + 0.2 * Math.sin(t * 0.4), hz = t * 0.1 + px * 0.5, hel = 0.22 + py * 0.2
      v.orbit.set(Math.sin(az) * Math.cos(el) * r, Math.sin(el) * r, Math.cos(az) * Math.cos(el) * r)
      v.hero.set(Math.sin(hz) * Math.cos(hel) * hr, Math.sin(hel) * hr, Math.cos(hz) * Math.cos(hel) * hr)
      cam.position.copy(v.orbit).lerp(v.hero, o); cam.lookAt(0, -0.2 * o, 0)
      const off = 64 * o
      cam.fov = L(50, 45, o); cam.aspect = w / (h - off); cam.setViewOffset(w, h - off, 0, -off, w, h); cam.updateProjectionMatrix()
    } else {
      // a slow drift over the sea, then a glide up to the page; the camera leans in as the glass cracks
      const p = sm(S.push), zc = Math.min(14, 6.6 * Math.max(1, 1.3 / (w / h))) - S.crack * 0.9, sh = S.chaos * 0.025
      v.w.set(Math.sin(T * 0.15) * 0.8 + px * 0.8, 0.5 + py * 0.4 + Math.sin(T * 0.2) * 0.15, 16)
      v.c.set(px * 0.25 + (Math.random() - 0.5) * sh + S.swing * 5.4, 0.1 + py * 0.15 + (Math.random() - 0.5) * sh + S.swing * 0.6, zc - S.swing * 2.6)
      cam.position.copy(v.w).lerp(v.c, p)
      cam.lookAt(v.look.set(0, L(1.4, 0.05, p), L(-6, PZ, p)))
      if (cam.fov !== 50) { cam.fov = 50; cam.updateProjectionMatrix() }
    }
    if (fx.ca.current) { const c = (S.chaos * 0.0015 + S.crack * 0.004) * (S.burst > 0 ? 1 - S.burst : 1); fx.ca.current.offset.set(c, c * 0.6) }
    if (fx.bloom.current) { fx.bloom.current.intensity = L(0.75, 0.3, o); fx.bloom.current.luminanceMaterial.threshold = L(0.8, 0.55, o) }
    if (fx.noise.current) fx.noise.current.blendMode.opacity.value = 0.05 * (1 - o)
    if (fx.vig.current) fx.vig.current.darkness = L(0.55, 0, o)
  })
  return null
}

export default function Genesis({ onDone, onReveal }: { onDone: () => void; onReveal: () => void }) {
  const root = useRef<HTMLDivElement>(null), flash = useRef<HTMLDivElement>(null)
  const caps = useRef<(HTMLElement | null)[]>([])
  const ca = useRef<ChromaticAberrationEffect | null>(null), bloom = useRef<BloomEffect | null>(null), noise = useRef<NoiseEffect | null>(null), vig = useRef<VignetteEffect | null>(null)
  const bgDark = useRef<HTMLDivElement>(null), bgBlue = useRef<HTMLDivElement>(null)
  // first visit: the whole story. After that: only the finale, from "Not your average chemistry explainer"
  const short = useMemo(() => { try { return localStorage.getItem('amber-intro-seen') === '1' } catch { return false } }, [])
  const [phase, setPhase] = useState<'gate' | 'run'>(short ? 'run' : 'gate')
  const S = useRef<St>(short
    ? { swing: 0, push: 1, flat: 0, ink: 0, chaos: 0, crack: 0, burst: 1, cam: 0.15, world: 0, out: 0 }
    : { swing: 0, push: 0, flat: 0, ink: 0, chaos: 0, crack: 0, burst: 0, cam: 0, world: 1, out: 0 }).current
  const st = useRef({ revealed: false, tl: null as gsap.core.Timeline | null, sync: () => {} }).current
  const track = useMemo(() => { const a = new Audio('/audio/intro.mp3'); a.preload = 'auto'; return a }, [])
  const btn = useRef<HTMLButtonElement>(null)

  // Hand-off: the intro camera, lens, lighting and effects settle onto the hero's exactly, the backdrop
  // dissolves to reveal the real page, and the intro is removed once both scenes are identical.
  const reveal = () => {
    if (st.revealed) return; st.revealed = true
    try { localStorage.setItem('amber-intro-seen', '1') } catch { /* private mode: the full intro plays again */ }
    st.tl?.kill(); gsap.ticker.remove(st.sync)
    const quick = S.burst === 0
    gsap.to(track, { volume: 0, duration: quick ? 0.8 : 3.6, ease: 'power1.in', onComplete: () => track.pause() })
    const el = root.current!
    gsap.to('.gx .gq, .gx .gcap', { opacity: 0, duration: 0.35 })
    const done = () => { document.body.style.overflow = ''; onDone() }
    if (quick) { onReveal(); gsap.to(el, { opacity: 0, duration: 0.6, onComplete: done }); return }
    gsap.timeline({ onComplete: done })
      .to(S, { out: 1, world: 0, duration: 1.5, ease: 'power3.inOut' }, 0)
      .call(onReveal, [], 0.35)
      .to([bgDark.current, bgBlue.current], { opacity: 0, duration: 1.0, ease: 'power2.inOut' }, 0.45)
      .set(el, { opacity: 0 }, 1.55)
  }

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { onReveal(); onDone(); return }
    document.body.style.overflow = 'hidden'
    // the glass cards tilt toward the pointer
    const tilt = (e: PointerEvent) => { const r = root.current; if (r) { r.style.setProperty('--px', ((e.clientX / innerWidth) * 2 - 1).toFixed(3)); r.style.setProperty('--py', ((e.clientY / innerHeight) * 2 - 1).toFixed(3)) } }
    addEventListener('pointermove', tilt)
    if (short) play(true)
    return () => { removeEventListener('pointermove', tilt); document.body.style.overflow = ''; if (!st.revealed) track.pause(); gsap.ticker.remove(st.sync); st.tl?.kill() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // the Begin button is magnetic: it leans toward the pointer and glows harder the closer it gets
  useEffect(() => {
    if (phase !== 'gate') return
    const mv = (e: PointerEvent) => {
      const b = btn.current; if (!b) return
      const r = b.getBoundingClientRect(), cx = r.left + r.width / 2 - (Number(gsap.getProperty(b, 'x')) || 0), cy = r.top + r.height / 2 - (Number(gsap.getProperty(b, 'y')) || 0)
      const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy), k = d < 300 ? 1 - d / 300 : 0
      // once the pointer is on the button it stops drifting, so the press lands where you aim
      const on = Math.abs(dx) < r.width / 2 + 6 && Math.abs(dy) < r.height / 2 + 6
      if (!on) gsap.to(b, { x: Math.max(-26, Math.min(26, dx * k * 0.35)), y: Math.max(-18, Math.min(18, dy * k * 0.35)), scale: 1 + k * 0.15, duration: 0.5, ease: 'power3.out' })
      b.style.setProperty('--pull', k.toFixed(3))
    }
    const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(false) } }
    addEventListener('pointermove', mv); addEventListener('keydown', key)
    return () => { removeEventListener('pointermove', mv); removeEventListener('keydown', key) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  const started = useRef(false)
  const play = async (quickly: boolean) => {
    if (started.current) return; started.current = true
    setPhase('run')
    // beat grid of the track: first hit at 2.19 s, one beat every 0.527 s; the short version starts the music at the finale
    const B = 0.527, at = (beats: number) => 2.19 + beats * B, off = quickly ? at(13.6) : 0, T = (beats: number) => at(beats) - off
    if (!quickly) unlock()
    track.currentTime = off; track.volume = 1; track.muted = isMuted()
    try { await track.play() } catch { /* autoplay blocked (no click yet on a repeat visit): the timeline still runs */ }
    const [q0, q1, q2, q3, q4, q5, g] = caps.current
    const chars = q4 ? Array.from(q4.querySelectorAll('.ch')) : []
    const tl = gsap.timeline(); st.tl = tl
    // a glass card floats in from its side, a light sweep runs across it, and it lifts away on its cue
    const card = (el: HTMLElement | null, inAt: number, outAt: number, dx: number) => {
      if (!el) return
      tl.fromTo(el, { opacity: 0, x: dx * 90, y: 46, rotateY: dx * -22, rotateX: 12, scale: 0.92 }, { opacity: 1, x: 0, y: 0, rotateY: 0, rotateX: 0, scale: 1, duration: 0.95, ease: 'expo.out', immediateRender: false }, inAt)
        .call(() => { el.classList.remove('shine'); void el.offsetWidth; el.classList.add('shine'); if (!quickly) introWhoosh(-dx) }, [], inAt)
        .to(el, { opacity: 0, y: -26, scale: 1.04, filter: 'blur(12px)', duration: 0.42, ease: 'power2.in' }, outAt)
    }
    const letters = g ? Array.from(g.querySelectorAll('.pl')) : [], dots = g ? Array.from(g.querySelectorAll('.gpop-burst i')) : [], ring = g?.querySelector('.gpop-ring')
    if (quickly) {
      gsap.set(bgBlue.current, { opacity: 1 })
      tl.to(S, { cam: 1, duration: T(24), ease: 'sine.inOut' }, 0)
    } else {
    tl.to(S, { push: 1, duration: at(0), ease: 'power2.inOut' }, 0)
    card(q0, at(0) - 0.1, at(3.4), -1)
    // the textbook swallows the molecule: it is pressed flat into the page and becomes a diagram
    // the camera swings to the side so you watch it go paper-thin, then the diagram is all that is left
    tl.to(S, { swing: 1, duration: B * 1.4, ease: 'power2.inOut' }, at(3.4))
      .to(S, { flat: 1, duration: B * 1.6, ease: 'power3.inOut' }, at(4.1))
      .to(S, { ink: 1, duration: B * 1.6, ease: 'power2.out' }, at(4.6))
      .to(S, { swing: 0, duration: B * 2.4, ease: 'power2.inOut' }, at(5.6))
    card(q1, at(4.4), at(6.5), 1)
    // rote learning: the syllabus becomes a storm around the page
    tl.to(S, { chaos: 1, duration: at(9.6) - at(6.6), ease: 'power1.in' }, at(6.6))
    card(q2, at(6.8), at(9.2), -1)
    card(q3, at(9.5), at(11.8), 0)
    tl.to(S, { crack: 0.35, duration: 0.1 }, at(10)).call(() => glassCrack(0), [], at(10))
      .to(S, { crack: 0.7, duration: 0.1 }, at(11)).call(() => glassCrack(1), [], at(11))
      .to(S, { crack: 1, duration: 0.1 }, at(11.5)).call(() => glassCrack(2), [], at(11.5))
      // shatter: the molecule springs back into 3D through the breaking glass
      .call(glassShatter, [], at(12))
      .fromTo(flash.current, { opacity: 0.85 }, { opacity: 0, duration: 0.9, ease: 'power2.out', immediateRender: false }, at(12))
      .to(S, { burst: 1, duration: 2.4, ease: 'power3.out' }, at(12))
      .to(S, { flat: 0, duration: 1.1, ease: 'back.out(2.2)' }, at(12))
      .to(S, { cam: 1, duration: at(24) - at(12), ease: 'sine.inOut' }, at(12))
      // the dream drains away and the site's blue comes through
      .to(S, { world: 0, duration: 2.8, ease: 'power2.inOut' }, at(13))
      .to(bgBlue.current, { opacity: 1, duration: 2.8, ease: 'power2.inOut' }, at(13))
    }
    // the finale, shared by both versions
    tl.fromTo(q4, { opacity: 0, y: 30, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'expo.out', immediateRender: false }, T(14))
      .call(() => q4?.classList.add('shine'), [], T(14))
      .fromTo(chars, { opacity: 0, y: 40, rotateX: -80 }, { opacity: 1, y: 0, rotateX: 0, duration: 0.5, ease: 'back.out(2)', stagger: 0.026 }, T(14.2))
      .to(q4, { opacity: 0, y: -26, filter: 'blur(10px)', duration: 0.4, ease: 'power2.in' }, T(19.4))
    card(q5, T(16), T(19.4), 0)
    // AmBEr pops letter by letter on the beat, with a ring and a burst of particles, then pulses with the music
    tl.set(g, { opacity: 1 }, T(20))
      .fromTo(letters, { opacity: 0, scale: 0, y: 70, rotate: (i: number) => (i % 2 ? 28 : -28) }, { opacity: 1, scale: 1, y: 0, rotate: 0, duration: 0.95, ease: 'elastic.out(1, 0.42)', stagger: B / 4 }, T(20))
      .fromTo(ring ?? [], { scale: 0, opacity: 0.9 }, { scale: 4, opacity: 0, duration: 0.8, ease: 'expo.out' }, T(20))
      .fromTo(dots, { x: 0, y: 0, scale: 1.2, opacity: 1 }, { x: (i: number) => Math.cos((i / 14) * 6.283) * (150 + (i % 3) * 40), y: (i: number) => Math.sin((i / 14) * 6.283) * (110 + (i % 3) * 30), scale: 0, opacity: 0, duration: 1, ease: 'expo.out' }, T(20) + 0.08)
      .to(g, { scale: 1.07, duration: B / 2, yoyo: true, repeat: 5, ease: 'sine.inOut' }, T(21.5))
      .call(reveal, [], T(24))
    // keep the animation locked to the music
    st.sync = () => { if (!track.paused && !st.revealed && Math.abs(tl.time() - (track.currentTime - off)) > 0.08) tl.time(track.currentTime - off) }
    gsap.ticker.add(st.sync)
  }

  let ci = 0
  return (
    <div ref={root} className="gx">
      <div ref={bgDark} className="gx-bgd" />
      <div ref={bgBlue} className="gx-bgb" style={short ? { opacity: 1 } : undefined} />
      <Canvas camera={{ position: [0, 0.5, 16], fov: 50, near: 0.05, far: 220 }} dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: 'high-performance' }}>
        <Rig S={S} fx={{ bloom, noise, vig, ca }} />
        <ambientLight intensity={0.35} />
        <pointLight position={[4, 4, 4]} intensity={45} color="#fff1e0" />
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={2.2} position={[3, 3, 3]} scale={[5, 5, 1]} color="#ffe6cf" />
          <Lightformer form="rect" intensity={1.6} position={[-4, 1, -2]} scale={[4, 4, 1]} color="#8fb4ff" />
          <Lightformer form="rect" intensity={1.4} position={[0, -1, -8]} scale={[16, 2, 1]} color="#ffb0a8" />
          <Lightformer form="rect" intensity={1} position={[0, -4, 2]} scale={[6, 2, 1]} color="#ffffff" />
        </Environment>
        <Sky S={S} />
        <Stars S={S} />
        <Moon S={S} />
        <Sea S={S} />
        <Props S={S} />
        <Tiles S={S} />
        <Page S={S} />
        <Held S={S}><Molecule angle={104.5} lonePairs spin /></Held>
        <EffectComposer>
          <Bloom ref={bloom} intensity={0.75} luminanceThreshold={0.8} mipmapBlur />
          <ChromaticAberration ref={ca} offset={new THREE.Vector2(0, 0)} radialModulation={false} modulationOffset={0} />
          <Noise ref={noise} opacity={0.05} />
          <Vignette ref={vig} offset={0.25} darkness={0.55} />
        </EffectComposer>
      </Canvas>
      <div ref={flash} className="gx-flash" />
      <div className="gx-caps">
        <Card caps={caps} i={0} cls="q0"><small>In real life</small><h3>Every molecule has a <em>shape.</em></h3><p>Water is bent. Methane is a pyramid. You could turn them in your hands.</p></Card>
        <Card caps={caps} i={1} cls="q1"><small>In the textbook</small><h3>It gets <em>flattened.</em></h3><p>Three letters, two lines and a number to learn by heart.</p></Card>
        <Card caps={caps} i={2} cls="q2"><small>So you</small><h3>memorise <em>104.5°</em></h3><p>and the rest of the syllabus, without ever seeing why.</p></Card>
        <Card caps={caps} i={3} cls="q3"><h3>That's the problem.</h3><p>Bond angles, mechanisms and orbitals learnt as flat lines on a page, and forgotten after the exam.</p></Card>
        <div ref={(el) => { caps.current[4] = el }} className="gq q4"><div className="gq-in"><h3>{SOL.split('|').map((line, li) => <span className="ln" key={li}>{[...line].map((ch) => <span className="ch" key={ci++}>{ch === ' ' ? '\u00a0' : ch}</span>)}</span>)}</h3></div></div>
        <Card caps={caps} i={5} cls="q5"><p>See every bond. Hear every reaction. Turn every molecule in your hands.</p></Card>
        <div ref={(el) => { caps.current[6] = el }} className="gcap gl"><span className="gpop-ring" /><span className="gpop-burst">{Array.from({ length: 14 }, (_, i) => <i key={i} />)}</span><span className="wm">{[['A', 0], ['m', 1], ['B', 0], ['E', 0], ['r', 1]].map(([c, it], i) => <span key={i} className={`pl${it ? ' it' : ''}`}>{c}</span>)}</span></div>
      </div>
      {phase === 'gate' && (
        <div className="gx-gate">
          <div className="gx-glass">
            <p className="gx-kicker">Class 11–12 · CBSE · JEE · NEET</p>
            <h1 className="gx-q">What does a molecule <em>really</em> look like?</h1>
            <button ref={btn} className="gx-btn" onClick={() => play(false)}>Begin</button>
            <p>Sound on. 15 seconds.</p>
          </div>
        </div>
      )}
      <button className="gx-skip" onClick={reveal}>Skip intro</button>
    </div>
  )
}
