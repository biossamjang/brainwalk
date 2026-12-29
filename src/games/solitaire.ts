import { int, pick, seeded, type Rng } from '../engine/random'
import { DEALS } from './data/deals'
/**
 * 솔리테어(클론다이크). 카드는 0~51이고, 무늬는 13으로 나눈 몫, 숫자는 나머지(0이 A)다.
 * 자리: 0~6은 아래 일곱 줄, HOME은 위의 무늬별 자리, WASTE는 뒤집어 놓은 카드.
 */
export const WASTE = 7, HOME = 8
export const suitOf = (c: number) => Math.floor(c / 13), rankOf = (c: number) => c % 13, isRed = (c: number) => suitOf(c) === 1 || suitOf(c) === 2
export interface Table {
  cols: number[][]
  /** 줄마다 뒤집혀 있는 카드 수 */
  shut: number[]
  /** 남은 카드. 앞의 pos장은 뒤집어 놓은 것이고 그 가운데 맨 뒤가 맨 위에 보인다. */
  deck: number[]; pos: number
  /** 무늬별로 올린 장수 */
  home: number[]
}
export interface Step { from: number; to: number; n: number; /** 그 전에 카드를 넘기는 횟수 */ turns: number }
export interface CardsProblem { stage: number; draw: 1 | 3; deck: number[] }

export const SOLO: { name: string; draw: 1 | 3 }[] = ['설날', '입춘', '대보름', '우수', '경칩', '춘분', '청명', '곡우', '입하', '소만', '단오', '망종', '하지', '소서', '대서', '칠석', '입추', '처서', '백로', '추석', '추분', '한로', '상강', '입동', '소설', '대설', '동지', '소한', '대한', '섣달그믐'].map((name, i) => ({ name, draw: i < 20 ? 1 : 3 }))
export const SOLO_STAGES = SOLO.length

/** 번호로 늘 같은 순서를 만드는 섞기 */
export const deckOf = (seed: number) => pick(Array.from({ length: 52 }, (_, i) => i), 52, seeded(seed))
export function dealOut(deck: number[]): Table {
  const cols: number[][] = []; let at = 0
  for (let i = 0; i < 7; i++) { cols.push(deck.slice(at, at + i + 1)); at += i + 1 }
  return { cols, shut: [0, 1, 2, 3, 4, 5, 6], deck: deck.slice(at), pos: 0, home: [0, 0, 0, 0] }
}
export const homeCount = (t: Table) => t.home.reduce((a, b) => a + b, 0)
export const finished = (t: Table) => homeCount(t) === 52
/** 뒤집힌 카드가 없으면 남은 일은 올리는 것뿐이다. 세 장씩 넘길 때는 남은 카드도 없어야 한다. */
export const canFinish = (t: Table, draw: number) => t.shut.every(n => !n) && (draw === 1 || !t.deck.length)
/** 되돌리기에 쓰는 짧은 기록 */
export const pack = (t: Table) => [...t.cols.map((c, i) => t.shut[i] + ':' + c.join()), t.deck.join(), t.pos, t.home.join()].join('/')
const nums = (s: string) => (s ? s.split(',').map(Number) : [])
export const unpack = (s: string): Table => { const a = s.split('/'), cols = a.slice(0, 7).map(x => x.split(':')); return { cols: cols.map(c => nums(c[1]!)), shut: cols.map(c => Number(c[0])), deck: nums(a[7]!), pos: Number(a[8]), home: nums(a[9]!) } }
export const allOpen = (t: Table) => !t.deck.length && t.shut.every(n => !n)

const fitsHome = (t: Table, c: number) => t.home[suitOf(c)] === rankOf(c)
const fitsCol = (t: Table, c: number, to: number) => { const top = t.cols[to]!.at(-1); return top === undefined ? rankOf(c) === 12 : rankOf(top) === rankOf(c) + 1 && isRed(top) !== isRed(c) }
/** 자리에서 위로 n장을 집었을 때의 카드들. 집을 수 없으면 빈 배열 */
export function grab(t: Table, from: number, n = 1): number[] {
  if (from === WASTE) return n === 1 && t.pos ? [t.deck[t.pos - 1]!] : []
  if (from >= HOME) { const s = from - HOME, k = t.home[s]!; return n === 1 && k ? [s * 13 + k - 1] : [] }
  const col = t.cols[from]!; return n > 0 && n <= col.length - t.shut[from]! ? col.slice(col.length - n) : []
}
/** to가 HOME 이상이면 무늬에 맞는 자리로 올린다 */
export function canMove(t: Table, from: number, to: number, n = 1): boolean {
  const c = grab(t, from, n)[0]
  if (c === undefined || from === to) return false
  return to >= HOME ? n === 1 && from < HOME && fitsHome(t, c) : fitsCol(t, c, to)
}
export function moveCards(t: Table, from: number, to: number, n = 1): Table {
  const cards = grab(t, from, n), cols = [...t.cols], shut = [...t.shut], home = [...t.home]; let { deck, pos } = t
  if (from === WASTE) { deck = deck.filter((_, i) => i !== pos - 1); pos-- }
  else if (from >= HOME) home[from - HOME]!--
  else { const left = cols[from]!.slice(0, -n); cols[from] = left; if (left.length && shut[from] === left.length) shut[from]!-- }
  if (to >= HOME) home[suitOf(cards[0]!)]!++; else cols[to] = [...cols[to]!, ...cards]
  return { cols, shut, deck, pos, home }
}
/** 카드를 넘긴다. 다 넘겼으면 다시 엎는다. */
export const turnOver = (t: Table, draw: number): Table => ({ ...t, pos: t.pos === t.deck.length ? 0 : Math.min(t.deck.length, t.pos + draw) })
const turned = (t: Table, draw: number, n: number) => { let x = t; for (let i = 0; i < n; i++) x = turnOver(x, draw); return x }
export const stepOn = (t: Table, draw: number, s: Step) => moveCards(turned(t, draw, s.turns), s.from, s.to, s.n)

