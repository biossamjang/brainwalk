/** 얼마 전에 낸 문제를 다시 내지 않기 위한 기억. 잊어도 되는 값이라 기록·백업에는 넣지 않는다. */
const KEY = 'bw-recent', KEEP = 9
let seen: Record<string, string[]> = {}
try { seen = JSON.parse(localStorage.getItem(KEY) ?? '{}') as typeof seen } catch { /* 저장할 수 없으면 이번 실행 동안만 기억한다 */ }
/** 최근에 나오지 않은 문제가 나올 때까지 다시 만든다. 몇 번 해도 안 되면 그대로 낸다. */
export function unseen<P>(id: string, make: () => P, key?: (p: P) => string): P {
  let p = make()
  if (!key) return p
  const old = Array.isArray(seen[id]) ? seen[id] : []
  for (let i = 0; i < 40 && old.includes(key(p)); i++) p = make()
  seen[id] = [...old.filter(k => k !== key(p)), key(p)].slice(-KEEP)
  try { localStorage.setItem(KEY, JSON.stringify(seen)) } catch { /* 위와 같다 */ }
  return p
}
