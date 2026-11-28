import { useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)
import Genesis from './Genesis'
import Journey, { J } from './Journey'
import Lab from './Lab'
import Symbolic from './Symbolic'
import Background from './Background'
import Viewer from './Viewer'
import { HeroFloaters } from './Floaters'
import { lazy, Suspense } from 'react'
const ChatBot = lazy(() => import('./ChatBot'))
import { CardFx, type Ptr } from './CardFx'
import Cursor from './Cursor'
import { note, setMuted, isMuted } from './sound'
import { nav } from './nav'
import { CLASS11, CLASS12, HUE, CHAPTER_NAMES } from './chapters'

const EXAMS = ['JEE Main', 'JEE Advanced', 'CBSE Boards', 'ISC Boards', 'NCERT', 'NEET-UG', 'Class 11', 'Class 12', 'PYQs', 'CUET-UG']

type M = { id: string; n: string; t: string; d: string; hue: number; k: string; cta?: string }
let scrollTimer = 0
const go = (sel: string) => document.querySelector(sel)?.scrollIntoView({ behavior: 'smooth' })

// Bond Theatre's last step: put the lone-pair idea to work on other molecules
const QS = [
  { q: 'Ammonia, NH₃, has three bonds and one lone pair on nitrogen. What is its H–N–H angle?', o: ['109.5°', '107°', '104.5°', '120°'], ok: 1, ex: 'One lone pair squeezes the bonds less than the two in water, so NH₃ sits in between at 107°.' },
  { q: 'Methane, CH₄, has four bonds and no lone pairs. What is its H–C–H angle?', o: ['109.5°', '107°', '104.5°', '90°'], ok: 0, ex: 'With no lone pairs pushing, the four bond pairs spread out evenly: a perfect tetrahedron at 109.5°.' },
  { q: 'Which of these has the smallest bond angle?', o: ['CH₄', 'NH₃', 'H₂O'], ok: 2, ex: 'More lone pairs, more squeeze: H₂O (two) 104.5° < NH₃ (one) 107° < CH₄ (none) 109.5°.' },
]
function QuickCheck() {
  const [i, setI] = useState(0), [pick, setPick] = useState<number | null>(null), Q = QS[i]
  return <>
    <small><i className="bond" />Quick check · {i + 1} of {QS.length}</small>
    <h2><Split text="Now *you* try" /></h2>
    <p className="quiz-q">{Q.q}</p>
    <div className="quiz-o">{Q.o.map((o, k) => <button key={o} className={`opt ${pick !== null ? (k === Q.ok ? 'good' : k === pick ? 'bad' : '') : ''}`} onClick={() => { if (pick === null) { setPick(k); note(k === Q.ok ? 660 : 220) } }}>{o}</button>)}</div>
    {pick !== null && <p className="ex">{pick === Q.ok ? '✓ ' : '✗ '}{Q.ex}</p>}
    {pick !== null && <button className="chip" onClick={() => { setI((i + 1) % QS.length); setPick(null) }}>Next question</button>}
  </>
}

function Split({ text }: { text: string }) {
  let i = 0
  return <>{text.split(' ').map((raw, wi) => {
    const it = raw.startsWith('*') && raw.endsWith('*'), w = it ? raw.slice(1, -1) : raw
    return <span className={`w${it ? ' it' : ''}`} key={wi}>{[...w].map((ch, ci) => <span className="l" key={ci} style={{ ['--i' as string]: i++ }}>{ch}</span>)}{'\u00a0'}</span>
  })}</>
}

