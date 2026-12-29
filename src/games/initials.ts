import { pick, type Rng } from '../engine/random'
import { EASY_WORDS, HARD_WORDS, LONG_WORDS, SHORT_WORDS } from './data/words'
import { ITEMS, ITEM_IDS, type ItemId } from './items'
const FIRST = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ']
export const initials = (word: string) => [...word].map(c => FIRST[Math.floor((c.charCodeAt(0) - 0xac00) / 588)]!)
/** 섞어 놓을 글자. 실제 낱말에서 뽑아 정답 글자만 튀어 보이지 않게 한다. */
const LETTERS = [...new Set([...EASY_WORDS, ...SHORT_WORDS, ...LONG_WORDS, ...HARD_WORDS].flatMap(w => [...w.word]).concat([...'가고구기나노누니다도두대라로루리마모무미바보부비사소수시아오우이자조주지차초추치카코쿠키타토투티파포푸피하호후히']))]
/** 초성마다 그 초성으로 시작하는 글자 */
const SAME = new Map(FIRST.map(c => [c, LETTERS.filter(x => initials(x)[0] === c)]))
export interface InitialProblem { type: 'build'; word: string; clue?: string; item?: ItemId; tiles: string[] }
/** 0.6.0까지 있던 객관식. 업데이트하는 날 하다 만 판을 이어 할 수 있게 화면에서만 받아 준다. */
export interface OldInitialProblem { type: 'choose'; word: string; clue?: string; item?: ItemId; choices: string[] }
const WORDS = { easy: EASY_WORDS, short: SHORT_WORDS, long: LONG_WORDS, hard: HARD_WORDS }
/** [낱말 종류, 글자판 수]. 1단계는 세 문제에 하나꼴로 그림이 나온다. */
export const INITIAL_LEVELS: [keyof typeof WORDS, number][] = [['easy', 6], ['easy', 8], ['short', 8], ['long', 8], ['hard', 12]]
/** 한 글자 낱말(배, 빵)은 초성만으로 재미가 없어 뺀다 */
const PICTURES = ITEM_IDS.filter(i => ITEMS[i].length > 1)
export function makeInitial(level: number, r: Rng): InitialProblem {
  const [kind, size] = INITIAL_LEVELS[level - 1]!, item = level === 1 && r() < 1 / 3 ? pick(PICTURES, 1, r)[0]! : undefined
  const from = item ? { word: ITEMS[item] as string, clue: undefined } : pick(WORDS[kind], 1, r)[0]!
  const letters = [...from.word], first = [...new Set(initials(from.word))], total = Math.max(size, letters.length + 3), extra: string[] = []
  // 정답과 초성이 같은 글자를 돌아가며 섞는다. 모자라면 다른 글자로 채운다.
  const near = first.map(c => pick(SAME.get(c)!.filter(x => !letters.includes(x)), 6, r))
  for (let i = 0; extra.length < total - letters.length && i < 6; i++) for (const n of near) if (n[i] && extra.length < total - letters.length) extra.push(n[i]!)
  const far = LETTERS.filter(x => !letters.includes(x) && !extra.includes(x))
  const tiles = [...letters, ...extra, ...pick(far, total - letters.length - extra.length, r)]
  return { type: 'build', word: from.word, ...(item ? { item } : { clue: from.clue }), tiles: pick(tiles, tiles.length, r) }
}
