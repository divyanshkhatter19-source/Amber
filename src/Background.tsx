import { useEffect, useRef } from 'react'
import { cur } from './pointer'
import { fabric } from './fabric'

// Just a faded blueprint grid that folds toward the cursor.
export default function Background() {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = cv.current!, ctx = c.getContext('2d')!
    let w = 0, h = 0, dpr = 1, raf = 0
    const fit = () => { dpr = Math.min(devicePixelRatio || 1, 1.5); w = innerWidth; h = innerHeight; c.width = w * dpr; c.height = h * dpr }
    fit(); addEventListener('resize', fit)
    const loop = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h)
      fabric(ctx, w, h, 56, 'rgba(255,255,255,.075)')
      if (cur.on) {
        const g = ctx.createRadialGradient(cur.x, cur.y, 0, cur.x, cur.y, 240); g.addColorStop(0, 'rgba(4,8,60,.22)'); g.addColorStop(1, 'rgba(4,8,60,0)')
        ctx.fillStyle = g; ctx.fillRect(cur.x - 240, cur.y - 240, 480, 480)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', fit) }
  }, [])
  return <canvas ref={cv} className="bg" />
}