function LogoBadge() {
  const el = useRef<HTMLButtonElement>(null)
  const [rip, setRip] = useState(0)
  const move = (e: React.PointerEvent) => {
    const r = el.current!.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = el.current!.style
    s.setProperty('--mx', x + 'px'); s.setProperty('--my', y + 'px'); s.setProperty('--ry', ((x / r.width - 0.5) * 22).toFixed(1) + 'deg'); s.setProperty('--rx', ((0.5 - y / r.height) * 16).toFixed(1) + 'deg')
  }
  const leave = () => { const s = el.current!.style; s.setProperty('--rx', '0deg'); s.setProperty('--ry', '0deg'); s.setProperty('--mx', '-999px') }
  return (
    <button ref={el} className="logo-b" aria-label="AmBEr, back to top" onPointerMove={move} onPointerLeave={leave}
      onClick={() => { setRip(rip + 1); note(330 + Math.random() * 330); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
      <span className="wm">{[['A', 0], ['m', 1], ['BE', 0], ['r', 1]].map(([t, it], k) => {
        const letters = [...(t as string)].map((c, j) => <span className="lt" key={j} style={{ ['--i' as string]: k * 2 + j }}>{c}</span>)
        return it ? <em key={k}>{letters}</em> : <span key={k}>{letters}</span>
      })}</span>
      {rip > 0 && <span key={rip} className="rip" />}
    </button>
  )
}

function Row({ items, rev }: { items: string[]; rev?: boolean }) {
  const row = [...items, ...items, ...items, ...items]
  return (
    <div className={`marquee ${rev ? 'rev' : ''}`} aria-hidden="true">
      <div className="track">{row.map((t, i) => <span className="pill glass" key={i}><i />{t}</span>)}</div>
    </div>
  )
}

function Card({ m, open }: { m: M; open: (id: string, rect?: DOMRect) => void }) {
  const el = useRef<HTMLButtonElement>(null)
  const ptr = useRef<Ptr>({ x: 0, y: 0, in: false })
  const move = (e: React.PointerEvent) => {
    const r = el.current!.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top
    ptr.current = { x, y, in: true }
    const s = el.current!.style
    s.setProperty('--mx', x + 'px'); s.setProperty('--my', y + 'px')
    s.setProperty('--ry', ((x / r.width - 0.5) * 10).toFixed(2) + 'deg'); s.setProperty('--rx', ((0.5 - y / r.height) * 8).toFixed(2) + 'deg')
  }
  const leave = () => { ptr.current.in = false; const s = el.current!.style; s.setProperty('--rx', '0deg'); s.setProperty('--ry', '0deg'); s.setProperty('--mx', '-999px') }
  return (
    <div className={`cardw rv ${m.k}`}>
      <button ref={el} data-mod={m.id} className="card glass" onPointerMove={move} onPointerLeave={leave} onClick={(e) => open(m.id, e.currentTarget.getBoundingClientRect())}>
        <CardFx hue={m.hue} ptr={ptr} />
        <span className="n">{m.n}</span><h3>{m.t}</h3><p>{m.d}</p><span className="st">{m.cta ?? 'Open module'}</span>
      </button>
    </div>
  )
}

export default function App() {
  const [done, setDone] = useState(false)
  const [lp, setLp] = useState(true)
  const [angle, setAngle] = useState(104.5)
  const [mute, setMute] = useState(false)
  const [cls, setCls] = useState<11 | 12>(11)
  const [lens, setLens] = useState<'cbse' | 'jee' | 'neet'>('cbse')
  const [view, setView] = useState<string | null>(null)
  const [origin, setOrigin] = useState<DOMRect | null>(null)
  const [chat, setChat] = useState(false)
  const fly = useRef(0)
  const heroEl = useRef<HTMLElement>(null)
  const txt = useRef<HTMLDivElement>(null)
  const storyEl = useRef<HTMLElement>(null)
  const storyProg = useRef(0)

  const open = (id: string, rect?: DOMRect) => {
    setOrigin(rect ?? null); setView(id); note(240)
  }

  useEffect(() => {
    const on = () => {
      const el = heroEl.current; if (!el) return
      const f = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / (el.offsetHeight - innerHeight + 64)))
      fly.current = f
      const doc = document.documentElement, prog = Math.min(1, scrollY / Math.max(1, doc.scrollHeight - innerHeight))
      doc.style.setProperty('--scroll', prog.toFixed(4))
      doc.classList.add('scrolling'); clearTimeout(scrollTimer); scrollTimer = window.setTimeout(() => doc.classList.remove('scrolling'), 900)
      const pct = document.querySelector('.scroll-bar .pct'); if (pct) pct.textContent = prog > 0.995 ? 'Reaction complete' : `${Math.round(prog * 100)}% reacted`
      const sEl = storyEl.current
      if (sEl) { const r = sEl.getBoundingClientRect(); storyProg.current = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))); J.storyIn = Math.min(1, Math.max(0, (innerHeight - r.top) / innerHeight)) }
      J.hero = f; J.story = storyProg.current
      // where the Lab stage card is: the travelling molecule lands in it as it reaches the middle of the screen
      const st = document.querySelector<HTMLElement>('.lab-stage')
      if (st) { const r = st.getBoundingClientRect(); J.labX = r.left + r.width / 2; J.labY = r.top + r.height / 2; J.labH = r.height; J.labBig = st.classList.contains('big'); J.lab = Math.min(1, Math.max(0, 1 - (J.labY - innerHeight / 2) / (innerHeight * 0.9))) }
      if (txt.current) { txt.current.style.opacity = String(Math.max(0, 1 - f * 2.6)); txt.current.style.transform = `translateY(${-f * 70}px)` }
    }
    on(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on)
    const poll = setInterval(on, 400)
    let lastPanel: HTMLElement | null = null
    const ptrMove = (e: PointerEvent) => {
      const pn = (e.target as HTMLElement).closest?.('.panel') as HTMLElement | null
      if (lastPanel && lastPanel !== pn) { const s = lastPanel.style; s.setProperty('--rx', '0deg'); s.setProperty('--ry', '0deg'); s.setProperty('--mx', '-999px') }
      if (pn) {
        const r = pn.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = pn.style
        s.setProperty('--mx', x + 'px'); s.setProperty('--my', y + 'px')
        if (!pn.classList.contains('canvas')) { s.setProperty('--ry', ((x / r.width - 0.5) * 4).toFixed(2) + 'deg'); s.setProperty('--rx', ((0.5 - y / r.height) * 3).toFixed(2) + 'deg') }
      }
      lastPanel = pn
      const r = document.documentElement.style
      r.setProperty('--px', ((e.clientX / innerWidth - 0.5) * 2).toFixed(3)); r.setProperty('--py', ((e.clientY / innerHeight - 0.5) * 2).toFixed(3))
    }
    const ext = (e: Event) => open((e as CustomEvent).detail)
    addEventListener('pointermove', ptrMove); addEventListener('open-module', ext)
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); clearInterval(poll); removeEventListener('pointermove', ptrMove); removeEventListener('open-module', ext) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => { document.body.style.overflow = view ? 'hidden' : '' }, [view])


  useEffect(() => {
    if (!done) return
    // one clock: Lenis smooth scroll is driven by GSAP's ticker and feeds ScrollTrigger, so nothing drifts
    const lenis = new Lenis({ lerp: 0.085 })
    nav.lenis = lenis
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (t: number) => lenis.raf(t * 1000)
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0)
    const ctx = gsap.context(() => {
      // reveals follow the scroll (and rewind on the way back) instead of firing once on a timer
      gsap.utils.toArray<HTMLElement>('.rv').forEach((el) => {
        if (el.classList.contains('step') || el.closest('.grid.ch')) return
        el.classList.add('in')
        gsap.fromTo(el, { y: 70, opacity: 0, filter: 'blur(10px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 62%', scrub: 0.6 } })
      })
      // Bond Theatre steps keep their staged reveal, triggered by scroll position
      gsap.utils.toArray<HTMLElement>('.story .step').forEach((el) => ScrollTrigger.create({ trigger: el, start: 'top 75%', onEnter: () => el.classList.add('in') }))
      // page sections open from an inset dark tile into the full page, scrubbed to the scroll
      gsap.utils.toArray<HTMLElement>('.sec-grow').forEach((sec) => {
        gsap.fromTo(sec, { '--gi': '7vw', '--gt': '64px', '--gr': '28px', '--ga': 0.92 }, { '--gi': '0vw', '--gt': '0px', '--gr': '0px', '--ga': 0, ease: 'power2.out', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 12%', scrub: 0.5 } })
      })
    })
    return () => { gsap.ticker.remove(tick); nav.lenis = null; lenis.destroy(); ctx.revert() }
  }, [done])

  const firstGrid = useRef(true)
  useEffect(() => {
    if (!done) return
    const cards = gsap.utils.toArray<HTMLElement>('.grid.ch .cardw')
    cards.forEach((c) => c.classList.add('in'))
    if (!firstGrid.current) { gsap.fromTo(cards, { opacity: 0, y: 30, rotateX: -25 }, { opacity: 1, y: 0, rotateX: 0, duration: 0.6, ease: 'expo.out', stagger: 0.035 }); return }
    firstGrid.current = false
    const ctx = gsap.context(() => {
      gsap.fromTo(cards, {
        x: () => gsap.utils.random(-45, 45) + 'vw', y: () => gsap.utils.random(20, 90) + 'vh', rotate: () => gsap.utils.random(-70, 70),
        rotateX: () => gsap.utils.random(-60, 60), scale: () => gsap.utils.random(0.35, 0.7), opacity: 0,
      }, {
        x: 0, y: 0, rotate: 0, rotateX: 0, scale: 1, opacity: 1, ease: 'power3.out', stagger: { each: 0.04, from: 'random' },
        scrollTrigger: { trigger: '.grid.ch', start: 'top 100%', end: 'top 30%', scrub: 0.8 },
      })
    })
    return () => ctx.revert()
  }, [done, cls, lens])

  const toggle = () => { setLp(!lp); setAngle(lp ? 109.5 : 104.5); note(lp ? 660 : 440) }

  return (
    <>
      <Background />
      <Journey angle={angle} lp={lp} />
      <Cursor />
      {!done && <Genesis onDone={() => setDone(true)} onReveal={() => document.documentElement.classList.add('revealed')} />}

      <div className="scroll-bar" aria-hidden="true">
        <i className="fill" />
        <span className="rider"><svg width="26" height="22" viewBox="0 0 26 22"><line x1="13" y1="9" x2="5" y2="16" stroke="#e8ecf4" strokeWidth="2.4" /><line x1="13" y1="9" x2="21" y2="16" stroke="#e8ecf4" strokeWidth="2.4" /><circle cx="13" cy="8" r="6" fill="#ff5a3c" /><circle cx="5" cy="16" r="4" fill="#fff" /><circle cx="21" cy="16" r="4" fill="#fff" /></svg></span>
        <b className="pct">0% reacted</b>
      </div>
      <nav className="nav">
        <div className="nav-l">
          <button className="mute" aria-label={mute ? 'Unmute' : 'Mute'} onClick={() => { setMute(!mute); setMuted(!isMuted()) }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 5 6 9H3v6h3l5 4V5Z" />{mute ? <path d="m16 9 5 6m0-6-5 6" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />}
            </svg>
          </button>
        </div>
        <LogoBadge />
        <div className="nav-r">
          <button className="lk" onClick={() => go('.mods')}>Chapters</button>
          <button className="lk" onClick={() => open('prereq')}>Prerequisites</button>
        </div>
      </nav>

      <header className="hero" ref={heroEl}>
        <div className="hero-stick">
          <HeroFloaters onOpenChat={() => setChat(true)} />
          <div className="hero-text" ref={txt}>
            <h1 className="mega split"><Split text="See *why* water bends at 104.5°" /></h1>
            <p className="sub">Chemistry you can see, chapter by chapter. Follow the NCERT chapter list for Class 11 and 12, and switch between the board, JEE and NEET views of the same idea.</p>
            <div className="cta">
              <button className="btn" onClick={() => go('.story')}>Open Bond Theatre</button>
              <button className="btn ghost" onClick={() => go('#lab')}>Build any molecule</button>
            </div>
          </div>
          <span className="cap">Drag the badges · hover and click the atoms · scroll to fly into the cloud</span>
        </div>
      </header>

      <Row items={EXAMS} />
      <Row items={CHAPTER_NAMES} rev />

      <section className="story sec-grow" ref={storyEl}>
        <div className="steps">
          <div className="step rv"><small><i className="bond" />Class 11 · Ch 4 · Chemical Bonding · Bond Theatre</small><h2><Split text="Predict *first*" /></h2><p>Oxygen has four electron pairs. If all four were bonds, the shape would be a perfect tetrahedron at 109.5°. Is water 109.5°? Decide, then keep scrolling.</p></div>
          <div className="step rv"><h2><Split text="Lone pairs repel *harder*" /></h2><p>Lone pairs sit closer to the nucleus than bonding pairs, so they push the O–H bonds together. Flip the switch and compare.</p>
            <button className="btn" onClick={toggle}>{lp ? 'Remove lone pairs' : 'Restore lone pairs'}</button>
            <label className="slider"><span>Or drag the angle yourself</span><input type="range" min="90" max="125" step="0.5" value={angle} onChange={(e) => setAngle(+e.target.value)} /></label>
            <p className="big" key={angle}>{angle.toFixed(1)}°</p>
          </div>
          <div className="step rv">
            <small><i className="bond" />Three levels, in sync</small>
            <h2><Split text="One idea, *three* views" /></h2>
            <div className="tri">
              <div className="glass"><h4>Macroscopic</h4><p>Water is bent and polar, so it is a liquid with a high boiling point.</p></div>
              <div className="glass"><h4>Submicroscopic</h4><p>The 3D model beside this text, rotating live.</p></div>
              <div className="glass"><h4>Symbolic</h4>
                <Symbolic angle={angle} lp={lp} />
                <p>∠HOH = <b>{angle.toFixed(1)}°</b></p></div>
            </div>
          </div>
          <div className="step rv quiz"><QuickCheck /></div>
        </div>
      </section>

      <Lab />

      <section className="mods sec-grow">
        <small className="tag"><i className="bond" />Chapters as listed by CBSE (NCERT)</small>
        <h2 className="mega sm rv" style={{ marginTop: 12 }}>Pick your <em>chapter</em></h2>
        <p className="lead">Same chapters as your book. Chapters with a live module glow and open full screen. Switch the lens to see how the same idea is asked in boards, JEE and NEET.</p>
        <div className="ctl">
          <div>{([11, 12] as const).map((c) => <button key={c} className={`chip ${cls === c ? 'on' : ''}`} onClick={() => setCls(c)}>Class {c}</button>)}</div>
          <div>
            <button className={`chip ${lens === 'cbse' ? 'on' : ''}`} onClick={() => setLens('cbse')}>CBSE boards</button>
            <button className={`chip ${lens === 'jee' ? 'on' : ''}`} onClick={() => setLens('jee')}>JEE Main and Advanced</button>
            <button className={`chip ${lens === 'neet' ? 'on' : ''}`} onClick={() => setLens('neet')}>NEET-UG</button>
          </div>
        </div>
        <div className="grid ch" key={cls + lens}>
          {(cls === 11 ? CLASS11 : CLASS12).map((c) => c.mod
            ? <Card key={c.n} open={open} m={{ id: c.mod, n: `Ch ${c.n}`, t: c.t, d: c[lens] ?? '', hue: HUE[c.mod], k: '', cta: `${c.cta} · open` }} />
            : <div key={c.n} className="cardw rv"><div className="card soon glass"><span className="n">Ch {c.n}</span><h3>{c.t}</h3><p>Interactive module coming</p></div></div>)}
          <Card open={open} m={{ id: 'prereq', n: 'All chapters', t: 'Prereq Map', d: 'Stuck on a chapter? Name it and we test the earlier chapters it depends on, then show where to start.', hue: HUE.prereq, k: 'wide', cta: 'Prereq Map · open' }} />
        </div>
        <p className="dim note2">Chapter list follows the rationalised NCERT books for 2023–24. JEE also covers topics that are not in the current CBSE list. Check the latest official syllabus before relying on either.</p>
      </section>

      <footer>AmBEr · Built for Caffeine Code, EdTech track</footer>

      {view && <Viewer id={view} origin={origin} onClose={() => setView(null)} onNav={(v) => { setOrigin(null); setView(v) }} />}
      {chat && <Suspense fallback={null}><ChatBot onClose={() => setChat(false)} /></Suspense>}
    </>
  )
}
