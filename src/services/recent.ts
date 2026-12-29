/** 낸 문제를 다시 내지 않기 위한 기억. 잊어도 되는 값이라 기록·백업에는 넣지 않는다. */
const KEY = 'bw-recent', KEEP = 500, TRIES = 800
let seen: Record<string, string[]> = {}
try { seen = JSON.parse(localStorage.getItem(KEY) ?? '{}') as typeof seen } catch { /* 저장할 수 없으면 이번 실행 동안만 기억한다 */ }
/**
 * 아직 보지 않은 문제가 나올 때까지 다시 만든다. 그 단계의 문제를 모두 보았으면 본 지 오래된 것 가운데서 낸다.
 */
export function unseen<P>(id: string, make: () => P, key?: (p: P) => string): P {
  let p = make()
  if (!key) return p
  const old = Array.isArray(seen[id]) ? seen[id] : [], at = new Map(old.map((k, i) => [k, i])), met = new Map<string, P>()
  // 이미 본 것만 거듭 나오면 다 본 것으로 여기고 멈춘다
  for (let i = 0, still = 0; i < TRIES && still < met.size * 5 + 40; i++) {
    const k = key(p)
    if (!at.has(k)) { met.clear(); met.set(k, p); break }
    still = met.has(k) ? still + 1 : 0; met.set(k, p); p = make()
  }
  const list = [...met.keys()].sort((a, b) => (at.get(a) ?? -1) - (at.get(b) ?? -1)), k = list[Math.floor(Math.random() * Math.ceil(list.length / 4))]!
  seen[id] = [...old.filter(x => x !== k), k].slice(-KEEP)
  try { localStorage.setItem(KEY, JSON.stringify(seen)) } catch { /* 위와 같다 */ }
  return met.get(k)!
}
