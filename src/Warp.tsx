import { useEffect, useRef } from 'react'

const DUR = 0.95
export default function Warp({ x, y, onMid, onEnd }: { x: number; y: number; onMid: () => void; onEnd: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = cv.current!, ctx = c.getContext('2d')!, w = innerWidth, h = innerHeight, diag = Math.hypot(w, h)
    c.width = w; c.height = h
    const P = Array.from({ length: 320 }, () => ({ a: Math.random() * 6.2832, r: Math.random() * 40, v: 2 + Math.random() * 10, l: 0.6 + Math.random() * 1.4, hue: [200, 170, 75, 0][Math.floor(Math.random() * 4)] }))
    const t0 = performance.now(); let mid = false, raf = 0
    const loop = (now: number) => {
      const t = (now - t0) / 1000 / DUR
      if (t >= 1) { onEnd(); return }
      const alpha = t < 0.5 ? t * 2 : 1 - (t - 0.5) * 2, sp = 1 + (t < 0.5 ? t * t * 60 : 15)
      ctx.clearRect(0, 0, w, h); ctx.fillStyle = `rgba(5,6,10,${Math.min(1, alpha * 1.1)})`; ctx.fillRect(0, 0, w, h)
      for (const p of P) {
        p.r += p.v * sp; if (p.r > diag) p.r = Math.random() * 30
        const x1 = x + Math.cos(p.a) * Math.max(0, p.r - p.l * sp * 3), y1 = y + Math.sin(p.a) * Math.max(0, p.r - p.l * sp * 3)
        ctx.strokeStyle = p.hue ? `hsla(${p.hue},85%,75%,${alpha})` : `rgba(255,255,255,${alpha})`; ctx.lineWidth = 1.5
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x + Math.cos(p.a) * p.r, y + Math.sin(p.a) * p.r); ctx.stroke()
      }
      const g = ctx.createRadialGradient(x, y, 0, x, y, 260); g.addColorStop(0, `rgba(255,255,255,${alpha * 0.5})`); g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
      if (!mid && t >= 0.5) { mid = true; onMid() }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <canvas ref={cv} className="warp" />
}
