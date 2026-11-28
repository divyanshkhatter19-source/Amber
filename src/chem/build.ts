import { EL, BY_Z } from './elements'
import { type Counts, pretty } from './formula'

export type Atom = { el: string; x: number; y: number; z: number }
export type Bond = { a: number; b: number; o: number }
export type Mol = {
  atoms: Atom[]; bonds: Bond[]; lp: [number, number, number][]
  source: 'vsepr' | 'pubchem' | 'diatomic'; steps: string[]
  geom: string; angle: string; hyb: string; name?: string; cid?: number
}
const S = 1.3 // world units per ångström
const norm = (v: number[]) => { const l = Math.hypot(v[0], v[1], v[2]); return v.map((x) => x / l) as [number, number, number] }
const list = (c: Counts) => Object.entries(c).map(([e, n]) => `${n} ${EL[e].n.toLowerCase()}`).join(', ')

const TERMINAL = new Set(['H', 'F', 'Cl', 'Br', 'I', 'O', 'S', 'N'])
const GEO: Record<string, [string, string]> = {
  '2_0': ['Linear', '180°'], '3_0': ['Trigonal planar', '120°'], '3_1': ['Bent', 'a little under 120°'],
  '4_0': ['Tetrahedral', '109.5°'], '4_1': ['Trigonal pyramidal', 'about 107°'], '4_2': ['Bent', 'about 104.5°'],
  '5_0': ['Trigonal bipyramidal', '90° and 120°'], '5_1': ['See-saw', 'under 90° and under 120°'], '5_2': ['T-shaped', 'about 87.5°'], '5_3': ['Linear', '180°'],
  '6_0': ['Octahedral', '90°'], '6_1': ['Square pyramidal', 'about 85°'], '6_2': ['Square planar', '90°'],
}
const DOMAIN = ['', '', 'linear', 'trigonal planar', 'tetrahedral', 'trigonal bipyramidal', 'octahedral']
const HYB = ['', '', 'sp', 'sp²', 'sp³', 'sp³d', 'sp³d²']
// electron-domain directions; lone pairs take the first slots (the roomiest ones)
const DIRS: Record<number, number[][]> = {
  2: [[1, 0, 0], [-1, 0, 0]],
  3: [[0, 1, 0], [-0.866, -0.5, 0], [0.866, -0.5, 0]],
  4: [[0, 1, 0], [0, -0.333, 0.943], [-0.816, -0.333, -0.471], [0.816, -0.333, -0.471]],
  5: [[1, 0, 0], [-0.5, 0, 0.866], [-0.5, 0, -0.866], [0, 1, 0], [0, -1, 0]],
  6: [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]],
}
const DIATOMIC: Record<string, number> = { N2: 3, O2: 2, CO: 3, NO: 2, C2: 2 }

