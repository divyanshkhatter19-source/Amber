import { useEffect, useRef, useState } from 'react'
import { PYQ } from './pyqData'
import { note } from './sound'

// A chapter's PYQ-style practice, one question at a time: a numbered rail shows where you are and how each
// answer went, the card slides to the next question, and the score fills as you go.
export default function PyqSection({ id, title }: { id: string; title?: string }) {
  const qs = PYQ[id]
  const [picks, setPicks] = useState<(number | null)[]>(() => (qs ?? []).map(() => null))
  const [cur, setCur] = useState(0), [dir, setDir] = useState(1)
  const root = useRef<HTMLElement>(null)
  useEffect(() => { setPicks((qs ?? []).map(() => null)); setCur(0) }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = root.current; if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect() } }, { threshold: 0.15 })
    io.observe(el); return () => io.disconnect()
  }, [id])
  if (!qs) return null
  const done = picks.filter((p) => p !== null).length, right = picks.filter((p, i) => p === qs[i].ok).length
  const Q = qs[cur], p = picks[cur]
  const go = (i: number) => { if (i < 0 || i >= qs.length || i === cur) return; setDir(i > cur ? 1 : -1); setCur(i); note(360 + i * 18) }
  const pick = (k: number) => {
    if (p !== null) return
    setPicks((ps) => ps.map((v, j) => (j === cur ? k : v)))
    note(k === Q.ok ? 700 : 200)
  }
  const nextOpen = () => { const i = picks.findIndex((v, j) => v === null && j !== cur); return i }
  const all = done === qs.length
  return (
    <section ref={root} className="pyq" id={`pyq-${id}`}>
      <div className="pyq-head">
        <div>
          <small className="tag"><i className="bond" />{title ? `${title} · ` : ''}PYQ-style practice</small>
          <h2 className="mega sm">Exam <em>questions</em></h2>
          <p className="lead">{qs.length} questions in the pattern of JEE, NEET and CBSE papers, inspired by past questions rather than copied from them. Answer one to see the reasoning.</p>
        </div>
        <div className={`pyq-score ${all ? 'full' : ''}`}>
          <b>{right}</b><span>/ {qs.length}</span>
          <small>{all ? (right === qs.length ? 'Full marks' : 'All answered') : done ? `${qs.length - done} left` : 'Not started'}</small>
          <i className="pyq-meter"><i style={{ width: `${(done / qs.length) * 100}%` }} /></i>
          {done > 0 && <button className="chip" onClick={() => { setPicks(qs.map(() => null)); setDir(-1); setCur(0) }}>Start over</button>}
        </div>
      </div>

      <nav className="pyq-rail" aria-label="Questions">
        {qs.map((q, i) => (
          <button key={i} className={`${i === cur ? 'on' : ''} ${picks[i] === null ? '' : picks[i] === q.ok ? 'ok' : 'no'}`} onClick={() => go(i)} aria-label={`Question ${i + 1}`}>{i + 1}</button>
        ))}
      </nav>

      <div className="pyq-stage">
        <article key={`${id}-${cur}`} className={`pyq-card panel ${dir > 0 ? 'from-r' : 'from-l'} ${p === null ? '' : p === Q.ok ? 'is-right' : 'is-wrong'}`}>
          <div className="pyq-meta"><span className="pyq-tag">{Q.tag}</span>{Q.ch && <span className="dim">{Q.ch}</span>}<span className="pyq-n">{cur + 1} / {qs.length}</span></div>
          <p className="pyq-q">{Q.q}</p>
          <div className="pyq-opts">
            {Q.o.map((o, k) => (
              <button key={k} className={`opt ${p === null ? '' : k === Q.ok ? 'good' : k === p ? 'bad' : 'dim'}`} disabled={p !== null} onClick={() => pick(k)} style={{ ['--k' as string]: k }}>
                <i>{'ABCD'[k]}</i>{o}
              </button>
            ))}
          </div>
          {p !== null && <p className="pyq-ex"><b>{p === Q.ok ? 'Correct.' : `Answer: ${'ABCD'[Q.ok]}.`}</b> {Q.ex}</p>}
          <div className="pyq-nav">
            <button className="chip" disabled={cur === 0} onClick={() => go(cur - 1)}>Previous</button>
            {p !== null && !all && <button className="btn" onClick={() => { const n = cur + 1 < qs.length && picks[cur + 1] === null ? cur + 1 : nextOpen(); if (n >= 0) go(n) }}>Next question</button>}
            {p === null && <button className="chip" disabled={cur === qs.length - 1} onClick={() => go(cur + 1)}>Skip</button>}
            {all && <span className="pyq-done">{right === qs.length ? 'Every one right.' : `${right} of ${qs.length} right. Tap a red number to revisit it.`}</span>}
          </div>
        </article>
      </div>
    </section>
  )
}
