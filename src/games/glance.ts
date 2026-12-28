import { int, pick, type Rng } from '../engine/random'
import { ITEM_IDS, type ItemId } from './items'

/** 기본 모드: 판에 잠깐 놓인 그림을 보고, 물음표 자리에 있던 그림을 고른다. */
export interface GlanceProblem { mode: 'base'; cells: (ItemId | null)[]; ask: number; answer: ItemId; choices: ItemId[]; ms: number }
/** [그림 수, 보여 주는 시간(초), 보기 수] */
export const GLANCE_LEVELS: [number, number, number][] = [[2, 5, 3], [3, 5, 3], [3, 3, 4], [4, 3, 4], [4, 2, 4]]
export function makeGlance(level: number, r: Rng): GlanceProblem {
  const [n, sec, k] = GLANCE_LEVELS[level - 1]!
  const shown = pick(ITEM_IDS, n, r), spots = pick([0, 1, 2, 3, 4, 5, 6, 7, 8], n, r)
  const cells: (ItemId | null)[] = Array(9).fill(null)
  spots.forEach((c, i) => { cells[c] = shown[i]! })
  const i = int(n, r), answer = shown[i]!
  // 보기에는 다른 자리에 있던 그림을 먼저 넣는다. 본 적 있는 그림이라는 이유만으로 맞힐 수 없다.
  const others = [...pick(shown.filter(x => x !== answer), k - 1, r), ...pick(ITEM_IDS.filter(x => !shown.includes(x)), k, r)].slice(0, k - 1)
  return { mode: 'base', cells, ask: spots[i]!, answer, choices: pick([answer, ...others], k, r), ms: sec * 1000 }
}

/** 찾기 모드: 여러 그림 가운데 정해진 그림을 모두 찾는다. 시간 제한이 없다. */
export interface SearchProblem { mode: 'search'; target: ItemId; cells: ItemId[]; count: number }
/** [전체 칸, 찾을 수] */
export const SEARCH_LEVELS: [number, number][] = [[9, 2], [12, 3], [16, 3], [20, 4], [20, 5]]
export function makeSearch(level: number, r: Rng): SearchProblem {
  const [n, count] = SEARCH_LEVELS[level - 1]!
  const target = pick(ITEM_IDS, 1, r)[0]!, rest = ITEM_IDS.filter(x => x !== target)
  const fill: ItemId[] = []
  while (fill.length < n - count) fill.push(...pick(rest, n - count - fill.length, r))
  return { mode: 'search', target, count, cells: pick([...Array<ItemId>(count).fill(target), ...fill], n, r) }
}
