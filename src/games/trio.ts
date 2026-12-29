import { pick, type Rng } from '../engine/random'
import type { Layout } from './data/mahjong'
import { TRIOS } from './data/trio'
import { ITEM_IDS } from './items'
import { linksOf } from './mahjong'
/** 바구니의 칸 수. 같은 물건 셋이 모이면 비워지고, 다 차면 막힌다. */
export const SLOTS = 7
export const TRIO_STAGES = TRIOS.length
export interface TrioProblem { stage: number; faces: number[] }
export interface Board { /** 아직 판이나 꺼낸 칸에 있는지 */ on: boolean[]; /** 바구니에 든 그림. 놓인 차례가 아니라 그림별로 모인다. */ tray: number[] }
/** 위에 놓인 것의 번호. 하나라도 남아 있으면 집을 수 없다. */
export const coversOf = (l: Layout) => linksOf(l.spots).map(x => x.up)
export const openOf = (covers: number[][], on: boolean[]) => covers.flatMap((c, i) => (on[i] && c.every(j => !on[j]) ? [i] : []))
/** 바구니에 넣는다. 같은 그림 뒤에 붙이고, 셋이 되면 비운다. */
export function drop<T>(tray: T[], v: T, same: (a: T, b: T) => boolean): { full: T[]; tray: T[]; hit: T[] } {
  const at = tray.findLastIndex(x => same(x, v)), full = at < 0 ? [...tray, v] : [...tray.slice(0, at + 1), v, ...tray.slice(at + 1)], hit = full.filter(x => same(x, v))
  return hit.length === 3 ? { full, tray: full.filter(x => !same(x, v)), hit } : { full, tray: full, hit: [] }
}
/**
 * 사람처럼 골라 끝까지 가 본다: 셋이 되는 것, 둘이 되는 것, 짝이 많이 보이는 것 순서로 집는다. 다 비우면 true.
 * sharp가 낮을수록 아무거나 집는 일이 잦다.
 */
export function tryOut(faces: number[], covers: number[][], start: Board, r: Rng, sharp = .85): boolean {
  const on = [...start.on]; let tray = [...start.tray]
  for (;;) {
    const open = openOf(covers, on)
    if (!open.length) return tray.length === 0
    const held = new Map<number, number>(), seen = new Map<number, number>()
    for (const f of tray) held.set(f, (held.get(f) ?? 0) + 1)
    for (const i of open) seen.set(faces[i]!, (seen.get(faces[i]!) ?? 0) + 1)
    const worth = (i: number) => { const f = faces[i]!, h = held.get(f) ?? 0, s = seen.get(f)!; return (h === 2 ? 100 : h + s >= 3 ? 60 + h * 10 : h ? 20 : 0) + s * 3 - (h ? 0 : tray.length * 2) + r() }
    const best = r() < sharp ? open.reduce((a, b) => (worth(b) > worth(a) ? b : a)) : pick(open, 1, r)[0]!
    on[best] = false; tray = drop(tray, faces[best]!, (a, b) => a === b).tray
    if (tray.length >= SLOTS) return false
  }
}
/**
 * 걷는 순서를 먼저 정하고, 그 순서대로 담으면 바구니가 넘치지 않게 그림을 준다. 그래서 반드시 풀 수 있다.
 * wide는 한꺼번에 모으는 그림의 수(1~3). 클수록 같은 그림이 멀리 흩어진다.
 */
export function layOut(covers: number[][], kinds: number[], wide: number, r: Rng): number[] {
  const on = covers.map(() => true), faces: number[] = [], open: { f: number; left: number }[] = []
  let bag: number[] = [], todo = covers.length / 3
  for (let n = 0; n < covers.length; n++) {
    const free = openOf(covers, on), i = pick(free, 1, r)[0]!
    if (todo && (open.length === 0 || (open.length < wide && r() < .6))) {
      if (!bag.length) bag = pick([...kinds], kinds.length, r)
      // 이미 모으는 중인 그림은 다음 기회로 미룬다
      const k = Math.max(0, bag.findIndex(f => !open.some(o => o.f === f))); open.push({ f: bag.splice(k, 1)[0]!, left: 3 }); todo--
      const o = open.at(-1)!; faces[i] = o.f; o.left--
    } else { const o = pick(open, 1, r)[0]!; faces[i] = o.f; if (!--o.left) open.splice(open.indexOf(o), 1) }
    on[i] = false
  }
  return faces
}
export const trioTarget = (stage: number) => 1 - ((stage - 1) / (TRIO_STAGES - 1)) * .9
/** 그림 가짓수: 1판 4가지에서 20가지까지 */
export const trioKinds = (stage: number, tiles: number) => Math.min(ITEM_IDS.length, Math.floor(tiles / 3), 4 + Math.floor((stage - 1) * .62))
export function makeTrio(stage: number, r: Rng, tries = 10): TrioProblem {
  const covers = coversOf(TRIOS[stage - 1]!), start: Board = { on: covers.map(() => true), tray: [] }
  let best: { faces: number[]; gap: number } | undefined
  // 이론상 풀려도 실제로 이긴 적이 없으면 너무 어려우므로, 한 번이라도 이긴 배열이 나올 때까지 더 찾는다
  for (let t = 0; t < tries || (best!.gap >= 1 && t < 150); t++) {
    const faces = layOut(covers, pick(ITEM_IDS.map((_, i) => i), trioKinds(stage, covers.length), r), stage <= 3 ? 2 : 3, r)
    let wins = 0; for (let i = 0; i < 12; i++) if (tryOut(faces, covers, start, r)) wins++
    const gap = wins ? Math.abs(wins / 12 - trioTarget(stage)) : 1
    if (!best || gap < best.gap) best = { faces, gap }
    if (gap < .06) break
  }
  return { stage, faces: best!.faces }
}
/** 판에 남은 것의 그림을 서로 바꾼다. 바구니에 든 것은 그대로 두고, 끝까지 갈 수 있는 배열을 찾는다. */
export function remix(faces: number[], covers: number[][], b: Board, r: Rng): number[] {
  const left = faces.flatMap((_, i) => (b.on[i] ? [i] : [])); let out = faces
  for (let t = 0; t < 80; t++) {
    const mixed = pick(left.map(i => faces[i]!), left.length, r); out = [...faces]; left.forEach((i, k) => { out[i] = mixed[k]! })
    if (tryOut(out, covers, b, r, 1)) return out
  }
  return out
}
