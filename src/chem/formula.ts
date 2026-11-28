import { EL } from './elements'

const SUB = '₀₁₂₃₄₅₆₇₈₉'
export type Counts = Record<string, number>

// accepts H2O, H₂O, C2H5OH, Ca(OH)2, CuSO4·5H2O style input
export function parseFormula(raw: string): { counts: Counts; clean: string } {
  const clean = raw.trim().replace(/[₀-₉]/g, (d) => String(SUB.indexOf(d))).replace(/\s+/g, '').replace(/[·*.]/g, '·')
  if (!clean) throw new Error('Type a formula, for example NH3')
  const parts = clean.split('·'), total: Counts = {}
  for (const part of parts) {
    const lead = part.match(/^(\d+)/), mult = lead ? +lead[1] : 1, body = lead ? part.slice(lead[1].length) : part
    const stack: Counts[] = [{}]
    let i = 0
    while (i < body.length) {
      const ch = body[i]
      if (ch === '(' || ch === '[') { stack.push({}); i++; continue }
      if (ch === ')' || ch === ']') {
        i++; const m = body.slice(i).match(/^\d+/); const k = m ? +m[0] : 1; if (m) i += m[0].length
        const top = stack.pop(); if (!top || !stack.length) throw new Error('Brackets do not match')
        for (const [e, n] of Object.entries(top)) stack[stack.length - 1][e] = (stack[stack.length - 1][e] || 0) + n * k
        continue
      }
      const m = body.slice(i).match(/^([A-Z][a-z]?)(\d*)/)
      if (!m) throw new Error(`Could not read "${body.slice(i)}". Use element symbols like H, O, Cl`)
      if (!EL[m[1]]) throw new Error(`"${m[1]}" is not an element we know`)
      const n = m[2] ? +m[2] : 1
      stack[stack.length - 1][m[1]] = (stack[stack.length - 1][m[1]] || 0) + n
      i += m[0].length
    }
    if (stack.length !== 1) throw new Error('Brackets do not match')
    for (const [e, n] of Object.entries(stack[0])) total[e] = (total[e] || 0) + n * mult
  }
  return { counts: total, clean }
}
// Hill order: C, then H, then alphabetical; without carbon, everything alphabetical
export function hill(c: Counts) {
  const keys = Object.keys(c).sort()
  const ord = c.C ? ['C', ...(c.H ? ['H'] : []), ...keys.filter((k) => k !== 'C' && k !== 'H')] : keys
  return ord.map((k) => k + (c[k] > 1 ? c[k] : '')).join('')
}
export const pretty = (f: string) => f.replace(/(?<=[A-Za-z)\]])(\d+)/g, (d) => [...d].map((x) => SUB[+x]).join(''))
export const molarMass = (c: Counts) => Object.entries(c).reduce((a, [e, n]) => a + EL[e].m * n, 0)
