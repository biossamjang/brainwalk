import { pick, type Rng } from '../engine/random'
import { CLUE_WORDS, LONG_WORDS, PICTURE_WORDS } from './data/words'
import { ITEMS, ITEM_IDS, type ItemId } from './items'
const FIRST = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ']
export const initials = (word: string) => [...word].map(c => FIRST[Math.floor((c.charCodeAt(0) - 0xac00) / 588)]!)
/** 초성마다 흔한 글자. 글자판에 섞는 다른 글자로 쓴다. */
const SYLLABLES: Record<string, string> = { ㄱ: '가고구기', ㄲ: '까꼬', ㄴ: '나노누니', ㄷ: '다도두대', ㄸ: '따또', ㄹ: '라로루리', ㅁ: '마모무미', ㅂ: '바보부비', ㅃ: '빠뽀', ㅅ: '사소수시', ㅆ: '싸쓰', ㅇ: '아오우이', ㅈ: '자조주지', ㅉ: '짜쪼', ㅊ: '차초추치', ㅋ: '카코쿠키', ㅌ: '타토투티', ㅍ: '파포푸피', ㅎ: '하호후히' }
interface Base { word: string; clue?: string; item?: ItemId }
export type InitialProblem = Base & ({ type: 'choose'; choices: string[] } | { type: 'build'; tiles: string[] })
/** 한 글자 낱말(배, 빵)은 초성만으로 재미가 없어 뺀다 */
const PICTURES = ITEM_IDS.filter(i => ITEMS[i].length > 1)
export function makeInitial(level: number, r: Rng): InitialProblem {
  if (level === 1) {
    const item = pick(PICTURES, 1, r)[0]!, word: string = ITEMS[item], own = initials(word).join('')
    const others = PICTURES.map(i => ITEMS[i] as string).filter(w => initials(w).join('') !== own)
    return { type: 'choose', item, word, choices: pick([word, ...pick(others, 2, r)], 3, r) }
  }
  if (level === 2) {
    const item = pick(Object.keys(PICTURE_WORDS) as ItemId[], 1, r)[0]!, word: string = ITEMS[item]
    return { type: 'choose', item, word, choices: pick([word, ...PICTURE_WORDS[item]!], 4, r) }
  }
  if (level === 3) { const { word, clue, same } = pick(CLUE_WORDS, 1, r)[0]!; return { type: 'choose', word, clue, choices: pick([word, ...same], 4, r) } }
  const item = level === 4 ? pick(PICTURES, 1, r)[0]! : undefined, long = item ? undefined : pick(LONG_WORDS, 1, r)[0]!
  const word: string = item ? ITEMS[item] : long!.word, letters = [...word], total = Math.max(6, letters.length + 3)
  // 절반은 초성이 같은 글자를 섞어 초성만 보고는 고를 수 없게 한다
  const near = [...new Set(initials(word).flatMap(c => [...SYLLABLES[c]!]))].filter(x => !letters.includes(x)), extra = pick(near, Math.ceil((total - letters.length) / 2), r)
  const far = Object.values(SYLLABLES).flatMap(x => [...x]).filter(x => !letters.includes(x) && !near.includes(x))
  const tiles = [...letters, ...extra, ...pick(far, total - letters.length - extra.length, r)]
  return { type: 'build', word, ...(item ? { item } : { clue: long!.clue }), tiles: pick(tiles, tiles.length, r) }
}
