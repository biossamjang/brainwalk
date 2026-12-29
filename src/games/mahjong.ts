import { pick, type Rng } from '../engine/random'
import { FACES, LAYOUTS, PLAIN, type Spot } from './data/mahjong'
import { ITEM_IDS } from './items'
export const over = (a: Spot, b: Spot) => Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2
/** 패마다 위에 놓인 패, 왼쪽·오른쪽에 붙은 패의 번호 */
export interface Links { up: number[]; left: number[]; right: number[] }
export const linksOf = (s: Spot[]): Links[] => s.map(a => {
  const find = (f: (b: Spot) => boolean) => s.flatMap((b, j) => (b !== a && f(b) ? [j] : []))
  const beside = (dx: number) => (b: Spot) => b.z === a.z && b.x === a.x + dx && Math.abs(b.y - a.y) < 2
  return { up: find(b => b.z === a.z + 1 && over(a, b)), left: find(beside(-2)), right: find(beside(2)) }
})
/** 위에 아무것도 없고 왼쪽이나 오른쪽이 비어 있으면 집을 수 있다 */
export const isFree = (l: Links, gone: (i: number) => boolean) => l.up.every(gone) && (l.left.every(gone) || l.right.every(gone))
export function pairsOf(faces: number[], links: Links[], gone: boolean[]): [number, number][] {
  const free = links.flatMap((l, i) => (!gone[i] && isFree(l, j => gone[j]!) ? [i] : [])), out: [number, number][] = []
  free.forEach((a, k) => { for (const b of free.slice(k + 1)) if (faces[a] === faces[b]) out.push([a, b]) })
  return out
}
/**
 * 다 놓인 판에서 집을 수 있는 패를 두 장씩 걷어 내는 순서를 만든다. 이 순서대로 같은 그림을 주면 반드시 풀리는 판이 된다.
 * 한 쪽만 먼저 비워 높은 더미만 남으면 막히므로, 위에 쌓인 것이 많은 패부터 걷을 확률을 높인다.
 */
export function peel(spots: Spot[], links: Links[], r: Rng): [number, number][] {
  const under = spots.map((_, i) => { const seen = new Set<number>(), go = (j: number) => links[j]!.up.forEach(u => { if (!seen.has(u)) { seen.add(u); go(u) } }); go(i); return seen.size })
  for (;;) {
    const gone = spots.map(() => false), out: [number, number][] = []
    for (;;) {
      const free = links.flatMap((l, i) => (!gone[i] && isFree(l, j => gone[j]!) ? [i] : []))
      if (free.length < 2) break
      const a = pick([...free].sort((x, y) => spots[y]!.z - spots[x]!.z || under[y]! - under[x]!).slice(0, Math.max(2, Math.ceil(free.length * .6))), 1, r)[0]!, b = pick(free.filter(x => x !== a), 1, r)[0]!
      gone[a] = gone[b] = true; out.push([a, b])
    }
    if (out.length * 2 === spots.length) return out
  }
}
/** 걷는 순서에 그림을 나누어 준다. kinds가 적을수록 짝이 많이 보여 쉽다. */
export function deal(order: [number, number][], kinds: number[], r: Rng): number[] {
  const faces: number[] = [], bag = pick(Array.from({ length: order.length }, (_, i) => kinds[i % kinds.length]!), order.length, r)
  order.forEach(([a, b], i) => { faces[a] = faces[b] = bag[i]! })
  return faces
}
export const STAGES = LAYOUTS.length
export type Theme = 'classic' | 'goods'
export interface MahjongProblem { stage: number; theme: Theme; faces: number[] }
/** 짝을 아무렇게나 골라 끝까지 가 본다. 다 걷으면 그 순서를, 막히면 null을 돌려준다. */
export function playout(faces: number[], links: Links[], start: boolean[], r: Rng): [number, number][] | null {
  const gone = [...start], out: [number, number][] = []
  for (;;) { const p = pairsOf(faces, links, gone); if (!p.length) return gone.every(Boolean) ? out : null; const [a, b] = p[Math.floor(r() * p.length)]!; gone[a] = gone[b] = true; out.push([a, b]) }
}
/** 판마다 목표로 하는 ‘아무렇게나 골라도 풀리는 비율’. 1판은 거의 언제나 풀리고, 끝 판은 잘 골라야 풀린다. */
export const target = (stage: number) => 1 - ((stage - 1) / (STAGES - 1)) * .95
export function makeMahjong(stage: number, r: Rng, theme: Theme = 'classic', tries = 8): MahjongProblem {
  const { spots } = LAYOUTS[stage - 1]!, links = linksOf(spots), none = spots.map(() => false)
  // 같은 그림을 네 장씩 쓴다. 어느 두 장을 먼저 걷을지가 고민거리가 된다.
  const all = theme === 'goods' ? ITEM_IDS.map((_, i) => i) : stage <= 4 ? PLAIN : FACES.map((_, i) => i), n = Math.min(all.length, Math.ceil(spots.length / 4))
  let best: { faces: number[]; gap: number } | undefined
  for (let t = 0; t < tries; t++) {
    const faces = deal(peel(spots, links, r), pick([...all], n, r), r)
    let wins = 0; for (let i = 0; i < 12; i++) if (playout(faces, links, none, r)) wins++
    const gap = Math.abs(wins / 12 - target(stage))
    if (!best || gap < best.gap) best = { faces, gap }
    if (gap < .06) break
  }
  return { stage, theme, faces: best!.faces }
}
/** 풀이로 이어지는 짝을 찾는다. 못 찾으면 지금 보이는 짝이라도 알려 준다. 짝이 없으면 undefined. */
export function hintPair(faces: number[], links: Links[], gone: boolean[], r: Rng): [number, number] | undefined {
  for (let i = 0; i < 60; i++) { const p = playout(faces, links, gone, r); if (p) return p[0] }
  return pairsOf(faces, links, gone)[0]
}
/** 남은 패를 섞는다. 같은 배치의 자리 가운데 끝까지 풀리는 자리로 옮겨 놓으므로 섞은 뒤에는 반드시 풀 수 있다. */
export function reshuffle(spots: Spot[], links: Links[], faces: number[], gone: boolean[], r: Rng): { faces: number[]; gone: boolean[] } {
  const left = faces.filter((_, i) => !gone[i]).sort((a, b) => a - b), pairs = left.filter((_, i) => i % 2 === 0)
  const spotsLeft = peel(spots, links, r).slice(-pairs.length), next = [...faces], out = faces.map(() => true)
  pick(pairs, pairs.length, r).forEach((f, i) => { for (const s of spotsLeft[i]!) { next[s] = f; out[s] = false } })
  return { faces: next, gone: out }
}
