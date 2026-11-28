import type Lenis from 'lenis'
import gsap from 'gsap'

// App hands its Lenis instance over here, so any part of the page can glide somewhere on the same clock
export const nav = { lenis: null as Lenis | null }

let veil: HTMLDivElement | null = null
const expo = (t: number) => (t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2)

// Glide to a place on the page: a warp veil (streaks plus a slight blur) rides the jump, then the
// destination lands with a lime pulse so the eye knows where to look.
export function glide(target: string | HTMLElement, o: { pulse?: string | HTMLElement; center?: boolean; then?: () => void } = {}) {
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
  if (!el) return
  const r = el.getBoundingClientRect(), navH = 64
  const fits = (o.center ?? true) && r.height < innerHeight - navH - 40
  const offset = fits ? -(navH + (innerHeight - navH - r.height) / 2) : -navH - 24
  const dist = Math.abs(r.top + offset)
  const dur = Math.min(2.1, 0.9 + dist / 3500)
  if (!veil) { veil = document.createElement('div'); veil.className = 'warp'; document.body.appendChild(veil) }
  veil.classList.toggle('up', r.top < 0)
  gsap.killTweensOf(veil)
  if (dist > 200) gsap.timeline().to(veil, { opacity: 1, duration: dur * 0.3, ease: 'power2.out' }).to(veil, { opacity: 0, duration: dur * 0.45, ease: 'power2.in' }, dur * 0.5)
  const land = () => {
    const p = typeof o.pulse === 'string' ? document.querySelector<HTMLElement>(o.pulse) : o.pulse ?? el
    if (p) { p.classList.remove('land'); void p.offsetWidth; p.classList.add('land'); setTimeout(() => p.classList.remove('land'), 1600) }
    o.then?.()
  }
  if (nav.lenis) nav.lenis.scrollTo(el, { offset, duration: dur, easing: expo, onComplete: land })
  else { scrollTo({ top: scrollY + r.top + offset, behavior: 'smooth' }); setTimeout(land, dur * 1000) }
}
