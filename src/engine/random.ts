export type Rng = () => number
/** 시험에서 같은 결과를 되풀이할 수 있는 난수 */
export const seeded = (s: number): Rng => () => {
  s = (s + 0x6d2b79f5) | 0
  let t = Math.imul(s ^ (s >>> 15), 1 | s)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const int = (n: number, r: Rng) => Math.floor(r() * n)
export const pick = <T>(list: readonly T[], k: number, r: Rng): T[] => {
  const a = [...list]
  return Array.from({ length: Math.min(k, a.length) }, () => a.splice(int(a.length, r), 1)[0]!)
}
