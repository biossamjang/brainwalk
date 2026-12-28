import type { Day } from '../types'
const DAY = 86_400_000
/** 기기 시간대와 상관없이 한국 날짜를 돌려준다. */
export const koreanDay = (now = Date.now()): Day => new Date(now + 9 * 3_600_000).toISOString().slice(0, 10)
export const addDays = (d: Day, n: number): Day => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10)
/** 0=일요일 */
export const weekday = (d: Day) => new Date(d).getUTCDay()
/** 그 주의 월요일 */
export const weekStart = (d: Day): Day => addDays(d, -((weekday(d) + 6) % 7))
