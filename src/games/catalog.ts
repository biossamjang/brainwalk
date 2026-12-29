import type { GameId, GameInfo } from '../types'
const g = (id: GameId, name: string, minutes: string, daily: boolean, maxLevel: number): GameInfo =>
  ({ id, name, minutes, daily, maxLevel })

export const GAMES: GameInfo[] = [
  g('G01', '산책길 기억', '2분', true, 10),
  g('G02', '장보기 기억', '2분', true, 5),
  g('G03', '거스름돈 계산', '2분', true, 5),
  g('G04', '카드 짝 맞추기', '2분', true, 5),
  g('G05', '청기백기', '1분', true, 5),
  g('G06', '순간 기억·찾기', '1분', true, 5),
  g('G07', '순서·숫자 기억', '2분', true, 5),
  g('G08', '속담 완성', '2분', true, 5),
  g('G09', '초성 낱말', '2분', true, 5),
  g('G13', '끼리끼리 묶기', '2분', true, 5),
  g('G10', '색 물 나누기', '3~5분', false, 30),
  g('G11', '마작 짝 맞추기', '5분', false, 24),
  g('G14', '타일 매치', '5분', false, 30),
  g('G12', '솔리테어', '5~10분', false, 30),
]
/** 자유 게임 화면에서 묶는 종류 */
export const KINDS: [name: string, games: GameId[]][] = [
  ['퍼즐', ['G10', 'G11', 'G14', 'G12']], ['기억', ['G01', 'G02', 'G04', 'G06', 'G07']], ['낱말', ['G08', 'G09', 'G13']], ['셈·반응', ['G03', 'G05']],
]
export const gameOf = (id: GameId) => GAMES.find(x => x.id === id)!
/** 시제품 v0.1의 일일 게임 */
export const DAILY_V01: GameId[] = ['G01', 'G02', 'G03', 'G04', 'G05']
/** 최소 공개 범위 */
export const DAILY_MIN: GameId[] = [...DAILY_V01, 'G06', 'G07']
/** 첫 공개 범위. 끼리끼리 묶기는 기획안 뒤에 더했다. */
export const DAILY_V10: GameId[] = [...DAILY_MIN, 'G08', 'G09', 'G13']
