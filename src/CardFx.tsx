import { useEffect, useRef } from 'react'

export type Ptr = { x: number; y: number; in: boolean }
export function CardFx({ hue, ptr }: { hue: number; ptr: React.MutableRefObject<Ptr> }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = cv.current!, ctx = c.getContext('2d')!
    let w = 0, h = 0, raf = 0
    const fit = () => { w = c.clientWidth; h = c.clientHeight; c.width = w * 1.5; c.height = h * 1.5 }
    fit()
    const P = Array.from({ length: 34 }, (_, i) => ({ x: w * 0.75, y: h * 0.4, a: Math.random() * 6.28, r: 20 + Math.random() * Math.min(w, h) * 0.32, s: (0.3 + Math.random() * 0.7) * (i % 2 ? 1 : -1), z: 1 + Math.random() * 1.8 }))
    const t0 = performance.now()
    let a = 0
    const loop = (now: number) => {
      const T = (now - t0) / 1000
      a += ((ptr.current.in ? 1 : 0) - a) * 0.12
      ctx.setTransform(1.5, 0, 0, 1.5, 0, 0); ctx.clearRect(0, 0, w, h)
      if (a < 0.02) { raf = requestAnimationFrame(loop); return }
      ctx.globalAlpha = a
      const cx = ptr.current.in ? ptr.current.x : w * 0.75, cy = ptr.current.in ? ptr.current.y : h * 0.4
      for (const p of P) {
        const k = ptr.current.in ? 0.5 : 1
        const tx = cx + Math.cos(p.a + T * p.s) * p.r * k, ty = cy + Math.sin(p.a + T * p.s) * p.r * 0.7 * k
        p.x += (tx - p.x) * 0.07; p.y += (ty - p.y) * 0.07
      }
      ctx.lineWidth = 1
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const d = Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y)
        if (d < 46) { ctx.strokeStyle = `hsla(${hue},80%,70%,${(1 - d / 46) * 0.35})`; ctx.beginPath(); ctx.moveTo(P[i].x, P[i].y); ctx.lineTo(P[j].x, P[j].y); ctx.stroke() }
      }
      for (const p of P) { ctx.fillStyle = `hsla(${hue},85%,68%,.9)`; ctx.beginPath(); ctx.arc(p.x, p.y, p.z, 0, 6.28); ctx.fill() }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    addEventListener('resize', fit)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', fit) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <canvas ref={cv} className="cfx" />
}
