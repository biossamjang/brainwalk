import { describe, expect, it } from 'vitest'
import { addDays, koreanDay, weekStart } from '../src/engine/clock'
import { answerOffer, applyFirstTry, newLevel } from '../src/engine/difficulty'
import { TUNE_NAMES, mix, tuneNotes, tuneSeconds } from '../src/engine/tunes'
import { DOUBLES, GROUPS } from '../src/games/data/groups'
import { GROUP_LEVELS, makeGroup } from '../src/games/group'
import { FACES, LAYOUTS } from '../src/games/data/mahjong'
import { STAGES, hintPair, isFree, linksOf, makeMahjong, over, playout, reshuffle } from '../src/games/mahjong'
import { DEALS } from '../src/games/data/deals'
import { HOME, SOLO, SOLO_STAGES, WASTE, canFinish, canMove, dealOut, deckOf, finished, grab, makeCards as dealCards, moveCards, pack, solveCards, stepOn, turnOver, unpack } from '../src/games/solitaire'
import { TRIOS } from '../src/games/data/trio'
import { TRIO_STAGES, coversOf, drop, makeTrio, openOf, remix, trioKinds, tryOut } from '../src/games/trio'
import { WATERS, amount, full, makeWater, pour, solve, solved, veilOf } from '../src/games/water'
import { areaOf, below, shapeOf, surface, tiltFor, turn } from '../src/games/tube'
import { GAMES, KINDS } from '../src/games/catalog'
import { PROVERBS } from '../src/games/data/proverbs'
import { EASY_WORDS, HARD_WORDS, LONG_WORDS, SHORT_WORDS } from '../src/games/data/words'
import { INITIAL_LEVELS, initials, makeInitial } from '../src/games/initials'
import { PROVERB_LEVELS, fullProverb, makeProverb } from '../src/games/proverb'
import { unseen } from '../src/services/recent'
import { makeDailyPlan } from '../src/engine/dailyPlan'
import { seeded } from '../src/engine/random'
import { LEGS, REST_CARDS, STOPS, TOTAL_KM, position, reached, restCardNo, seasonCards } from '../src/engine/travel'
import { DAILY_MIN, DAILY_V01, DAILY_V10 } from '../src/games/catalog'
import { fitSize, isNeighbor, makePath, tapPath } from '../src/games/path'
import { makeChange, isRightChange } from '../src/games/change'
import { CARD_LEVELS, makeCards } from '../src/games/cards'
import { GLANCE_LEVELS, SEARCH_LEVELS, makeGlance, makeSearch } from '../src/games/glance'
import { makeNumber, makeOrder, numberAnswer } from '../src/games/sequence'
import { START, afterCommand, makeFlags, needed, press } from '../src/games/flags'
import { SHOP_LEVELS, isRightShop, makeShop, shopMaxLevel } from '../src/games/shopping'
import { ITEMS, ITEM_IDS } from '../src/games/items'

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
  it('지난 지점을 순서대로 돌려주고, 완주까지 모두 준다', () => {
    expect(reached(120).map(s => s.id)).toEqual(['city_02', 'city_03', 'rest60', 'city_04', 'rest100', 'city_05'])
    expect(reached(5000).length).toBe(STOPS.length); expect(reached(5000).at(-1)!.id).toBe('city_01'); expect(reached(1199).some(s => s.id === 'city_01')).toBe(false)
  })
  it('휴게소 그림 카드는 세 곳마다 한 장, 모두 열 장이다', () => {
    const no = STOPS.filter(s => s.kind === 'rest').map(s => restCardNo(s.id)); expect(no.slice(0, 6)).toEqual([0, 0, 1, 0, 0, 2])
    expect(no.filter(Boolean)).toEqual(REST_CARDS.map((_, i) => i + 1)); expect(restCardNo('city_02')).toBe(0)
  })
  it('계절 엽서는 그 주의 계절부터, 겹치지 않게 네 장을 모은다', () => {
    const weeks = ['2027-01-25', '2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22', '2027-07-05']
    expect([...seasonCards([...weeks].reverse()).values()]).toEqual([4, 1, 2, 3, 4, 2])
    expect(['2027-03-01', '2027-06-07', '2027-09-06', '2027-12-06', '2027-01-04'].map(d => seasonCards([d]).get(d))).toEqual([1, 2, 3, 4, 4])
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
  it('상품 20종으로 다섯 단계를 모두 연다', () => {
    expect(new Set(Object.values(ITEMS)).size).toBe(ITEM_IDS.length)
    expect(shopMaxLevel()).toBe(SHOP_LEVELS.length)
    const seen = new Set<string>()
    SHOP_LEVELS.forEach(([need, total], i) => { for (let s = 0; s < 200; s++) {
      const p = makeShop(i + 1, seeded(s)); p.shelf.forEach(x => seen.add(x))
      expect(p.shelf.length).toBe(total); expect(new Set(p.shelf).size).toBe(total)
      expect(p.targets.length).toBe(need); expect(new Set(p.targets).size).toBe(need); expect(p.targets.every(t => p.shelf.includes(t))).toBe(true)
    } })
    expect(seen.size).toBe(ITEM_IDS.length)
  })
  it('목록은 진열대 안에 있고, 순서와 상관없이 맞으면 정답', () => {
    const p = makeShop(1, seeded(3))
    expect(p.targets.every(t => p.shelf.includes(t))).toBe(true)
    expect(isRightShop(p, [...p.targets].reverse())).toBe(true); expect(isRightShop(p, p.targets.slice(1))).toBe(false)
  })
})
describe('카드', () => {
  it('상품이 충분하면 기호 없이 상품만 쓰고, 모든 상품이 나온다', () => {
    const seen = new Set<string>()
    for (let s = 0; s < 200; s++) makeCards(5, seeded(s)).deck.forEach(f => seen.add(f))
    expect([...seen].sort()).toEqual([...ITEM_IDS].sort())
  })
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
describe('순간 기억·찾기', () => {
  it('정답은 보기에 하나뿐이고, 물음표 자리의 그림이다', () => {
    for (let l = 1; l <= 5; l++) for (let s = 0; s < 200; s++) {
      const p = makeGlance(l, seeded(s))
      expect(p.cells[p.ask]).toBe(p.answer); expect(p.cells.filter(Boolean).length).toBe(GLANCE_LEVELS[l - 1]![0])
      expect(p.choices.length).toBe(GLANCE_LEVELS[l - 1]![2]); expect(new Set(p.choices).size).toBe(p.choices.length); expect(p.choices).toContain(p.answer)
    }
  })
  it('찾을 그림의 수가 정확하다', () => {
    for (let l = 1; l <= 5; l++) for (let s = 0; s < 200; s++) {
      const p = makeSearch(l, seeded(s))
      expect(p.cells.length).toBe(SEARCH_LEVELS[l - 1]![0]); expect(p.cells.filter(c => c === p.target).length).toBe(p.count)
    }
  })
})
describe('순서·숫자 기억', () => {
  it('같은 칸과 숫자가 바로 이어지지 않는다', () => {
    for (let l = 1; l <= 5; l++) for (let s = 0; s < 200; s++) {
      const o = makeOrder(l, seeded(s)), n = makeNumber(l, seeded(s))
      expect(o.order.every((x, i) => x !== o.order[i - 1] && x < o.pads)).toBe(true); expect(n.digits.every((x, i) => x !== n.digits[i - 1])).toBe(true)
      if (n.reverse) expect(numberAnswer(n)).not.toEqual(n.digits)
    }
  })
  it('거꾸로 누르기', () => expect(numberAnswer({ mode: 'number', digits: [3, 8, 1], reverse: true, ms: 1 })).toEqual([1, 8, 3]))
})
describe('추천 기록', () => {
  it('좋아하는 게임, 많이 틀린 게임, 오래 쉰 게임이 들어간다', () => {
    // 수요일: 주제 후보가 G05, G06뿐이라 나머지 셋이 기록으로 정해진다
    for (let s = 0; s < 100; s++) expect(makeDailyPlan('2027-01-06', DAILY_MIN, { favorites: ['G04'], wrongRate: { G03: .8, G01: .2 }, lastPlayed: { G07: '2026-12-01', G02: '2027-01-05' } }, seeded(s)).slice(2)).toEqual(['G04', 'G03', 'G07'])
  })
})
describe('배경음악', () => {
  it('마디마다 4박자가 맞고, 멜로디 음이 곡 안에 있다', () => TUNE_NAMES.forEach(n => {
    const notes = tuneNotes(n), bar = tuneSeconds(n) / 16
    for (let b = 0; b < 16; b++) {
      const m = notes.filter(x => x.part === 'melody' && x.at >= b * bar - 1e-6 && x.at < (b + 1) * bar - 1e-6)
      expect(m.length).toBeGreaterThan(0); m.forEach(x => expect(x.at + x.len).toBeLessThanOrEqual((b + 1) * bar + 1e-6))
    }
    notes.forEach(x => { expect(Number.isInteger(x.midi)).toBe(true); expect(x.midi).toBeGreaterThanOrEqual(43); expect(x.midi).toBeLessThanOrEqual(84) })
    expect(Math.max(...notes.map(x => x.at))).toBeLessThan(tuneSeconds(n))
  }))
  it('소리가 찌그러지지 않고, 끝과 처음이 이어진다', async () => { for (const n of TUNE_NAMES) {
    const x = await mix(n, 8000, async () => {})
    expect(x.length).toBe(Math.round(tuneSeconds(n) * 8000)); expect(x.every(v => Math.abs(v) <= .81)).toBe(true)
    expect(Math.abs(x[0]! - x.at(-1)!)).toBeLessThan(.15)
  } })
})
const batchim = (w: string) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 > 0 }
describe('속담 완성', () => {
  it('문제마다 오답이 셋이고, 정답과 겹치거나 조사로 답이 드러나지 않는다', () => { for (const p of PROVERBS.flat()) {
    expect(p.wrong.length, p.answer).toBe(3); expect(new Set([p.answer, ...p.wrong]).size, p.answer).toBe(4); expect(p.meaning).toMatch(/요\.$/)
    if (p.answer.length > 1) expect(p.meaning, `${p.answer}: 뜻풀이에 정답이 드러남`).not.toContain(p.answer)
    if (/^(이|가|을|를|은|는|과|와|으로|로)( |$)/.test(p.after)) p.wrong.forEach(w => expect(batchim(w), `${p.answer}/${w}`).toBe(batchim(p.answer)))
  } })
  it('같은 속담이 두 번 들어 있지 않다', () => { const all = PROVERBS.flat().map(fullProverb); expect(new Set(all).size).toBe(all.length); PROVERBS.forEach(x => expect(x.length).toBeGreaterThanOrEqual(100)) })
  it('보기에 정답이 하나 있다', () => PROVERB_LEVELS.forEach(([, n], i) => { for (let s = 0; s < 100; s++) { const p = makeProverb(i + 1, seeded(s)); expect(p.choices.length).toBe(n); expect(p.choices.filter(c => c === p.answer).length).toBe(1) } }))
})
describe('초성 낱말', () => {
  it('초성을 바르게 뽑는다', () => { expect(initials('사과').join('')).toBe('ㅅㄱ'); expect(initials('딸기').join('')).toBe('ㄸㄱ'); expect(initials('옥수수').join('')).toBe('ㅇㅅㅅ') })
  it('설명에 답이 없고 같은 낱말이 두 번 나오지 않는다', () => {
    const all = [...EASY_WORDS, ...SHORT_WORDS, ...LONG_WORDS, ...HARD_WORDS]; expect(new Set(all.map(w => w.word)).size).toBe(all.length)
    all.forEach(w => { expect(w.clue, w.word).toBeTruthy(); expect(w.clue).not.toContain(w.word) })
    ;[EASY_WORDS, SHORT_WORDS].forEach(x => { expect(x.length).toBeGreaterThanOrEqual(90); x.forEach(w => expect(w.word.length, w.word).toBe(2)) })
    ;[LONG_WORDS, HARD_WORDS].forEach(x => { expect(x.length).toBeGreaterThanOrEqual(90); x.forEach(w => { expect(w.word.length, w.word).toBeGreaterThanOrEqual(3); expect(w.word.length, w.word).toBeLessThanOrEqual(5) }) })
  })
  it('모든 단계가 글자판이고, 초성만으로는 고를 수 없다', () => { for (let l = 1; l <= 5; l++) for (let s = 0; s < 400; s++) {
    const p = makeInitial(l, seeded(s)), left = [...p.tiles]
    expect(p.type).toBe('build'); expect(p.tiles.length).toBe(Math.max(INITIAL_LEVELS[l - 1]![1], p.word.length + 3))
    for (const c of p.word) { const i = left.indexOf(c); expect(i).toBeGreaterThanOrEqual(0); left.splice(i, 1) }
    expect(left.some(c => [...p.word].includes(c))).toBe(false)
    expect(left.filter(c => initials(p.word).includes(initials(c)[0]!)).length, p.word).toBeGreaterThanOrEqual(2)
  } })
})
describe('끼리끼리 묶기', () => {
  it('묶음마다 낱말이 넉넉하고 겹치지 않는다', () => { expect(new Set(GROUPS.map(g => g.name)).size).toBe(GROUPS.length); GROUPS.forEach(g => { expect(new Set(g.words).size, g.name).toBe(g.words.length); expect(g.words.filter(w => w.length <= 3 && !DOUBLES.includes(w)).length, g.name).toBeGreaterThanOrEqual(4) }) })
  it('두 곳에 맞는 낱말은 정해 둔 것뿐이다', () => expect([...DOUBLES].sort()).toEqual(['눈', '대구', '배', '파리', '화성'].sort()))
  it('낱말마다 갈 곳이 하나이고, 묶음의 낱말 수가 서로 다르다', () => GROUP_LEVELS.forEach((l, i) => { for (let s = 0; s < 400; s++) {
    const p = makeGroup(i + 1, seeded(s)), g = p.groups.map(x => GROUPS.find(y => y.name === x.name)!), fits = (w: string) => g.filter(x => x.words.includes(w)).length
    expect(p.groups.length).toBe(l.groups); expect(new Set(p.words).size).toBe(l.words + l.extras); expect(p.extras!.length).toBe(l.extras)
    p.groups.forEach((x, k) => { expect(x.words.length).toBeGreaterThanOrEqual(2); expect(x.words.length).toBeLessThanOrEqual(4); x.words.forEach(w => { expect(g[k]!.words).toContain(w); expect(fits(w), w).toBe(1) }) })
    expect(new Set(p.groups.map(x => x.words.length)).size).toBeGreaterThan(1); p.extras!.forEach(w => expect(fits(w), w).toBe(0))
    expect(l.groups - new Set(g.map(x => x.kind)).size).toBe(l.pairs)
    // 답이 갈릴 수 있는 갈래(차림, 하늘)는 남는 낱말로도 함께 나오지 않는다
    const stars = g.map(x => x.kind).filter(k => k.startsWith('*')); expect(new Set(stars).size).toBe(stars.length)
    p.extras!.forEach(w => GROUPS.filter(x => x.words.includes(w)).forEach(x => expect(stars, w).not.toContain(x.kind)))
  } }))
})
describe('최근 문제 피하기', () => {
  it('한 단계의 속담을 다 보기 전에는 같은 속담이 나오지 않고, 다 본 뒤에는 오래된 것부터 나온다', () => PROVERB_LEVELS.forEach(([set], i) => { const id = `t${i}`, n = PROVERBS[set]!.length, r = seeded(7 + i), got = Array.from({ length: n * 2 }, () => fullProverb(unseen(id, () => makeProverb(i + 1, r), fullProverb)))
    expect(new Set(got.slice(0, n)).size).toBeGreaterThanOrEqual(n - 2); got.forEach((k, j) => expect(got.slice(Math.max(0, j - 50), j)).not.toContain(k)) }))
})
describe('색 물 나누기', () => {
  it('붓기 규칙: 같은 색 위나 빈 병에만, 자리만큼 옮긴다', () => {
    const s = [[1, 2, 2], [1, 1, 2], [], [3, 3, 3, 3], [2]]
    expect(amount(s, [0, 1])).toBe(1); expect(pour(s, [0, 1]).slice(0, 2)).toEqual([[1, 2], [1, 1, 2, 2]])
    expect(amount(s, [0, 2])).toBe(2); expect(amount(s, [0, 3])).toBe(0); expect(amount(s, [3, 2])).toBe(0); expect(amount(s, [2, 0])).toBe(0); expect(amount(s, [0, 0])).toBe(0)
    expect(s[0]).toEqual([1, 2, 2])
  })
  it('모든 문제를 풀 수 있고, 찾은 풀이가 실제로 끝까지 통한다', () => WATERS.forEach(({ colors, empty }, i) => { for (let s = 0; s < 5; s++) {
    const { bottles } = makeWater(i + 1, seeded(s), 2), n = new Map<number, number>()
    expect(bottles.length).toBe(colors + empty); bottles.flat().forEach(c => n.set(c, (n.get(c) ?? 0) + 1)); expect(n.size).toBe(colors); n.forEach(v => expect(v).toBe(4)); expect(bottles.some(full)).toBe(false)
    let now = bottles; for (const m of solve(bottles)!) { expect(amount(now, m)).toBeGreaterThan(0); now = pour(now, m) }
    expect(solved(now)).toBe(true)
  } }))
  it('풀 수 없는 상태를 알아낸다', () => { expect(solve([[1, 2, 1, 2], [2, 1, 2, 1]])).toBeNull(); expect(solve([[1, 1, 1, 1], []])).toEqual([]) })
  it('일일 추천에는 나오지 않는다', () => expect(DAILY_V10).not.toContain('G10'))
  it('가린 색은 드러난 뒤 다시 가려지지 않고, 맨 위의 색은 늘 보인다', () => { const s = [[1, 2, 3, 3], [2, 2, 1, 3], []], v = veilOf(s); expect(v).toEqual([2, 3, 0])
    const a = pour(s, [0, 2]), w = veilOf(a, v); expect(w).toEqual([1, 3, 0]); expect(veilOf(s, w)).toEqual([1, 3, 0]) })
  it('기울여도 물의 양이 그대로이고, 적게 남을수록 더 기울여야 쏟아진다', () => { const s = shapeOf(42, 34); let last = 0
    for (const v of [4, 3, 2, 1]) { const t = tiltFor(s, v), p = turn(s.poly, t, [21, 0]), y = surface(p, v * s.unit); expect(areaOf(below(p, y)) / s.unit).toBeCloseTo(v, 1); expect(Math.abs(y)).toBeLessThan(.5); expect(t).toBeGreaterThan(last); last = t } expect(last).toBeLessThan(90) })
})
it('일요일에 고른 두 게임이 맨 앞에 오고 다섯 종이 겹치지 않는다', () => { for (let i = 0; i < 100; i++) {
  const p = makeDailyPlan('2027-01-03', DAILY_V10, { favorites: ['G13'], wrongRate: { G05: .5 }, lastPlayed: { G01: '2026-12-20' } }, seeded(i), ['G09', 'G13'])
  expect(p.slice(0, 2)).toEqual(['G09', 'G13']); expect(new Set(p).size).toBe(5)
} })
describe('마작 짝 맞추기', () => {
  it('배치마다 짝수 장이고, 겹치거나 떠 있는 패가 없고, 화면 폭을 넘지 않는다', () => LAYOUTS.forEach(({ name, spots }) => {
    expect(spots.length % 2, name).toBe(0); expect(Math.max(...spots.map(s => s.x)), name).toBeLessThanOrEqual(14); expect(Math.max(...spots.map(s => s.y)), name).toBeLessThanOrEqual(12)
    spots.forEach((a, i) => { expect(spots.some((b, j) => j !== i && b.z === a.z && over(a, b)), `${name} 겹침`).toBe(false)
      if (a.z) for (const dx of [0, 1]) for (const dy of [0, 1]) expect(spots.some(b => b.z === a.z - 1 && a.x + dx >= b.x && a.x + dx < b.x + 2 && a.y + dy >= b.y && a.y + dy < b.y + 2), `${name} 받침`).toBe(true) })
  }))
  it('모든 판을 풀 수 있고, 힌트만 따라가도 거의 끝난다', () => { for (let n = 1; n <= STAGES; n++) for (const theme of ['classic', 'goods'] as const) {
    const r = seeded(n), p = makeMahjong(n, r, theme, 3), { spots } = LAYOUTS[n - 1]!, links = linksOf(spots), count = new Map<number, number>()
    expect(p.faces.length).toBe(spots.length); p.faces.forEach(f => count.set(f, (count.get(f) ?? 0) + 1)); count.forEach(c => expect(c % 2).toBe(0)); expect(Math.max(...p.faces)).toBeLessThan(theme === 'goods' ? ITEM_IDS.length : FACES.length)
    let faces = p.faces, gone = faces.map(() => false), mixes = 0
    while (!gone.every(Boolean)) { const h = hintPair(faces, links, gone, r); if (h) { expect(faces[h[0]]).toBe(faces[h[1]]); gone = gone.map((x, i) => x || h.includes(i)) } else { ({ faces, gone } = reshuffle(spots, links, faces, gone, r)); mixes++ } }
    expect(mixes, `${n}판`).toBeLessThanOrEqual(1)
  } }, 30000)
  it('섞어도 남은 그림과 장수가 같고 풀 수 있다', () => { const r = seeded(3), { spots } = LAYOUTS[11]!, links = linksOf(spots), p = makeMahjong(12, r), gone = p.faces.map(() => false)
    for (let i = 0; i < 9; i++) { const h = hintPair(p.faces, links, gone, r); if (h) gone[h[0]] = gone[h[1]] = true }
    const n = reshuffle(spots, links, p.faces, gone, r), of = (f: number[], g: boolean[]) => f.filter((_, i) => !g[i]).sort((a, b) => a - b); expect(of(n.faces, n.gone)).toEqual(of(p.faces, gone))
    expect(Array.from({ length: 300 }, () => playout(n.faces, links, n.gone, r)).some(Boolean)).toBe(true) })
  it('막힌 패는 집을 수 없다', () => { const s = [{ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }], l = linksOf(s), g = (...x: number[]) => (i: number) => x.includes(i)
    expect(l.map(x => isFree(x, g()))).toEqual([false, false, true, true]); expect(isFree(l[1]!, g(2))).toBe(true); expect(isFree(l[0]!, g(3))).toBe(true) })
})
describe('타일 매치', () => {
  it('판마다 3의 배수이고, 위층은 네 귀퉁이가 모두 받쳐진다', () => TRIOS.forEach(({ name, spots }) => {
    expect(spots.length % 3, name).toBe(0); expect(Math.max(...spots.map(s => s.x)), name).toBeLessThanOrEqual(14); expect(Math.max(...spots.map(s => s.y)), name).toBeLessThanOrEqual(12); expect(new Set(spots.map(s => `${s.x},${s.y},${s.z}`)).size).toBe(spots.length)
    spots.filter(s => s.z).forEach(a => { for (const dx of [-1, 1]) for (const dy of [-1, 1]) expect(spots.some(b => b.z === a.z - 1 && b.x === a.x + dx && b.y === a.y + dy), name).toBe(true) })
  }))
  it('바구니: 같은 그림끼리 붙고 셋이면 비운다', () => { const eq = (a: number, b: number) => a === b
    expect(drop([1, 2, 1].sort(), 1, eq)).toEqual({ full: [1, 1, 1, 2], tray: [2], hit: [1, 1, 1] }); expect(drop([1, 2], 1, eq)).toEqual({ full: [1, 1, 2], tray: [1, 1, 2], hit: [] }) })
  it('그림은 셋씩 있고, 만든 순서대로 담으면 넘치지 않는다', () => { for (let n = 1; n <= TRIO_STAGES; n++) { const r = seeded(n), covers = coversOf(TRIOS[n - 1]!), { faces } = makeTrio(n, r, 3), c = new Map<number, number>()
    expect(faces.length).toBe(covers.length); faces.forEach(f => c.set(f, (c.get(f) ?? 0) + 1)); c.forEach(v => expect(v % 3).toBe(0)); expect(c.size).toBeLessThanOrEqual(trioKinds(n, covers.length)) } })
  it('모든 판을 실제로 끝까지 비울 수 있다', () => { for (let n = 1; n <= TRIO_STAGES; n++) { const r = seeded(n + 50), covers = coversOf(TRIOS[n - 1]!), start = { on: covers.map(() => true), tray: [] }, { faces } = makeTrio(n, r, 3)
    let ok = false; for (let i = 0; i < 1500 && !ok; i++) ok = tryOut(faces, covers, start, r, i % 2 ? 1 : .93); expect(ok, `${n}판`).toBe(true) } }, 60000)
  it('섞어도 남은 그림이 같고 바구니는 그대로다', () => { const r = seeded(9), covers = coversOf(TRIOS[14]!), { faces } = makeTrio(15, r, 2), on = covers.map(() => true), tray: number[] = []
    for (let i = 0; i < 4; i++) { const k = openOf(covers, on)[0]!; on[k] = false; tray.push(faces[k]!) }
    const next = remix(faces, covers, { on, tray }, r), of = (f: number[]) => f.filter((_, i) => on[i]).sort((a, b) => a - b); expect(of(next)).toEqual(of(faces)); next.forEach((f, i) => { if (!on[i]) expect(f).toBe(faces[i]) }) })
})
it('자유 게임의 종류에 모든 게임이 한 번씩 들어 있다', () => expect(KINDS.flatMap(k => k[1]).sort()).toEqual(GAMES.map(g => g.id).sort()))
describe('솔리테어', () => {
  const card = (s: number, n: number) => s * 13 + n - 1
  it('카드 52장이 한 번씩 나오고, 판마다 배치가 40개이며 겹치지 않는다', () => { expect(DEALS.length).toBe(SOLO_STAGES); expect(new Set(DEALS.flat()).size).toBe(40 * SOLO_STAGES); for (const d of DEALS) for (const n of d.slice(0, 5)) expect([...deckOf(n)].sort((a, b) => a - b)).toEqual(Array.from({ length: 52 }, (_, i) => i)) })
  it('배치를 모두 끝까지 풀 수 있고, 찾은 풀이가 규칙에 맞는다', () => DEALS.forEach((list, i) => list.slice(0, 6).forEach(n => { const { draw } = SOLO[i]!; let t = dealOut(deckOf(n)); const plan = solveCards(t, draw); expect(plan, `${i + 1}판 ${n}`).toBeTruthy()
    for (const s of plan!) { let x = t; for (let k = 0; k < s.turns; k++) x = turnOver(x, draw); expect(canMove(x, s.from, s.to, s.n)).toBe(true); t = stepOn(t, draw, s); expect(t.cols.flat().length + t.deck.length + t.home.reduce((a, b) => a + b)).toBe(52) } expect(finished(t)).toBe(true) })))
  it('색을 번갈아 하나 작은 카드만 놓고, 빈 줄에는 K만 놓는다', () => { const t = { cols: [[card(0, 8)], [card(1, 7)], [card(3, 7)], [], [card(2, 13), card(0, 12)], [card(1, 1)], [card(0, 2)]], shut: [0, 0, 0, 0, 0, 0, 0], deck: [], pos: 0, home: [0, 0, 0, 0] }
    expect(canMove(t, 1, 0)).toBe(true); expect(canMove(t, 2, 0)).toBe(false); expect(canMove(t, 1, 3)).toBe(false); expect(canMove(t, 4, 3, 2)).toBe(true); expect(canMove(t, 5, HOME)).toBe(true); expect(canMove(t, 6, HOME)).toBe(false); expect(moveCards(t, 4, 3, 2).cols[3]).toEqual([card(2, 13), card(0, 12)]) })
  it('카드를 넘기고 다시 엎는다. 세 장씩이면 마지막에는 남은 만큼만 넘긴다', () => { const t = { ...dealOut(deckOf(1)), deck: [1, 2, 3, 4, 5] }; const a = turnOver(t, 3), b = turnOver(a, 3); expect([a.pos, b.pos, turnOver(b, 3).pos]).toEqual([3, 5, 0]); expect(grab(a, WASTE)).toEqual([3]); expect(moveCards({ ...a, cols: [[], ...t.cols.slice(1)] }, WASTE, 0).deck).toEqual([1, 2, 4, 5]) })
  it('되돌리기 기록을 그대로 되살린다', () => { let t = dealOut(dealCards(25, seeded(3)).deck); t = turnOver(t, 3); expect(unpack(pack(t))).toEqual(t); const e = { cols: [[], [], [], [], [], [], []], shut: [0, 0, 0, 0, 0, 0, 0], deck: [], pos: 0, home: [13, 13, 13, 13] }; expect(unpack(pack(e))).toEqual(e); expect(canFinish(e, 3)).toBe(true) })
})

