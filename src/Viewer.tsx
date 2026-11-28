import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import Complex from './Complex'
import Arrows from './Arrows'
import Orbitals from './Orbitals'
import Entropy from './Entropy'
import Prereq from './Prereq'
import PyqSection from './Pyq'
import { glide } from './nav'
import { CLASS11, CLASS12 } from './chapters'
import { Mole, Periodic, Equil, Redox, Hydro, Solutions, Electro, Kinetics, DBlock, Alcohols, Carbonyl, Amines, Bio } from './Mods2'

export const MODS: [string, string, string, string][] = [['bond', '01', 'Bond Theatre', 'Class 11 · Ch 4 · Chemical Bonding'], ['complex', '02', 'Complex Builder', 'Class 12 · Ch 5 · Coordination Compounds'], ['arrows', '03', 'Curly Arrow Studio', 'Class 12 · Ch 6 · Haloalkanes · Class 11 · Ch 8'], ['orbitals', '04', 'Orbital Forge', 'Class 11 · Ch 2 · Structure of Atom'], ['entropy', '05', 'Entropy Arena', 'Class 11 · Ch 5 · Thermodynamics'], ['mole', '07', 'Mole Machine', 'Class 11 · Ch 1 · Some Basic Concepts'], ['periodic', '08', 'Periodic Pulse', 'Class 11 · Ch 3 · Periodicity'], ['equil', '09', 'Le Chatelier Lab', 'Class 11 · Ch 6 · Equilibrium'], ['redox', '10', 'Oxidation Detective', 'Class 11 · Ch 7 · Redox'], ['hydro', '11', 'Conformer Spinner', 'Class 11 · Ch 9 · Hydrocarbons'], ['solutions', '12', "Raoult's Mixer", 'Class 12 · Ch 1 · Solutions'], ['electro', '13', 'Cell Builder', 'Class 12 · Ch 2 · Electrochemistry'], ['kinetics', '14', 'Rate Racer', 'Class 12 · Ch 3 · Kinetics'], ['dblock', '15', 'Transition Palette', 'Class 12 · Ch 4 · d- and f-Block'], ['alcohols', '16', 'Acidity & Lucas', 'Class 12 · Ch 7 · Alcohols, Phenols, Ethers'], ['carbonyl', '17', 'Test-Tube Bench', 'Class 12 · Ch 8 · Aldehydes, Ketones, Acids'], ['amines', '18', 'Amine Bench', 'Class 12 · Ch 9 · Amines'], ['bio', '19', 'Peptide Builder', 'Class 12 · Ch 10 · Biomolecules'], ['prereq', '06', 'Prereq Map', 'All chapters']]
// Chemical Bonding's lesson is the Bond Theatre on the main page; its chapter page sends you there and holds the PYQs
function BondPage() {
  return (
    <section className="studio bond-page">
      <small className="tag"><i className="bond" />Class 11 · Ch 4 · Chemical Bonding and Molecular Structure</small>
      <h2 className="mega sm">Why water <em>bends</em></h2>
      <p className="lead">VSEPR, lone pairs, hybridisation and bond angles, told through one molecule. The Bond Theatre lets you predict the angle, toggle the lone pairs and watch the shape respond.</p>
      <div className="bond-page-go">
        <button className="btn" onClick={() => dispatchEvent(new CustomEvent('viewer-close', { detail: '.story' }))}>Play the Bond Theatre</button>
        <button className="btn ghost" onClick={() => dispatchEvent(new CustomEvent('viewer-close', { detail: '#lab' }))}>Build a molecule in the Lab</button>
      </div>
    </section>
  )
}

// Prev / Next walk the book in NCERT order (Class 11 Ch 1 → Class 12 Ch 10), then the Prereq Map.
// Curly Arrow Studio covers two chapters, so it appears at both of its places.
const SLOTS = [
  ...[...CLASS11.map((c) => ({ c, k: 11 })), ...CLASS12.map((c) => ({ c, k: 12 }))]
    .filter(({ c }) => c.mod && MODS.some((x) => x[0] === c.mod))
    .map(({ c, k }) => ({ m: c.mod as string, lab: `Class ${k} · Ch ${c.n} · ${c.t}` })),
  { m: 'prereq', lab: 'All chapters' },
]
const SEQ = SLOTS.map((x) => x.m)

