import { useRef } from 'react'
import { DEPTH, amount, full, makeWater, moves, pour, solve, solved, type Bottles, type Move, type WaterProblem } from '../water'
import type { GameDef, ViewProps } from '../registry'

/** 색 이름, 물 색, 문양 색, 문양(24×24). 색만으로 구별하지 않도록 문양을 함께 그린다. */
const INKS: [name: string, water: string, mark: string, d: string][] = [
  ['빨강 동그라미', '#d8432f', '#fff', 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z'],
  ['파랑 세모', '#2467c4', '#fff', 'M12 3.5 21 20H3z'],
  ['노랑 네모', '#f7cf45', '#5a4300', 'M5 5h14v14H5z'],
  ['초록 별', '#2c8a4b', '#fff', 'M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6-5.9-3.3-5.9 3.3 1.3-6.6L2.5 9.5l6.6-.8z'],
  ['보라 하트', '#7d4bb0', '#fff', 'M12 20.5C4 14.6 2.5 11 3.6 7.8 5 4 10 3.8 12 8c2-4.2 7-4 8.4-.2 1.1 3.2-.4 6.8-8.4 12.7z'],
  ['주황 마름모', '#f08a24', '#3d2100', 'M12 2.5 20 12l-8 9.5L4 12z'],
  ['하늘 물결', '#8fd8ee', '#0d4457', 'M2.5 7.5q4.7-5 9.5 0t9.5 0v4q-4.7 5-9.5 0t-9.5 0zM2.5 15q4.7-5 9.5 0t9.5 0v3.5q-4.700 5-9.5 0t-9.5 0z'],
  ['분홍 더하기', '#f49ac1', '#5c1136', 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'],
]
interface S { now: Bottles; past: Bottles[]; picked: number; extra: boolean; note: string; /** ‘한 수 보기’로 찾아 둔 나머지 풀이 */ plan: Move[] }
const begin = (p: WaterProblem): S => ({ now: p.bottles, past: [], picked: -1, extra: false, note: '', plan: [] })

function View({ problem: p, state: s, phase, set, submit }: ViewProps<WaterProblem, S>) {
  const play = phase === 'play', last = useRef<Move | undefined>(undefined), n = s.now.length
  const go = (m: Move, note = '', plan: Move[] = []) => {
    const now = pour(s.now, m); last.current = m
    const next: S = { ...s, now, past: [...s.past, s.now], picked: -1, plan, note: note || (full(now[m[1]]!) ? '한 병을 다 모았어요!' : '') }
    if (solved(now)) return submit(true, next)
    set(next)
  }
  const tap = (i: number) => {
    if (s.picked === i) return set({ ...s, picked: -1, note: '' })
    if (s.picked >= 0 && amount(s.now, [s.picked, i])) { const m: Move = [s.picked, i], h = s.plan[0]; return go(m, '', h && h[0] === m[0] && h[1] === m[1] ? s.plan.slice(1) : []) }
    // 부을 수 없는 병을 누르면 그 병을 새로 고른 것으로 본다
    if (s.now[i]!.length && !full(s.now[i]!)) { last.current = undefined; return set({ ...s, picked: i, note: '' }) }
  }
  const back = () => { last.current = undefined; set({ ...s, now: s.past.at(-1)!, past: s.past.slice(0, -1), picked: -1, note: '', plan: [] }) }
  const show = () => {
    const plan = s.plan.length ? s.plan : solve(s.now)
    if (plan?.length) return go(plan[0]!, `${plan[0]![0] + 1}번 병에서 ${plan[0]![1] + 1}번 병으로 옮겼어요.`, plan.slice(1))
    // 막힌 길이면 풀 수 있는 가장 가까운 곳까지 되돌린다
    for (let i = s.past.length - 1; i >= 0; i--) if (solve(s.past[i]!)) { last.current = undefined; return set({ ...s, now: s.past[i]!, past: s.past.slice(0, i), picked: -1, plan: [], note: '막힌 길이라 풀 수 있는 곳까지 되돌렸어요.' }) }
  }
  const stuck = play && !moves(s.now).length, cols = n <= 5 ? n : Math.ceil(n / 2)
  return <>
    {play && <p className="ask small" aria-live="polite">{stuck ? '더 옮길 곳이 없어요. 되돌리거나 한 수를 보세요.' : s.note || (s.picked >= 0 ? '부을 병을 누르세요.' : '옮길 물이 있는 병을 누르세요.')}</p>}
    <div className={`bottles ${n > 5 ? 'rows' : ''}`} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 64px))` }}>{s.now.map((b, i) => {
      const done = full(b), can = s.picked >= 0 && amount(s.now, [s.picked, i]) > 0, fresh = last.current?.[1] === i ? b.length - (s.past.at(-1)?.[i]?.length ?? b.length) : 0
      const names = [...b].reverse().map(c => INKS[c]![0].split(' ')[0]).join(', ')
      return <button key={i} className={`bottle ${s.picked === i ? 'up' : ''} ${can ? 'can' : ''} ${done ? 'full' : ''}`} disabled={!play || (done && s.picked < 0)} aria-pressed={s.picked === i} onClick={() => tap(i)}
        aria-label={`${i + 1}번 병, ${done ? `${names.split(',')[0]} 다 모음` : b.length ? `위에서부터 ${names}` : '비어 있음'}`}>
        <span className="glass">{Array.from({ length: DEPTH }, (_, k) => { const c = b[k]; return c === undefined ? <i key={k} /> : <i key={`${k}-${c}`} className={k >= b.length - fresh ? 'fresh' : ''} style={{ background: INKS[c]![1] }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={INKS[c]![3]} fill={INKS[c]![2]} /></svg></i> })}</span>
        <small>{done ? '✓' : i + 1}</small></button>
    })}</div>
    {play && <>
      <div className="two"><button className="secondary" disabled={!s.past.length} onClick={back}>되돌리기</button><button className="secondary" onClick={show}>한 수 보기</button></div>
      <div className="two"><button className="secondary" disabled={!s.past.length} onClick={() => { last.current = undefined; set(begin(p)) }}>처음부터</button><button className="secondary" disabled={s.extra} onClick={() => { last.current = undefined; set({ ...s, extra: true, picked: -1, plan: [], note: '빈 병을 하나 더 놓았어요.', now: [...s.now, []], past: s.past.map(x => [...x, []]) }) }}>빈 병 더하기</button></div>
    </>}
    <p className="note">옮긴 횟수 {s.past.length}번</p>
  </>
}
export const waterGame: GameDef<WaterProblem, S> = {
  how: '병을 누르고 다른 병을 누르면 맨 위의 물이 옮겨져요. 같은 색 위나 빈 병에만 부을 수 있어요. 한 병에 한 색씩 모으면 끝나요.',
  make: makeWater, key: p => p.bottles.map(b => b.join('')).join('|'), start: begin, retry: begin,
  hint: () => '천천히 다시 해 봐요.', solution: () => '한 병에 한 색씩 모으면 돼요.', View,
}
