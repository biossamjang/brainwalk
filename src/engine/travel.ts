export interface Stop { kind: 'city' | 'rest'; id: string; name: string; at: number; item: string }
/** 시제품 v0.1은 대전까지만 보상을 준다. 범위를 넓히면 쌓아 둔 거리의 보상이 그때 지급된다. */
export const REWARD_LIMIT_KM = 70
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