/** 쓸모 있는 수. 남은 카드에서 넘기다 보면 나오는 카드도 몇 번 넘기면 되는지와 함께 넣는다. */
export function steps(t: Table, draw: number): Step[] {
  const out: Step[] = [], empty = t.cols.findIndex(c => !c.length)
  const place = (c: number, from: number, n: number, turns: number) => t.cols.forEach((col, to) => { if (to !== from && (col.length || to === empty) && fitsCol(t, c, to)) out.push({ from, to, n, turns }) })
  t.cols.forEach((col, i) => {
    const top = col.at(-1); if (top === undefined) return
    if (fitsHome(t, top)) out.push({ from: i, to: HOME, n: 1, turns: 0 })
    const open = col.length - t.shut[i]!
    for (let n = open; n >= 1; n--) {
      const c = col[col.length - n]!, under = col[col.length - n - 1]
      // 줄을 통째로 옮기면 새 카드가 뒤집히거나 자리가 빈다. 일부만 옮기는 것은 그 밑의 카드를 올릴 수 있을 때만 쓸모가 있다.
      if (n === open ? t.shut[i]! > 0 || rankOf(c) !== 12 : under !== undefined && fitsHome(t, under)) place(c, i, n, 0)
    }
  })
  const seen = new Set<number>(); let x = t
  for (let k = 0; k <= Math.ceil(t.deck.length / draw) + 1; k++) {
    if (x.pos && !seen.has(x.pos)) { seen.add(x.pos); const c = x.deck[x.pos - 1]!; if (fitsHome(t, c)) out.push({ from: WASTE, to: HOME, n: 1, turns: k }); place(c, WASTE, 1, k) }
    x = turnOver(x, draw)
  }
  return out
}
/** 다른 색의 낮은 카드가 이미 올라가 있어 올려도 손해가 없는 카드 */
const safe = (t: Table, c: number) => { const other = [0, 1, 2, 3].filter(s => (s === 1 || s === 2) !== isRed(c)).map(s => t.home[s]!); return rankOf(c) <= Math.min(...other) + 1 }
const keyOf = (t: Table) => t.cols.map(c => String.fromCharCode(...c.map(x => x + 48))).sort().join('|') + '/' + t.home.join() + '/' + t.pos
const cost = (t: Table) => t.shut.reduce((a, b) => a + b, 0) * 5 + (52 - homeCount(t)) + t.deck.length * 2
/** 풀이를 찾는다. 다 찾아봐도 없으면 null, 정해진 만큼 찾아도 모르면 undefined. 카드를 덜 넘기는 길을 먼저 찾는다. */
export function solveCards(start: Table, draw: number, limit = 3000): Step[] | null | undefined {
  const a = search(start, draw, limit, true)
  return a === undefined ? search(start, draw, limit, false) : a
}
function search(start: Table, draw: number, limit: number, lazy: boolean): Step[] | null | undefined {
  interface Node { t: Table; prev?: Node; s?: Step }
  const lanes: Node[][] = [], seen = new Set([keyOf(start)])
  const push = (n: Node) => (lanes[cost(n.t)] ??= []).push(n)
  push({ t: start })
  for (let i = 0; i < limit; i++) {
    const n = lanes.find(l => l?.length)?.pop()
    if (!n) return null
    if (finished(n.t)) { const out: Step[] = []; for (let x: Node | undefined = n; x?.s; x = x.prev) out.unshift(x.s); return out }
    const all = steps(n.t, draw), free = all.find(s => s.to === HOME && !s.turns && safe(n.t, grab(n.t, s.from)[0]!))
    // 나중에 넣은 것을 먼저 살피므로, 많이 넘겨야 하는 수부터 넣는다
    if (lazy) all.sort((a, b) => b.turns - a.turns)
    for (const s of free ? [free] : all) { const t = stepOn(n.t, draw, s), k = keyOf(t); if (!seen.has(k)) { seen.add(k); push({ t, prev: n, s }) } }
  }
  return undefined
}
/** 눈에 띄는 수를 두는 이용자. 끝까지 풀면 true */
export function tryCards(start: Table, draw: number, r: Rng): boolean {
  let t = start; const seen = new Set([keyOf(t)])
  for (let i = 0; i < 260; i++) {
    if (finished(t) || allOpen(t)) return true
    let best: Table | undefined, top = -1
    for (const s of steps(t, draw)) {
      const next = stepOn(t, draw, s), k = keyOf(next); if (seen.has(k)) continue
      const flips = s.from < WASTE && next.shut[s.from]! < t.shut[s.from]!
      const v = (flips ? 5 : 0) + (s.to === HOME ? 3 : 0) + (s.from === WASTE ? 1 : 0) - Math.min(s.turns, 12) * .12 + r() * 2.5
      if (v > top) { top = v; best = next }
    }
    if (!best) return false
    t = best; seen.add(keyOf(t))
  }
  return false
}
/** 도움 없이 끝까지 푸는 비율의 목표. 1판 100%에서 20판 35%, 세 장씩 넘기는 21판 35%에서 30판 3%까지 */
export const soloTarget = (stage: number) => (stage <= 20 ? 1 - .65 * (stage - 1) / 19 : .35 - .32 * (stage - 21) / 9)
export function makeCards(stage: number, r: Rng): CardsProblem {
  const list = DEALS[stage - 1]!
  return { stage, draw: SOLO[stage - 1]!.draw, deck: deckOf(list[int(list.length, r)]!) }
}
