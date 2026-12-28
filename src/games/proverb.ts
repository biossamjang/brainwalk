import { pick, type Rng } from '../engine/random'
import { PROVERBS, type Proverb } from './data/proverbs'
/** [문제 묶음(쉬움 0~어려움 2), 보기 수] */
export const PROVERB_LEVELS: [number, number][] = [[0, 3], [0, 4], [1, 3], [1, 4], [2, 4]]
export interface ProverbProblem extends Omit<Proverb, 'wrong'> { choices: string[] }
export function makeProverb(level: number, r: Rng): ProverbProblem {
  const [set, n] = PROVERB_LEVELS[level - 1]!, { wrong, ...p } = pick([...PROVERBS[set]!], 1, r)[0]!
  return { ...p, choices: pick([p.answer, ...pick(wrong, n - 1, r)], n, r) }
}
export const fullProverb = (p: Pick<ProverbProblem, 'before' | 'answer' | 'after'>) => p.before + p.answer + p.after
