export type GameId = 'G01'|'G02'|'G03'|'G04'|'G05'|'G06'|'G07'|'G08'|'G09'|'G10'|'G11'|'G12'|'G13'|'G14'
export type PlayMode = 'day' | 'free' | 'practice'
/** 한국 날짜 YYYY-MM-DD */
export type Day = string

export interface GameInfo {
  id: GameId; name: string; minutes: string
  /** 일일 추천 대상인지. 색 물 나누기, 마작, 솔리테어는 자유 전용이다. */
  daily: boolean
  maxLevel: number
}
export interface LevelState { level: number; recent: boolean[]; wrongStreak: number }
export type LevelHint = 'none' | 'offerUp' | 'down' | 'moreHint' | 'offerRest'

export type Phase = 'play' | 'hint' | 'solved' | 'solution'
export interface Run {
  level: number
  problem: unknown
  /** 게임마다 다른 조작 상태(고른 칸, 뒤집은 카드 등) */
  view: unknown
  phase: Phase
  /** 0이면 첫 시도. 첫 시도 결과만 난이도에 반영한다. */
  tries: number
  offer: LevelHint
}
export interface DailyPlan {
  userId: string; day: Day; games: GameId[]
  /** 일요일에 이용자가 직접 고른 두 게임. 고르지 않았으면 없다. */
  picked?: GameId[]
}
export interface Session {
  id: string; userId: string; mode: PlayMode; gameId: GameId; gameMode: string
  /** 시작한 날. 자정을 넘겨 끝나도 이 날의 기록이 된다. */
  day: Day
  question: number; total: number
  /** 진행 중인 문제. 다시 열어도 같은 문제가 나오도록 통째로 저장한다. */
  run: Run
  done: boolean; updatedAt: number
}
export interface Result {
  sessionId: string; question: number; userId: string; day: Day
  gameId: GameId; gameMode: string; mode: PlayMode; level: number
  firstTryCorrect: boolean; hintUsed: boolean; ms: number
}
export type RewardType = 'visit'|'game'|'allFive'|'weekDays'|'weekVariety'|'city'|'rest'
export interface Reward {
  userId: string; type: RewardType; period: string; target: string
  km: number; item: string; at: number
}
export interface Travel { userId: string; round: number; km: number }
export interface Settings {
  userId: string; bigText: boolean; sound: boolean; noTimeLimit: boolean; fixLevel: boolean
  /** 배경음악과 청기백기 구령. 0.4.0 전의 기록에는 없으며 그때는 켜진 것으로 본다. */
  music: boolean; call: boolean
  /** 효과음, 마작의 패 그림, 다 푼 마작 판. 0.11.0 전의 기록에는 없다. */
  /** 누를 때의 진동. 0.14.0 전의 기록에는 없다. */
  buzz: boolean
  effects: boolean; tiles: 'classic' | 'goods'; mahjong: number[]
  /** 다 푼 타일 매치 판. 0.12.0 전의 기록에는 없다. */
  trio: number[]
  /** 다 푼 색 물 나누기 판. 0.13.0 전의 기록에는 없다. */
  water: number[]
  /** 다 푼 솔리테어 판. 0.16.0 전의 기록에는 없다. */
  cards: number[]
  favorites: GameId[]; practiced: boolean
}