export function buildLocal(c: Counts, shown: string): Mol | null {
  const els = Object.keys(c), total = Object.values(c).reduce((a, b) => a + b, 0)
  if (total === 1) {
    const e = els[0]
    return { atoms: [{ el: e, x: 0, y: 0, z: 0 }], bonds: [], lp: [], source: 'diatomic', geom: 'Single atom', angle: 'none', hyb: 'none', steps: [`${pretty(shown)} is a single ${EL[e].n.toLowerCase()} atom (Z = ${EL[e].z}).`, `It has ${EL[e].v} valence electrons and no bonds to draw.`] }
  }
  if (total === 2) {
    const [a, b] = els.length === 1 ? [els[0], els[0]] : els
    const key = els.length === 1 ? `${a}2` : [a, b].sort().join('')
    const o = DIATOMIC[key] ?? 1, L = (EL[a].r + EL[b].r) * S * (o === 3 ? 0.85 : o === 2 ? 0.9 : 1) / 2
    return {
      atoms: [{ el: a, x: -L, y: 0, z: 0 }, { el: b, x: L, y: 0, z: 0 }], bonds: [{ a: 0, b: 1, o }], lp: [], source: 'diatomic',
      geom: 'Linear', angle: '180°', hyb: o === 3 ? 'sp' : o === 2 ? 'sp²' : '—',
      steps: [`Parse ${pretty(shown)}: ${list(c)}.`, 'Two atoms can only sit on a straight line, so the molecule is linear.', `They share ${o} pair${o > 1 ? 's' : ''} of electrons: a ${['', 'single', 'double', 'triple'][o]} bond${o > 1 ? ', which is shorter and stronger than a single bond' : ''}.`],
    }
  }
  // single-centre molecules: one atom of a kind, everything else terminal
  const centre = els.filter((e) => c[e] === 1 && e !== 'H').sort((p, q) => (EL[p].en || 9) - (EL[q].en || 9))[0]
  if (!centre) return null
  const ligands = els.filter((e) => e !== centre).flatMap((e) => Array(c[e]).fill(e) as string[])
  if (!ligands.every((e) => TERMINAL.has(e)) || ligands.length > 6) return null
  // oxyacids and similar: hydrogens sit on oxygen, not on the centre, so this is not a single-centre shape
  if (ligands.includes('H') && ligands.some((e) => e === 'O' || e === 'S') && centre !== 'C') return null
  const V = EL[centre].v, n = ligands.length
  ligands.sort((p, q) => (['O', 'S', 'N'].includes(p) ? 1 : 0) - (['O', 'S', 'N'].includes(q) ? 1 : 0))
  const ord = ligands.map(() => 1)
  let rem = V - n
  if (rem < 0) return null
  ligands.forEach((e, i) => {
    if ((e === 'O' || e === 'S') && rem >= 1) { ord[i] = 2; rem -= 1 }
    else if (e === 'N' && rem >= 2) { ord[i] = 3; rem -= 2 } else if (e === 'N' && rem >= 1) { ord[i] = 2; rem -= 1 }
  })
  const E = Math.floor(rem / 2), odd = rem % 2, SN = n + E + odd
  if (SN < 2 || SN > 6) return null
  const dirs = DIRS[SN], lpN = E + odd
  const [geom, angle] = GEO[`${SN}_${E + odd}`] ?? ['Irregular', 'varies']
  const atoms: Atom[] = [{ el: centre, x: 0, y: 0, z: 0 }], bonds: Bond[] = []
  ligands.forEach((e, i) => {
    const d = norm(dirs[lpN + i]), L = (EL[centre].r + EL[e].r) * S * (ord[i] === 3 ? 0.85 : ord[i] === 2 ? 0.9 : 1)
    atoms.push({ el: e, x: d[0] * L, y: d[1] * L, z: d[2] * L }); bonds.push({ a: 0, b: i + 1, o: ord[i] })
  })
  const lp = dirs.slice(0, E).map((d) => norm(d).map((x) => x * 0.95) as [number, number, number])
  const used = ord.reduce((a, b) => a + b, 0), multi = ord.some((o) => o > 1)
  const ligNames = [...new Set(ligands)].map((e) => `${ligands.filter((x) => x === e).length} ${EL[e].n.toLowerCase()}`).join(' and ')
  return {
    atoms, bonds, lp, source: 'vsepr', geom, angle, hyb: HYB[SN],
    steps: [
      `Parse ${pretty(shown)}: ${list(c)}.`,
      `Central atom: ${EL[centre].n.toLowerCase()} (${centre}). There is only one of it and it is the least electronegative atom that is not hydrogen, so everything else bonds to it.`,
      `${centre} brings ${V} valence electrons. Bonding to ${ligNames} uses ${used} of them${multi ? ', because oxygen, sulfur or nitrogen at the edge forms double or triple bonds when electrons are spare' : ''}.`,
      `${rem} electron${rem === 1 ? '' : 's'} left on ${centre}: ${E} lone pair${E === 1 ? '' : 's'}${odd ? ' and one unpaired electron, which counts as a half-domain' : ''}.`,
      `Steric number = ${n} bonded atom${n === 1 ? '' : 's'} + ${E + odd} lone domain${E + odd === 1 ? '' : 's'} = ${SN}, so ${centre} is ${HYB[SN]} hybridised.`,
      `${SN} electron domains spread as far apart as possible: ${DOMAIN[SN]}. ${lpN ? `Lone pairs take the roomiest positions and push harder than bonds, so the atoms you see form a ${geom.toLowerCase()} shape.` : `With no lone pairs the shape is ${geom.toLowerCase()} itself.`} Bond angle: ${angle}.`,
    ],
  }
}

