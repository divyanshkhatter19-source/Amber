import { useEffect, useRef } from 'react'
import * as $3Dmol from '3dmol'
import type { Mol } from './chem/build'

const S = 1.3 // our world units per ångström (see chem/build)
const f = (n: number, w = 10, d = 4) => n.toFixed(d).padStart(w)
const p3 = (n: number) => String(n).padStart(3)

// MDL mol block (V2000) so 3Dmol gets exact coordinates and bond orders
export function molBlock(mol: Mol) {
  const lines = ['', '  AmBEr', '', `${p3(mol.atoms.length)}${p3(mol.bonds.length)}  0  0  0  0  0  0  0  0999 V2000`]
  mol.atoms.forEach((a) => lines.push(`${f(a.x / S)}${f(a.y / S)}${f(a.z / S)} ${a.el.padEnd(3)} 0  0  0  0  0  0  0  0  0  0  0  0`))
  mol.bonds.forEach((b) => lines.push(`${p3(b.a + 1)}${p3(b.b + 1)}${p3(Math.min(3, Math.max(1, b.o)))}  0`))
  lines.push('M  END')
  return lines.join('\n')
}

// small molecules get extra zoom so a 3-atom water fills the stage like a 20-atom one does
const zf = (n: number) => (n <= 4 ? 1.9 : n <= 8 ? 1.5 : n <= 16 ? 1.2 : 1.05)
export type Look = 'ball' | 'stick' | 'space'
export default function Mol3D({ mol, look, surface, labels }: { mol: Mol; look: Look; surface: boolean; labels: boolean }) {
  const el = useRef<HTMLDivElement>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const v = useRef<any>(null)
  const n = useRef(3)
  useEffect(() => {
    const host = el.current!
    v.current = $3Dmol.createViewer(host, { backgroundColor: 'black', backgroundAlpha: 0, antialias: true } as never)
    // refit whenever the stage changes size (the viewer measures its box only when told)
    const ro = new ResizeObserver(() => { const V = v.current; if (V) { V.resize(); V.zoomTo(); V.zoom(zf(n.current)); V.render() } })
    ro.observe(host)
    return () => { ro.disconnect(); v.current?.clear(); host.innerHTML = '' }
  }, [])
  useEffect(() => {
    const V = v.current; if (!V) return
    V.removeAllModels(); V.removeAllSurfaces(); V.removeAllLabels(); V.removeAllShapes()
    V.addModel(molBlock(mol), 'sdf')
    // PubChem's own 3D viewer look: CPK colours, slim sticks, small balls
    const scheme = 'default'
    V.setStyle({}, look === 'space' ? { sphere: { scale: 1, colorscheme: scheme } }
      : look === 'stick' ? { stick: { radius: 0.15, colorscheme: scheme } }
      : { stick: { radius: 0.12, colorscheme: scheme }, sphere: { scale: 0.25, colorscheme: scheme } })
    if (surface) V.addSurface($3Dmol.SurfaceType.VDW, { opacity: 0.5, color: '#7fd4ff' })
    const c = mol.atoms[0]
    mol.lp.forEach((p) => V.addSphere({ center: { x: (c.x + p[0] * 0.8) / S, y: (c.y + p[1] * 0.8) / S, z: (c.z + p[2] * 0.8) / S }, radius: 0.3, color: '#7fd4ff', alpha: 0.5 }))
    if (labels) mol.atoms.filter((a) => a.el !== 'H' || mol.atoms.length <= 6).forEach((a) => V.addLabel(a.el, { position: { x: a.x / S, y: a.y / S, z: a.z / S }, backgroundOpacity: 0, fontColor: 'white', fontSize: 14, inFront: true, alignment: 'center' }))
    n.current = mol.atoms.length
    V.resize(); V.zoomTo(); V.zoom(zf(n.current)); V.spin('y', 0.6); V.render()
  }, [mol, look, surface, labels])
  return <div ref={el} className="mol3d" />
}
