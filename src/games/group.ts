import { pick, type Rng } from '../engine/random'
import { GROUPS, type Group } from './data/groups'
export interface GroupLevel { groups: number; words: number; /** 갈래가 같은 묶음의 쌍 */ pairs: number; /** 맞는 묶음이 없는 낱말 */ extras: number }
export const GROUP_LEVELS: GroupLevel[] = [
  { groups: 3, words: 8, pairs: 0, extras: 0 }, { groups: 3, words: 9, pairs: 1, extras: 0 }, { groups: 4, words: 12, pairs: 1, extras: 0 },
  { groups: 4, words: 11, pairs: 1, extras: 1 }, { groups: 4, words: 12, pairs: 2, extras: 2 },
]
export const MIN = 2, MAX = 4
export interface GroupProblem { groups: { name: string; words: string[] }[]; words: string[]; /** 맞는 묶음이 없는 낱말. 0.7에서 하다 만 문제에는 없다. */ extras?: string[]; /** 봐주는 실수 횟수 */ spare: number }
const star = (g: Group) => g.kind.startsWith('*')
/** 합이 total이 되게 묶음마다 2~4개를 정한다. 모두 같은 수가 되지 않게 해서 개수로 답을 짐작할 수 없게 한다. */
export function sizes(count: number, total: number, r: Rng): number[] {
  for (;;) {
    const out = Array<number>(count).fill(MIN)
    for (let left = total - count * MIN; left > 0;) { const i = Math.floor(r() * count); if (out[i]! < MAX) { out[i]!++; left-- } }
    if (new Set(out).size > 1) return out
  }
}
export function makeGroup(level: number, r: Rng): GroupProblem {
  const l = GROUP_LEVELS[level - 1]!
  for (;;) {
    const mixed = pick([...GROUPS], GROUPS.length, r), chosen: Group[] = []
    // 헷갈리기 쉬운 묶음 쌍을 먼저 고르고, 나머지는 갈래가 다른 것으로 채운다
    for (const g of mixed) {
      if (chosen.length >= l.pairs * 2) break
      const mate = !star(g) && !chosen.some(c => c.kind === g.kind) && mixed.find(x => x !== g && x.kind === g.kind)
      if (mate) chosen.push(g, mate)
    }
    for (const g of mixed) if (chosen.length < l.groups && !chosen.some(c => c.kind === g.kind)) chosen.push(g)
    // 배, 화성처럼 두 곳에 맞는 낱말은 고른 묶음 가운데 한 곳에만 맞을 때 쓴다
    const n = sizes(l.groups, l.words, r), only = (w: string) => chosen.filter(c => c.words.includes(w)).length === 1
    const groups = chosen.map((g, i) => ({ name: g.name, words: pick(g.words.filter(only), n[i]!, r) }))
    const others = GROUPS.filter(g => !chosen.includes(g) && !(star(g) && chosen.some(c => c.kind === g.kind)))
    const extras = pick(others, l.extras, r).flatMap(g => pick(g.words.filter(w => !chosen.some(c => c.words.includes(w))), 1, r))
    const words = [...groups.flatMap(g => g.words), ...extras]
    if (new Set(words).size !== l.words + l.extras) continue
    return { groups: pick(groups, groups.length, r), words: pick(words, words.length, r), extras, spare: level >= 3 ? 1 : 0 }
  }
}