const BASE = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug'
// Larger molecules: fetch a real 3D conformer from PubChem (only the formula is sent).
export async function buildPubChem(f: string, c: Counts, shown: string): Promise<Mol> {
  const r1 = await fetch(`${BASE}/compound/fastformula/${encodeURIComponent(f)}/cids/JSON`)
  if (!r1.ok) throw new Error('PubChem has no compound with that formula')
  const ids: number[] = (await r1.json()).IdentifierList?.CID ?? []
  if (!ids.length) throw new Error('PubChem has no compound with that formula')
  const cid = Math.min(...ids)
  const [r2, r3] = await Promise.all([fetch(`${BASE}/compound/cid/${cid}/JSON?record_type=3d`), fetch(`${BASE}/compound/cid/${cid}/property/Title/JSON`)])
  if (!r2.ok) throw new Error('PubChem has this compound but no 3D structure for it')
  const pc = (await r2.json()).PC_Compounds[0]
  const name: string = r3.ok ? (await r3.json()).PropertyTable?.Properties?.[0]?.Title ?? '' : ''
  const zs: number[] = pc.atoms.element, cf = pc.coords[0].conformers[0]
  const pts = zs.map((_, i) => [cf.x[i], cf.y[i], cf.z?.[i] ?? 0])
  const cen = [0, 1, 2].map((k) => pts.reduce((a, p) => a + p[k], 0) / pts.length)
  const atoms: Atom[] = zs.map((z, i) => ({ el: BY_Z[z] ?? 'C', x: (pts[i][0] - cen[0]) * S, y: (pts[i][1] - cen[1]) * S, z: (pts[i][2] - cen[2]) * S }))
  const bonds: Bond[] = pc.bonds ? pc.bonds.aid1.map((a: number, i: number) => ({ a: a - 1, b: pc.bonds.aid2[i] - 1, o: pc.bonds.order[i] })) : []
  const nb = atoms.map((_, i) => bonds.filter((b) => b.a === i || b.b === i).length)
  const carb = atoms.map((a, i) => (a.el === 'C' ? nb[i] : 0)).filter((x) => x)
  const h = { sp3: carb.filter((x) => x === 4).length, sp2: carb.filter((x) => x === 3).length, sp: carb.filter((x) => x === 2).length }
  const cnt = [1, 2, 3].map((o) => bonds.filter((b) => b.o === o).length)
  const hybTxt = [h.sp3 && `${h.sp3} sp³`, h.sp2 && `${h.sp2} sp²`, h.sp && `${h.sp} sp`].filter(Boolean).join(', ')
  return {
    atoms, bonds, lp: [], source: 'pubchem', name, cid, geom: 'Real 3D conformer', angle: 'varies per atom', hyb: hybTxt ? `carbons: ${hybTxt}` : 'see atoms',
    steps: [
      `Parse ${pretty(shown)}: ${list(c)}.`,
      'More than one atom could be the centre, so a single VSEPR shape cannot describe it. AmBEr asked PubChem, the open chemistry database, for compounds with this formula.',
      `Picked the best-known match: ${name || 'compound'} (CID ${cid}). Formulas can have isomers, so other compounds share this formula.`,
      `Loaded its 3D conformer: ${atoms.length} atoms and ${bonds.length} bonds (${cnt[0]} single, ${cnt[1]} double, ${cnt[2]} triple).`,
      carb.length ? `Each carbon's hybridisation follows from how many atoms it bonds to: four neighbours means sp³ (109.5°), three means sp² (120°), two means sp (180°). Here: ${hybTxt}.` : 'No carbon here, so read the shapes around each atom directly from the model.',
    ],
  }
}
