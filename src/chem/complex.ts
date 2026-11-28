import type { Mol, Atom, Bond } from './build'

// Builds a coordination complex atom by atom (Å, then scaled to the viewer's units) so 3Dmol can draw real ligands.
type V = [number, number, number]
const S = 1.3
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k]
const norm = (a: V): V => { const l = Math.hypot(...a) || 1; return mul(a, 1 / l) }
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const perp = (u: V): [V, V] => { const p = norm(cross(u, Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); return [p, norm(cross(u, p))] }

export function complexMol(metal: string, dirs: V[], sites: (string | null)[], chel: [number, number, string][]): Mol {
  const atoms: Atom[] = [{ el: metal, x: 0, y: 0, z: 0 }], bonds: Bond[] = []
  const put = (el: string, p: V) => { atoms.push({ el, x: p[0] * S, y: p[1] * S, z: p[2] * S }); return atoms.length - 1 }
  const bond = (a: number, b: number, o = 1) => bonds.push({ a, b, o })
  const inChel = new Set(chel.flatMap(([a, b]) => [a, b]))
  sites.forEach((id, i) => {
    if (!id || inChel.has(i)) return
    const u = norm(dirs[i]), [p, q] = perp(u)
    if (id === 'Cl') bond(0, put('Cl', mul(u, 2.3)))
    else if (id === 'H2O') { const O = mul(u, 2.05), o = put('O', O); bond(0, o); [-1, 1].forEach((s) => bond(o, put('H', add(add(O, mul(u, 0.55)), mul(p, 0.78 * s))))) }
    else if (id === 'NH3') { const N = mul(u, 2.1), n = put('N', N); bond(0, n); [0, 1, 2].forEach((k) => { const t = (k * 2 * Math.PI) / 3; bond(n, put('H', add(add(N, mul(u, 0.35)), add(mul(p, 0.95 * Math.cos(t)), mul(q, 0.95 * Math.sin(t)))))) }) }
    else if (id === 'CN') { const c = put('C', mul(u, 1.95)); bond(0, c); bond(c, put('N', mul(u, 3.1)), 3) }
  })
  chel.forEach(([a, b, id]) => {
    const ua = norm(dirs[a]), ub = norm(dirs[b]), mid = norm(add(ua, ub))
    if (id === 'en') {
      const n1 = put('N', mul(ua, 2.1)), n2 = put('N', mul(ub, 2.1))
      const c1 = put('C', add(mul(ua, 2.2), mul(mid, 1.05))), c2 = put('C', add(mul(ub, 2.2), mul(mid, 1.05)))
      bond(0, n1); bond(0, n2); bond(n1, c1); bond(c1, c2); bond(c2, n2)
    } else if (id === 'ox') {
      const o1 = put('O', mul(ua, 2.05)), o2 = put('O', mul(ub, 2.05))
      const C1 = add(mul(ua, 2.1), mul(mid, 1.1)), C2 = add(mul(ub, 2.1), mul(mid, 1.1))
      const c1 = put('C', C1), c2 = put('C', C2)
      bond(0, o1); bond(0, o2); bond(o1, c1); bond(c1, c2); bond(c2, o2)
      bond(c1, put('O', add(C1, mul(norm(add(mul(ua, 0.7), mid)), 1.2))), 2)
      bond(c2, put('O', add(C2, mul(norm(add(mul(ub, 0.7), mid)), 1.2))), 2)
    }
  })
  return { atoms, bonds, lp: [], source: 'vsepr', steps: [], geom: '', angle: '', hyb: '' }
}
