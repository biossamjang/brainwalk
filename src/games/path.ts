import { int, type Rng } from '../engine/random'
/** [격자, 이동 횟수, 표시 시간(초)] */
export const PATH_LEVELS: [number, number, number][] = [
  [3, 2, 10], [3, 3, 8], [3, 4, 8], [4, 4, 8], [4, 5, 7], [4, 6, 7], [5, 6, 7], [5, 7, 6], [5, 9, 6], [5, 12, 6]]
export interface PathProblem { size: number; path: number[]; ms: number }
/** 칸 56px, 간격 4px을 지키는 가장 큰 격자 */
export const fitSize = (usable: number) => Math.max(3, Math.floor((usable + 4) / 60))
export const isNeighbor = (a: number, b: number, n: number) =>
  Math.abs((a % n) - (b % n)) + Math.abs(Math.floor(a / n) - Math.floor(b / n)) === 1

export function makePath(level: number, usable: number, r: Rng): PathProblem {
  const [grid, want, sec] = PATH_LEVELS[level - 1]!
  const size = Math.min(grid, fitSize(usable))
  const moves = Math.min(want, size * size - 2)
  for (;;) {
    const path = [int(size * size, r)]
    while (path.length <= moves) {
      const c = path.at(-1)!
      const next = [c - 1, c + 1, c - size, c + size].filter(v => v >= 0 && v < size * size && isNeighbor(c, v, size) && !path.includes(v))
      if (!next.length) break
      path.push(next[int(next.length, r)]!)
    }
    if (path.length === moves + 1) return { size, path, ms: sec * 1000 }
  }
}
/** 옆 칸이 아닌 곳을 누른 것은 실수로 보고 오답으로 세지 않는다. */
export function tapPath(p: PathProblem, done: number[], cell: number): 'ignore' | 'wrong' | 'step' | 'goal' {
  if (done.includes(cell) || !isNeighbor(done.at(-1)!, cell, p.size)) return 'ignore'
  if (p.path[done.length] !== cell) return 'wrong'
  return done.length + 1 === p.path.length ? 'goal' : 'step'
}
