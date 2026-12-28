export interface Stop { kind: 'city' | 'rest'; id: string; name: string; at: number; item: string }
/** 기획안 06장의 가상 거리. id의 번호는 ASSET_SPEC의 도시 번호와 같다(서울 01, 춘천 15). */
export const LEGS: [id: string, name: string, km: number, item: string][] = [
  ['city_02', '수원', 10, '화성'], ['city_03', '천안', 20, '호두과자'], ['city_04', '대전', 40, '우주기념품'],
  ['city_05', '전주', 50, '비빔밥'], ['city_06', '광주', 60, '무등산수박'], ['city_07', '목포', 70, '세발낙지'],
  ['city_08', '여수', 80, '동백꽃'], ['city_09', '순천', 80, '갈대'], ['city_10', '부산', 90, '갈매기'],
  ['city_11', '경주', 100, '금관'], ['city_12', '대구', 100, '사과'], ['city_13', '안동', 110, '하회탈'],
  ['city_14', '강릉', 120, '커피'], ['city_15', '춘천', 130, '닭갈비'], ['city_01', '서울', 140, '완주앨범'],
]
export const SNACKS = ['군밤', '호떡', '어묵', '옥수수', '감자구이', '식혜']
export const TOTAL_KM = LEGS.reduce((a, l) => a + l[2], 0)
/** 보상을 주는 마지막 거리. 넓히면 쌓아 둔 거리의 보상이 다음 접속 때 지급된다. */
export const REWARD_LIMIT_KM = TOTAL_KM

/** 거리 순으로 늘어놓은 모든 도시와 휴게소 */
export const STOPS: Stop[] = (() => {
  const out: Stop[] = []
  let from = 0, n = 0
  for (const [id, name, km, item] of LEGS) {
    // 도착점과 겹치는 휴게소는 두지 않는다
    for (let d = 30; d < km; d += 30) out.push({ kind: 'rest', id: `rest${from + d}`, name: '휴게소', at: from + d, item: SNACKS[n++ % SNACKS.length]! })
    from += km
    out.push({ kind: 'city', id, name, at: from, item })
  }
  return out
})()
/** 지금까지 지난 모든 지점. 이미 받은 것은 보상 장부가 걸러 낸다. */
export const reached = (km: number, limit = REWARD_LIMIT_KM) => STOPS.filter(s => s.at <= Math.min(km, limit))
export function position(km: number) {
  let from = 0, name = '서울'
  for (const [, to, leg] of LEGS) {
    if (km < from + leg) return { from: name, to, left: from + leg - km, ratio: (km - from) / leg, finished: false }
    from += leg; name = to
  }
  return { from: '춘천', to: '서울', left: 0, ratio: 1, finished: true }
}
/**
 * 주 7일 특별 엽서의 그림 번호(봄 1 ~ 겨울 4). 받은 순서대로, 그 주의 계절 그림을 먼저 주고
 * 이미 있으면 아직 없는 다음 계절을 준다. 네 장을 모두 모은 뒤에는 그 주의 계절을 다시 준다.
 * 보상 장부만 보고 정하므로 예전 기록과 백업에도 그대로 적용된다.
 */
export function seasonCards(mondays: string[]): Map<string, number> {
  const out = new Map<string, number>()
  for (const day of [...new Set(mondays)].sort()) {
    const now = Math.floor(((Number(day.slice(5, 7)) + 9) % 12) / 3), have = new Set(out.values())
    const next = [0, 1, 2, 3].map(i => (now + i) % 4 + 1).find(n => !have.has(n))
    out.set(day, next ?? now + 1)
  }
  return out
}
export const SEASONS = ['봄', '여름', '가을', '겨울']
/** 휴게소 세 곳마다 한 장씩 주는 그림 카드. 카드가 없는 휴게소면 0. 장부를 따로 두지 않고 휴게소 순서로 정한다. */
export const REST_CARDS = ['군밤', '호떡', '어묵', '옥수수', '감자구이', '식혜', '호숫가', '바다', '단풍', '별밤']
const RESTS = STOPS.filter(s => s.kind === 'rest').map(s => s.id)
export const restCardNo = (id: string) => { const n = RESTS.indexOf(id) + 1; return n > 0 && n % 3 === 0 ? n / 3 : 0 }
