import { makeGroup, type GroupProblem } from '../group'
import type { GameDef, ViewProps } from '../registry'

interface S { picked: string[]; found: string[]; misses: number; names: boolean; note: string }
function View({ problem: p, state: s, phase, set, submit, useHelp }: ViewProps<GroupProblem, S>) {
  const play = phase === 'play', done = p.groups.filter(g => !play || s.found.includes(g.name)), rest = p.groups.filter(g => !done.includes(g))
  const left = p.words.filter(w => rest.some(g => g.words.includes(w)))
  const tap = (w: string) => set({ ...s, note: '', picked: s.picked.includes(w) ? s.picked.filter(x => x !== w) : s.picked.length < p.size ? [...s.picked, w] : s.picked })
  const check = () => {
    const best = Math.max(...rest.map(g => g.words.filter(w => s.picked.includes(w)).length)), hit = best === p.size && rest.find(g => g.words.every(w => s.picked.includes(w)))
    if (hit) {
      const next: S = { ...s, picked: [], found: [...s.found, hit.name], note: `맞아요! ‘${hit.name}’끼리 묶었어요.` }
      return next.found.length === p.groups.length - 1 || rest.length === 1 ? submit(true, next) : set(next)
    }
    const next: S = { ...s, misses: s.misses + 1, note: best === p.size - 1 ? '아까워요! 하나만 달라요.' : '서로 다른 묶음이 섞여 있어요.' }
    // 한 번에 맞힌 것으로 세지 않되, 묶어 둔 것은 그대로 두고 이어서 한다
    if (next.misses > p.spare) useHelp(next); else set(next)
  }
  return <>
    {play && <p className="ask small">비슷한 낱말 {p.size}개씩 묶으세요. {s.found.length}/{p.groups.length}묶음</p>}
    {done.length > 0 && <ul className="bundles">{done.map(g => <li key={g.name}><b>{g.name}</b><span>{g.words.join(', ')}</span></li>)}</ul>}
    {play && <>
      {s.names && <p className="meaning"><b>남은 묶음</b> {rest.map(g => g.name).join(', ')}</p>}
      <div className={`bundle ${p.words.length > 12 ? 'many' : ''}`}>{left.map(w => <button key={w} aria-pressed={s.picked.includes(w)} onClick={() => tap(w)}>{w}</button>)}</div>
      <p className="tell" role="status">{s.note}</p>
      <button className="primary" disabled={s.picked.length < p.size} onClick={check}>묶기 {s.picked.length}/{p.size}</button>
      {!s.names && <button className="secondary" onClick={() => useHelp({ ...s, names: true, note: '' })}>묶음 이름 보기</button>}
      {s.misses > p.spare && <button className="secondary" onClick={() => submit(false, s)}>풀이 보기</button>}
    </>}
  </>
}
const begin = (): S => ({ picked: [], found: [], misses: 0, names: false, note: '' })
export const groupGame: GameDef<GroupProblem, S> = {
  how: '섞여 있는 낱말을 비슷한 것끼리 묶으세요. 시간 제한은 없어요.',
  make: makeGroup, key: p => p.groups.map(g => g.name).sort().join(), start: begin, retry: begin,
  hint: () => '비슷한 것끼리 다시 묶어 봐요.', solution: () => '이렇게 묶을 수 있어요.', View,
}
