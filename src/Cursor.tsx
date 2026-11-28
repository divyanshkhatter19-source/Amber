import { useEffect, useRef } from 'react'
import { cur } from './pointer'

const HOT = 'button,a,.card,.chip,.fb,input,.opt,summary,[role=button],.lig,canvas'
// The orange arrow is the pointer itself (tip exactly on the mouse). It leans with movement,
// grows over anything clickable and squishes on press. cur.x/y still trail behind as the heavy mass for the grid fold.
export default function Cursor() {
  const arrow = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let tilt = 0, sc = 1, lastX = 0
    const mv = (e: PointerEvent) => {
      cur.tx = e.clientX; cur.ty = e.clientY; cur.on = true
      if (cur.x < -900) { cur.x = cur.tx; cur.y = cur.ty }
      cur.hot = !!(e.target as HTMLElement).closest?.(HOT)
    }
    const dn = () => { cur.down = true; cur.imp = 0.45 }, up = () => { cur.down = false }
    const lv = () => { cur.on = false }
    addEventListener('pointermove', mv); addEventListener('pointerdown', dn); addEventListener('pointerup', up); document.addEventListener('pointerleave', lv)
    let raf = 0
    const loop = () => {
      const dx = cur.tx - cur.x, dy = cur.ty - cur.y
      cur.x += dx * 0.1; cur.y += dy * 0.1
      cur.speed += (Math.hypot(dx, dy) - cur.speed) * 0.2; cur.imp *= 0.93
      const vx = cur.tx - lastX; lastX = cur.tx
      tilt += (Math.max(-18, Math.min(18, vx * 0.9)) - tilt) * 0.2
      sc += ((cur.down ? 0.82 : cur.hot ? 1.22 : 1) - sc) * 0.25
      if (arrow.current) {
        arrow.current.style.transform = `translate3d(${cur.tx - 4.7}px,${cur.ty - 3.5}px,0) rotate(${tilt}deg) scale(${sc})`
        arrow.current.style.opacity = cur.on ? '1' : '0'
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', mv); removeEventListener('pointerdown', dn); removeEventListener('pointerup', up); document.removeEventListener('pointerleave', lv) }
  }, [])
  return (
    <div ref={arrow} className="cur-arrow">
      <svg width="28" height="28" viewBox="0 0 24 24"><path d="M4 3l7 17 2.5-7L21 10.5 4 3Z" fill="#ff9a3c" stroke="#0b1033" strokeWidth="1.6" strokeLinejoin="round" /></svg>
    </div>
  )
}
