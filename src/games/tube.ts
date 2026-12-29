/** 색 물 나누기의 병. 기울어도 물의 양은 그대로이고 표면은 늘 수평이 되도록 넓이로 계산한다. */
export type Pt = [x: number, y: number]
export interface Shape { /** 입구 가운데가 (0,0)이고 아래가 +y인 볼록 다각형 */ poly: Pt[]; w: number; h: number; /** 물 한 칸의 넓이 */ unit: number }
export interface Layer { c: number; v: number; veiled?: boolean }
const RATIO = .55

export const areaOf = (p: Pt[]) => Math.abs(p.reduce((n, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]!; return n + x * b - a * y }, 0)) / 2
/** 높이 y보다 아래쪽(화면에서는 y가 큰 쪽)만 남긴다 */
export function below(p: Pt[], y: number): Pt[] {
  const out: Pt[] = []
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length]!
    if (a[1] >= y) out.push(a)
    if (a[1] >= y !== b[1] >= y) { const t = (y - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, y]) }
  })
  return out
}
const above = (p: Pt[], y: number): Pt[] => below(p.map(([x, b]) => [x, -b]), -y).map(([x, b]) => [x, -b])
export const turn = (p: Pt[], deg: number, [ox, oy]: Pt = [0, 0]): Pt[] => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return p.map(([x, y]) => [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c]) }
/** 물의 넓이가 area일 때 표면의 높이 */
export function surface(p: Pt[], area: number): number {
  const ys = p.map(a => a[1]); let lo = Math.min(...ys), hi = Math.max(...ys)
  for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (areaOf(below(p, m)) > area) lo = m; else hi = m }
  return (lo + hi) / 2
}
/** 폭이 w, 한 칸의 높이가 u인 병 */
export function shapeOf(w: number, u: number): Shape {
  const h = u * (4 + RATIO), r = w / 2, x = w / 2, round: Pt[] = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return [Math.cos(a) * r, h - r * .8 + Math.sin(a) * r * .8] })
  const poly: Pt[] = [[-x, 0], [x, 0], ...round]
  return { poly, w, h, unit: areaOf(below(poly, u * RATIO)) / 4 }
}
/** 물이 v칸 남았을 때 입술에 물이 닿는 기울기(도). 이보다 더 기울이면 쏟아진다. */
export function tiltFor(s: Shape, v: number): number {
  let lo = 0, hi = 90
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2, p = turn(s.poly, m, [s.w / 2, 0]); if (areaOf(below(p, 0)) > v * s.unit) lo = m; else hi = m }
  return (lo + hi) / 2
}
const line = (p: Pt[]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
export interface Ink { water: string; mark: string; d: string }
/** 병 하나를 SVG로 그린다. deg만큼 기울이고 (x, y)에 놓는다. pivot은 도는 축이다. */
export function drawTube(s: Shape, layers: Layer[], inks: Ink[], o: { deg?: number; x?: number; y?: number; pivot?: Pt } = {}): string {
  const { deg = 0, x = 0, y = 0, pivot = [0, 0] } = o, move = (p: Pt[]): Pt[] => p.map(([a, b]) => [a + x, b + y]), poly = move(turn(s.poly, deg, pivot)), bottom = Math.max(...poly.map(p => p[1]))
  let sum = 0, low = bottom, out = `<polygon class="back" points="${line(poly)}"/>`
  layers.forEach(({ c, v, veiled }, i) => {
    if (v <= .01) return
    sum += v; const top = surface(poly, sum * s.unit), band = above(below(poly, top), low), ink = inks[c]!, same = layers[i + 1]?.c === c && !layers[i + 1]!.veiled && !veiled
    out += `<polygon points="${line(band)}" fill="${veiled ? '#59657a' : ink.water}" stroke="${veiled ? '#59657a' : ink.water}" stroke-width=".7"/>`
    if (!same && band.length > 2) { const on = band.filter(p => Math.abs(p[1] - top) < .06).map(p => p[0]); if (on.length > 1) out += `<rect x="${Math.min(...on).toFixed(1)}" y="${top.toFixed(1)}" width="${(Math.max(...on) - Math.min(...on)).toFixed(1)}" height="2.4" fill="#fff" opacity=".4"/>` }
    const size = Math.min(s.w * .5, s.h / 4.55 * .62)
    if (v > .8 && band.length > 2) {
      const cx = band.reduce((n, p) => n + p[0], 0) / band.length, cy = (top + low) / 2, k = size / 24, fade = Math.max(0, 1 - Math.abs(deg) / 40)
      const xs = band.map(p => p[0]), mid = deg ? cx : (Math.min(...xs) + Math.max(...xs)) / 2
      if (fade) out += veiled ? `<text x="${mid.toFixed(1)}" y="${(cy + size * .36).toFixed(1)}" font-size="${size.toFixed(1)}" font-weight="700" text-anchor="middle" fill="#fff" opacity="${fade}">?</text>`
        : `<path transform="translate(${(mid - size / 2).toFixed(1)} ${(cy - size / 2).toFixed(1)}) scale(${k.toFixed(3)})" d="${ink.d}" fill="${ink.mark}" opacity="${(fade * .92).toFixed(2)}"/>`
    }
    low = top
  })
  // 유리: 왼쪽의 밝은 빛, 테두리, 입구의 테
  const shine = move(turn([[-s.w * .33, s.h * .1], [-s.w * .33, s.h * .74]], deg, pivot)), rim = move(turn([[-s.w / 2 - 1, 0], [s.w / 2 + 1, 0]], deg, pivot))
  return out + `<polyline points="${line(shine)}" class="shine" stroke-width="${(s.w * .1).toFixed(1)}"/><polyline class="glassline" points="${line([...poly.slice(1), poly[0]!])}"/><polyline class="rim" points="${line(rim)}"/>`
}
