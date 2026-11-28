import { cur } from './pointer'

// A grid drawn as a stretched sheet. The cursor is a heavy mass that pulls the lines
// toward it with a smooth, radially symmetric falloff, so the fold is the same in every direction.
export function fabric(ctx: CanvasRenderingContext2D, w: number, h: number, gs: number, color: string) {
  const R = 230, pull = 0.5, step = 12, wx = cur.x, wy = cur.y
  const px = (x: number, y: number) => {
    const dx = wx - x, dy = wy - y, g = Math.exp(-(dx * dx + dy * dy) / (2 * R * R)) * pull
    return [x + dx * g, y + dy * g] as const
  }
  ctx.lineWidth = 1; ctx.strokeStyle = color; ctx.beginPath()
  const ox = (w / 2) % gs - gs * 3, oy = (h / 2) % gs - gs * 3, x0 = -gs * 3, y0 = -gs * 3
  for (let y = oy; y <= h + gs * 3; y += gs) {
    for (let x = x0; x <= w + gs * 3; x += step) { const [a, b] = px(x, y); if (x === x0) ctx.moveTo(a, b); else ctx.lineTo(a, b) }
  }
  for (let x = ox; x <= w + gs * 3; x += gs) {
    for (let y = y0; y <= h + gs * 3; y += step) { const [a, b] = px(x, y); if (y === y0) ctx.moveTo(a, b); else ctx.lineTo(a, b) }
  }
  ctx.stroke()
}
