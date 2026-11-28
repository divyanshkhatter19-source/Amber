import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Environment, Lightformer, Html } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import * as THREE from 'three'
import { EL } from './chem/elements'
import type { Mol } from './chem/build'
import { Shell } from './Water'

const back = (t: number) => { t = Math.min(1, Math.max(0, t)); const c = 1.7; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2 }
const radius = (el: string) => 0.2 + (EL[el]?.r ?? 0.7) * 0.3
const UP = new THREE.Vector3(0, 1, 0)

// Builds the molecule on screen: atoms pop in one by one, bonds grow between them, lone pairs fade in last.
function Build({ mol, t0 }: { mol: Mol; t0: number }) {
  const atomRefs = useRef<(THREE.Group | null)[]>([]), bondRefs = useRef<(THREE.Group | null)[]>([]), lpRef = useRef<THREE.Group>(null)
  const start = mol.atoms.map((_, i) => 0.2 + i * Math.min(0.14, 1.6 / mol.atoms.length))
  const bondInfo = useMemo(() => mol.bonds.map((b) => {
    const A = new THREE.Vector3(mol.atoms[b.a].x, mol.atoms[b.a].y, mol.atoms[b.a].z), B = new THREE.Vector3(mol.atoms[b.b].x, mol.atoms[b.b].y, mol.atoms[b.b].z)
    const d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())
    const side = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 * d.length() ? new THREE.Vector3(1, 0, 0) : UP).normalize()
    return { A, len: d.length(), q, side, o: b.o, t: Math.max(start[b.a], start[b.b]) + 0.15 }
  }), [mol]) // eslint-disable-line react-hooks/exhaustive-deps
  const lpStart = Math.max(...start, 0) + 0.5
  useFrame(() => {
    const t = (performance.now() - t0) / 1000
    atomRefs.current.forEach((g, i) => { if (g) g.scale.setScalar(Math.max(0.001, back((t - start[i]) / 0.45))) })
    bondRefs.current.forEach((g, i) => { if (g) { const k = Math.min(1, Math.max(0, (t - bondInfo[i].t) / 0.35)); g.scale.set(1, Math.max(0.001, k), 1) } })
    if (lpRef.current) lpRef.current.scale.setScalar(Math.max(0.001, back((t - lpStart) / 0.6)))
  })
  return (
    <>
      {mol.atoms.map((a, i) => (
        <group key={i} position={[a.x, a.y, a.z]} ref={(el) => { atomRefs.current[i] = el }}>
          <mesh><sphereGeometry args={[radius(a.el), 48, 48]} /><meshPhysicalMaterial color={EL[a.el]?.c ?? '#999'} roughness={0.22} clearcoat={1} clearcoatRoughness={0.12} /></mesh>
          {mol.atoms.length <= 14 && <Html center distanceFactor={9} style={{ pointerEvents: 'none' }}><span className="atom-tag">{a.el}</span></Html>}
        </group>
      ))}
      {bondInfo.map((b, i) => (
        <group key={i} position={b.A} quaternion={b.q} ref={(el) => { bondRefs.current[i] = el }}>
          {(b.o === 1 ? [0] : b.o === 2 ? [-1, 1] : [-1.4, 0, 1.4]).map((k) => (
            <mesh key={k} position={[k * 0.075, b.len / 2, 0]}>
              <cylinderGeometry args={[b.o === 1 ? 0.075 : 0.05, b.o === 1 ? 0.075 : 0.05, b.len, 20]} />
              <meshPhysicalMaterial color="#d6dbe6" metalness={0.6} roughness={0.25} clearcoat={1} />
            </mesh>
          ))}
        </group>
      ))}
      <group ref={lpRef}>
        {mol.lp.map((p, i) => {
          const d = new THREE.Vector3(...p), q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())
          return <group key={i} position={[p[0] * 0.75, p[1] * 0.75, p[2] * 0.75]} quaternion={q}><Shell r={0.42} col="#7fd4ff" a={0.7} scale={[0.7, 1.15, 0.7]} /></group>
        })}
      </group>
    </>
  )
}

function Frame({ mol, children }: { mol: Mol; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null)
  const R = useMemo(() => Math.max(0.8, ...mol.atoms.map((a) => Math.hypot(a.x, a.y, a.z) + radius(a.el))), [mol])
  useFrame((s, dt) => {
    if (!g.current) return
    const wide = s.size.width > 900, D = THREE.MathUtils.damp
    g.current.position.x = D(g.current.position.x, wide ? 1.7 : 0, 4, dt)
    g.current.position.y = D(g.current.position.y, wide ? 0 : -2.4, 4, dt)
    const k = Math.min(1.25, 2.1 / R) * (wide ? 1 : 0.62); g.current.scale.setScalar(D(g.current.scale.x, k, 4, dt))
  })
  return <group ref={g}>{children}</group>
}

export default function MolView({ mol }: { mol: Mol }) {
  const t0 = useMemo(() => performance.now(), [mol])
  return (
    <Canvas camera={{ position: [0, 1.2, 6.4], fov: 45, near: 0.05 }} dpr={[1, 1.5]} gl={{ antialias: true }}>
      <ambientLight intensity={0.35} />
      <pointLight position={[4, 4, 4]} intensity={45} color="#fff1e0" />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.2} position={[3, 3, 3]} scale={[5, 5, 1]} color="#ffe6cf" />
        <Lightformer form="rect" intensity={1.6} position={[-4, 1, -2]} scale={[4, 4, 1]} color="#8fb4ff" />
        <Lightformer form="rect" intensity={1} position={[0, -4, 2]} scale={[6, 2, 1]} color="#ffffff" />
      </Environment>
      <Frame mol={mol}><Build mol={mol} t0={t0} /></Frame>
      <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={0.9} target={[0, -0.2, 0]} />
      <EffectComposer><Bloom intensity={0.3} luminanceThreshold={0.55} mipmapBlur /></EffectComposer>
    </Canvas>
  )
}