const VIEW: Record<string, React.ReactNode> = { bond: <BondPage />, complex: <Complex />, arrows: <Arrows />, orbitals: <Orbitals />, entropy: <Entropy />, prereq: <Prereq />, mole: <Mole />, periodic: <Periodic />, equil: <Equil />, redox: <Redox />, hydro: <Hydro />, solutions: <Solutions />, electro: <Electro />, kinetics: <Kinetics />, dblock: <DBlock />, alcohols: <Alcohols />, carbonyl: <Carbonyl />, amines: <Amines />, bio: <Bio /> }

// The tapped chapter card grows into the full page (and shrinks back on close); Prev/Next slide chapters sideways.
export default function Viewer({ id, origin, onClose, onNav }: { id: string; origin: DOMRect | null; onClose: () => void; onNav: (id: string) => void }) {
  const el = useRef<HTMLDivElement>(null), tint = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null)
  const closing = useRef(false)
  const [dir, setDir] = useState(0)
  const i = MODS.findIndex((m) => m[0] === id)
  const [pos, setPos] = useState(() => Math.max(0, SEQ.indexOf(id)))
  useEffect(() => { if (SEQ[pos] !== id) setPos(Math.max(0, SEQ.indexOf(id))) }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  const clipFrom = () => origin
    ? `inset(${origin.top}px ${innerWidth - origin.right}px ${innerHeight - origin.bottom}px ${origin.left}px round 16px)`
    : 'inset(100% 0px 0px 0px round 24px)'
  useLayoutEffect(() => {
    gsap.fromTo(el.current, { clipPath: clipFrom() }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 0.8, ease: 'expo.inOut' })
    gsap.fromTo(tint.current, { opacity: origin ? 1 : 0 }, { opacity: 0, duration: 0.6, delay: 0.35, ease: 'power2.out' })
    gsap.fromTo(bar.current, { y: -40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, delay: 0.55, ease: 'expo.out' })
    gsap.fromTo(body.current, { y: 90, opacity: 0, filter: 'blur(10px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.8, delay: 0.45, ease: 'expo.out' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const close = () => {
    if (closing.current) return; closing.current = true
    gsap.to([body.current, bar.current], { opacity: 0, y: 40, duration: 0.3, ease: 'power2.in' })
    gsap.to(tint.current, { opacity: origin ? 1 : 0, duration: 0.3, delay: 0.25 })
    gsap.to(el.current, { clipPath: clipFrom(), duration: 0.65, delay: 0.15, ease: 'expo.inOut', onComplete: onClose })
  }
  const go = (d: number) => { const n = (pos + d + SEQ.length) % SEQ.length; setDir(d); setPos(n); el.current?.scrollTo({ top: 0 }); onNav(SEQ[n]) }
  // a chapter page can close itself and send you to a part of the main page
  useEffect(() => {
    const f = (e: Event) => { const to = (e as CustomEvent).detail as string; close(); setTimeout(() => glide(to, { center: false }), 900) }
    addEventListener('viewer-close', f); return () => removeEventListener('viewer-close', f)
  })
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  })
  return (
    <div ref={el} className="mv" data-lenis-prevent>
      <div ref={tint} className="mv-tint" />
      <div ref={bar} className="mv-bar glass">
        <span className="mono" key={`${id}-${pos}`}>{MODS[i][2]} · {SLOTS[pos]?.m === id ? SLOTS[pos].lab : MODS[i][3]}</span>
        <div>
          <button className="chip" onClick={() => go(-1)}>Prev</button>
          <button className="chip" onClick={() => go(1)}>Next</button>
          <button className="chip on" onClick={close}>Close</button>
        </div>
      </div>
      <div ref={body}><div className={`mv-body ${dir > 0 ? 'from-r' : dir < 0 ? 'from-l' : ''}`} key={id}>{VIEW[id]}<div className="studio pyq-studio"><PyqSection id={id} title={(SLOTS[pos]?.m === id ? SLOTS[pos].lab : MODS[i][3]).split(' · ').slice(0, 2).join(' · ')} /></div></div></div>
    </div>
  )
}
