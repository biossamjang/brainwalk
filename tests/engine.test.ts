import { describe, expect, it } from 'vitest'
import { addDays, koreanDay, weekStart } from '../src/engine/clock'
import { answerOffer, applyFirstTry, newLevel } from '../src/engine/difficulty'
import { makeDailyPlan } from '../src/engine/dailyPlan'
import { seeded } from '../src/engine/random'
import { LEGS, STOPS, TOTAL_KM, position, reached } from '../src/engine/travel'
import { DAILY_MIN, DAILY_V01, DAILY_V10 } from '../src/games/catalog'
import { fitSize, isNeighbor, makePath, tapPath } from '../src/games/path'
import { makeChange, isRightChange } from '../src/games/change'
import { CARD_LEVELS, makeCards } from '../src/games/cards'
import { START, afterCommand, makeFlags, needed, press } from '../src/games/flags'
import { isRightShop, makeShop, shopMaxLevel } from '../src/games/shopping'

const play = (s = newLevel(3), ...a: boolean[]) => a.reduce((x, c) => applyFirstTry(x.state, c), { state: s, hint: 'none' as string }) as ReturnType<typeof applyFirstTry>

describe('날짜', () => {
  it('한국 자정에 바뀐다', () => {
    expect(koreanDay(Date.parse('2027-01-03T14:59:59Z'))).toBe('2027-01-03')
    expect(koreanDay(Date.parse('2027-01-03T15:00:00Z'))).toBe('2027-01-04')
  })
  it('월요일에 새 주가 시작된다', () => {
    expect(weekStart('2027-01-03')).toBe('2026-12-28')
    expect(weekStart('2027-01-04')).toBe('2027-01-04')
  })
})
describe('난이도', () => {
  it('두 문제 연속 틀리면 한 단계만 내린다', () => expect(play(newLevel(3), false, false)).toMatchObject({ hint: 'down', state: { level: 2, recent: [] } }))
  it('세 번째 연속 오답은 단계를 두고 쉬기를 제안한다', () => expect(play(newLevel(3), false, false, false)).toMatchObject({ hint: 'offerRest', state: { level: 2, wrongStreak: 0 } }))
  it('최저 단계에서는 힌트를 늘린다', () => expect(play(newLevel(1), false, false)).toMatchObject({ hint: 'moreHint', state: { level: 1 } }))
  it('다섯 문제 연속 정답이면 제안하고, 거절하면 다시 다섯 문제를 기다린다', () => {
    const up = play(newLevel(3), true, true, true, true, true)
    expect(up.hint).toBe('offerUp'); expect(up.state.level).toBe(3)
    const no = answerOffer(up.state, false, 5)
    expect(play(no, true, true, true, true).hint).toBe('none')
    expect(answerOffer(up.state, true, 5).level).toBe(4)
  })
  it('5문제 중 4·3·2개', () => {
    expect(play(newLevel(3), true, true, false, true, true).hint).toBe('none')
    expect(play(newLevel(3), true, false, true, false, true).hint).toBe('moreHint')
    expect(play(newLevel(3), false, true, false, true, false)).toMatchObject({ hint: 'down', state: { level: 2 } })
  })
  it('고정하면 바뀌지 않는다', () => expect(applyFirstTry({ level: 3, recent: [], wrongStreak: 1 }, false, true).state.level).toBe(3))
})
describe('오늘의 다섯 게임', () => {
  it('5·7·9종 모두, 모든 요일에 서로 다른 다섯 종이다', () => {
    const empty = { favorites: [], wrongRate: {}, lastPlayed: {} }
    const full = { favorites: DAILY_V10, wrongRate: { G01: .5, G08: .9 }, lastPlayed: { G03: '2026-12-01', G09: '2026-12-02' } }
    for (const pool of [DAILY_V01, DAILY_MIN, DAILY_V10]) for (const h of [empty, full]) for (let i = 0; i < 700; i++) {
      const p = makeDailyPlan(addDays('2027-01-04', i), pool, h, seeded(i), i % 2 ? ['G01', 'G01'] : ['G04', 'G02'])
      expect(p.length).toBe(5); expect(new Set(p).size).toBe(5); expect(p.every(g => pool.includes(g))).toBe(true)
    }
  })
})
describe('여행', () => {
  it('총 1,200km, 도시 15곳, 휴게소 31곳', () => {
    expect(TOTAL_KM).toBe(1200)
    expect(STOPS.filter(s => s.kind === 'city').length).toBe(15)
    expect(STOPS.filter(s => s.kind === 'rest').length).toBe(31)
  })
  it('지난 지점을 순서대로 돌려주고, 시제품은 대전에서 멈춘다', () => {
    expect(reached(120, 1200).map(s => s.id)).toEqual(['city_02', 'city_03', 'rest60', 'city_04', 'rest100', 'city_05'])
    expect(reached(500).at(-1)!.id).toBe('city_04')
  })
  it('도시 번호는 이미지 명세와 같다', () => { expect(LEGS[13]!.slice(0, 2)).toEqual(['city_15', '춘천']); expect(LEGS[14]!.slice(0, 2)).toEqual(['city_01', '서울']) })
  it('현재 위치', () => { expect(position(10)).toMatchObject({ from: '수원', to: '천안', left: 20 }); expect(position(1200).finished).toBe(true) })
})
describe('산책길 기억', () => {
  it('화면 폭에 맞는 격자', () => { expect(fitSize(328)).toBe(5); expect(fitSize(296)).toBe(5); expect(fitSize(295)).toBe(4) })
  it('모든 단계에서 끊기지 않고 겹치지 않는 길', () => {
    for (let l = 1; l <= 10; l++) for (const w of [288, 328]) for (let s = 0; s < 50; s++) {
      const p = makePath(l, w, seeded(s))
      expect(new Set(p.path).size).toBe(p.path.length)
      p.path.slice(1).forEach((c, i) => expect(isNeighbor(p.path[i]!, c, p.size)).toBe(true))
    }
  })
  it('떨어진 칸은 오답이 아니다', () => {
    const p = { size: 3, path: [0, 1, 2], ms: 1 }
    expect(tapPath(p, [0], 8)).toBe('ignore'); expect(tapPath(p, [0], 3)).toBe('wrong')
    expect(tapPath(p, [0], 1)).toBe('step'); expect(tapPath(p, [0, 1], 2)).toBe('goal')
  })
})
describe('거스름돈', () => {
  it('거스름돈은 항상 100원 단위 양수', () => { for (let l = 1; l <= 5; l++) for (let s = 0; s < 200; s++) { const p = makeChange(l, seeded(s)); expect(p.answer > 0 && p.answer % 100 === 0).toBe(true) } })
  it('다른 조합도 정답', () => expect(isRightChange({ goods: [], sum: 6700, paid: 10000, answer: 3300 }, [1000, 1000, 500, 500, 100, 100, 100])).toBe(true))
})
describe('장보기', () => {
  it('준비된 상품 수만큼만 단계를 연다', () => { expect(shopMaxLevel(6)).toBe(1); expect(shopMaxLevel(12)).toBe(3); expect(shopMaxLevel(24)).toBe(5) })
  it('목록은 진열대 안에 있고, 순서와 상관없이 맞으면 정답', () => {
    const p = makeShop(1, seeded(3))
    expect(p.targets.every(t => p.shelf.includes(t))).toBe(true)
    expect(isRightShop(p, [...p.targets].reverse())).toBe(true); expect(isRightShop(p, p.targets.slice(1))).toBe(false)
  })
})
describe('카드', () => {
  it('모든 그림이 정확히 두 장씩', () => CARD_LEVELS.forEach((n, i) => {
    const d = makeCards(i + 1, seeded(i)).deck, c = new Map<string, number>()
    d.forEach(f => c.set(f, (c.get(f) ?? 0) + 1))
    expect(c.size).toBe(n); expect([...c.values()].every(v => v === 2)).toBe(true)
  }))
})
describe('청기백기', () => {
  it('이미 올라간 깃발을 올리라고 하지 않는다', () => {
    for (let l = 2; l <= 5; l++) for (let s = 0; s < 200; s++) {
      let f = START
      for (const c of makeFlags(l, seeded(s)).commands) { c.sides.forEach(x => expect(f[x]).not.toBe(c.act)); f = afterCommand(f, c, false) }
    }
  })
  it('하지 마 구령은 그대로 두는 것이 정답', () => {
    const c = { sides: ['blue' as const], act: 'up' as const, not: true, text: '' }
    expect(needed(c)).toEqual([]); expect(press(c, [], 'keep')).toBe('right'); expect(press(c, [], { side: 'blue', act: 'up' })).toBe('wrong')
  })
  it('두 깃발 구령은 둘 다 눌러야 끝난다', () => {
    const c = { sides: ['blue' as const, 'white' as const], act: 'up' as const, not: false, text: '' }
    expect(press(c, [], { side: 'blue', act: 'up' })).toBe('more'); expect(press(c, ['blue'], { side: 'white', act: 'up' })).toBe('right')
  })
})
