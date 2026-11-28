import { useEffect, useRef, useState } from 'react'

export default function Symbolic({ angle, lp }: { angle: number; lp: boolean }) {
  const [a, setA] = useState(angle)
  const target = useRef(angle)
  target.current = angle
  useEffect(() => {
    let raf = 0
    const loop = () => { setA((v) => { const n = v + (target.current - v) * 0.15; return Math.abs(n - target.current) < 0.01 ? target.current : n }); raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  const r = (a * Math.PI) / 360, ox = 130, oy = 50, bl = 64
  const hx = Math.sin(r) * bl, hy = Math.cos(r) * bl
  const ax = Math.sin(r) * 30, ay = Math.cos(r) * 30
  const pair = (x: number) => <g opacity={lp ? 1 : 0} style={{ transition: 'opacity .3s' }}><circle cx={x - 4} cy={oy - 24} r="2.5" fill="#8fc3e8" /><circle cx={x + 4} cy={oy - 24} r="2.5" fill="#8fc3e8" /></g>
  return (
    <svg viewBox="0 0 260 150" width="100%" style={{ maxHeight: 190 }}>
      <line x1={ox} y1={oy} x2={ox + hx} y2={oy + hy} stroke="#ecedee" strokeWidth="2.5" />
      <line x1={ox} y1={oy} x2={ox - hx} y2={oy + hy} stroke="#ecedee" strokeWidth="2.5" />
      <path d={`M${ox + ax} ${oy + ay} A30 30 0 0 1 ${ox - ax} ${oy + ay}`} fill="none" stroke="#c6ff00" strokeWidth="1.5" />
      <text x={ox} y={oy + 30 + 18} textAnchor="middle" fill="#c6ff00" fontSize="12" fontFamily="Gabarito">{a.toFixed(1)}°</text>
      {pair(ox - 14)}{pair(ox + 14)}
      <circle cx={ox} cy={oy} r="15" fill="#e0604f" /><text x={ox} y={oy + 5} textAnchor="middle" fontSize="14" fontWeight="600" fill="#0e0f11">O</text>
      {[1, -1].map((s) => <g key={s}><circle cx={ox + s * hx} cy={oy + hy} r="12" fill="#1c1f23" stroke="#a1a6ad" /><text x={ox + s * hx} y={oy + hy + 4} textAnchor="middle" fontSize="11" fill="#ecedee">H</text>
        <text x={ox + s * (hx + 20)} y={oy + hy + 4} textAnchor="middle" fontSize="11" fill="#e9a15f">δ+</text></g>)}
      <text x={ox + 26} y={oy - 4} fontSize="11" fill="#8fc3e8">δ−</text>
      <line x1="226" y1="110" x2="226" y2="70" stroke="#a1a6ad" strokeWidth="1.5" /><path d="M221 76 226 66 231 76" fill="none" stroke="#a1a6ad" strokeWidth="1.5" />
      <text x="226" y="126" textAnchor="middle" fontSize="11" fill="#a1a6ad">μ</text>
    </svg>
  )
}
