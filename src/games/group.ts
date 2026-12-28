import { pick, type Rng } from '../engine/random'
import { DOUBLES, GROUPS, type Group } from './data/groups'
/** [묶음 수, 묶음마다 낱말 수, 비슷한 갈래를 섞는지, 두 곳에 맞는 낱말을 넣는지] */
export const GROUP_LEVELS: [number, number, boolean, boolean][] = [[3, 3, false, false], [3, 4, false, false], [3, 4, true, false], [4, 4, true, false], [4, 4, true, true]]
export interface GroupProblem { groups: { name: string; words: string[] }[]; words: string[]; size: number; /** 봐주는 실수 횟수 */ spare: number }
/** 낱말마다 들어갈 묶음을 정하는 방법의 수. 2 이상이면 답이 하나가 아니다. */
export function ways(words: string[], groups: Group[], size: number): number {
  const room = groups.map(() => size), fits = words.map(w => groups.flatMap((g, i) => (g.words.includes(w) ? [i] : []))).sort((a, b) => a.length - b.length)
  const go = (n: number): number => (n === fits.length ? 1 : fits[n]!.reduce((sum, i) => { if (!room[i]) return sum; room[i]!--; const v = go(n + 1); room[i]!++; return sum + v }, 0))
  return go(0)
}
export function makeGroup(level: number, r: Rng): GroupProblem {
  const [count, size, close, trap] = GROUP_LEVELS[level - 1]!, short = count * size > 12
  for (;;) {
    const double = trap ? pick(DOUBLES, 1, r)[0]! : undefined, chosen: Group[] = double ? pick(GROUPS.filter(g => g.words.includes(double)), 2, r) : []
    for (const g of pick([...GROUPS], GROUPS.length, r)) {
      if (chosen.length === count) break
      const same = chosen.filter(c => c.kind === g.kind).length
      if (chosen.includes(g) || (same && (g.kind.startsWith('*') || !close))) continue
      // 비슷한 갈래를 섞는 단계에서는 첫 두 묶음의 갈래를 같게 한다
      if (close && !double && chosen.length === 1 && !same) { if (GROUPS.some(x => x !== chosen[0] && x.kind === chosen[0]!.kind) && !g.kind.startsWith('*') && !chosen[0]!.kind.startsWith('*')) continue }
      chosen.push(g)
    }
    if (chosen.length < count) continue
    const fits = (w: string) => chosen.filter(c => c.words.includes(w)).length
    // 두 곳에 맞는 낱말은 첫 묶음에만 하나 넣고, 나머지는 한 곳에만 맞는 낱말로 채운다
    const groups = chosen.map((g, i) => ({ name: g.name, words: [...(double && i === 0 ? [double] : []), ...pick(g.words.filter(w => fits(w) === 1 && (!short || w.length <= 3)), size - (double && i === 0 ? 1 : 0), r)] }))
    const words = groups.flatMap(g => g.words)
    if (words.length !== count * size || ways(words, chosen, size) !== 1) continue
    return { groups, words: pick(words, words.length, r), size, spare: level >= 3 ? 1 : 0 }
  }
}
