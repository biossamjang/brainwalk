import { useEffect, useRef, useState } from 'react'
import { Countdown, rows } from '../../components/ui'
import { makeNumber, makeOrder, numberAnswer, type NumberProblem, type OrderProblem } from '../sequence'
import type { GameDef, ViewProps } from '../registry'

interface S { stage: 'look' | 'answer'; typed: number[] }
type P = OrderProblem | NumberProblem
const begin = (): S => ({ stage: 'look', typed: [] })

function Order({ problem: p, state: s, phase, paused, noTimeLimit, retrying, set, submit, useHelp, say }: ViewProps<OrderProblem, S>) {
  // 짝수 번째는 꺼짐, 홀수 번째는 켜짐. 중단했다가 돌아오면 처음부터 다시 보여 준다.
  const [step, setStep] = useState(0), looking = phase === 'play' && s.stage === 'look'
  const live = useRef({ s, set, say }); live.current = { s, set, say }
  const slow = noTimeLimit || retrying
  useEffect(() => { if (looking) setStep(0) }, [looking, paused, p])
  useEffect(() => {
    if (!looking || paused) return
    const t = setTimeout(() => {
      if (step >= p.order.length * 2) { const { s, set, say } = live.current; set({ ...s, stage: 'answer' }); say('켜진 순서대로 누르세요.') }
      else setStep(step + 1)
    }, step % 2 ? (slow ? 1300 : 900) : step ? 350 : 800)
    return () => clearTimeout(t)
  }, [looking, paused, step, p, slow])
  const lit = looking && step % 2 ? p.order[(step - 1) / 2] : -1
  const done = phase === 'solved' || phase === 'solution'
  const tap = (i: number) => {
    if (p.order[s.typed.length] !== i) return submit(false, s)
    const typed = [...s.typed, i]
    if (typed.length === p.order.length) return submit(true, { ...s, typed })
    set({ ...s, typed })
  }
  const last = s.typed.at(-1)
  return <>
    {phase === 'play' && <p className="ask" aria-live="polite">{looking ? '불이 켜지는 순서를 보세요.' : `켜진 순서대로 누르세요. ${s.typed.length}/${p.order.length}`}</p>}
    {phase !== 'hint' && <div className="room" style={rows(p.pads === 4 ? 2 : 3)}><div className="pads" style={{ gridTemplateColumns: `repeat(${p.pads === 4 ? 2 : 3}, 1fr)` }}>{Array.from({ length: p.pads }, (_, i) => {
      const at = done ? p.order.flatMap((x, k) => (x === i ? [k + 1] : [])).join(', ') : ''
      return <button key={i} className={lit === i ? 'lit' : at ? 'was' : !looking && !done && last === i ? 'last' : ''} disabled={looking || done} onClick={() => tap(i)} aria-label={`${i + 1}번 칸${lit === i ? ', 켜짐' : at ? `, ${at}번째` : ''}`}>{lit === i ? '●' : at}</button>
    })}</div></div>}
    {phase === 'play' && !looking && <button className="secondary" onClick={() => useHelp(begin())}>순서 다시 보기</button>}
  </>
}
function Numbers({ problem: p, state: s, phase, paused, noTimeLimit, set, submit, useHelp, say }: ViewProps<NumberProblem, S>) {
  const answer = numberAnswer(p), shown = <p className="digits" role="img" aria-label={p.digits.join(' ')}>{p.digits.join(' ')}</p>
  useEffect(() => { if (phase === 'play' && s.stage === 'look' && !paused) say(p.digits.join(', ')) }, [p, phase, s.stage, paused])
  if (phase === 'hint') return null
  if (phase !== 'play') return <>{shown}{p.reverse && <p className="digits small">거꾸로 {answer.join(' ')}</p>}</>
  const order = p.reverse ? '거꾸로' : '그대로'
  const go = () => { set({ ...s, stage: 'answer' }); say(`숫자를 ${order} 누르세요.`) }
  if (s.stage === 'look') return <>
    <p className="ask">숫자를 외우세요. {p.reverse ? <>이번에는 <b>거꾸로</b> 눌러요.</> : '본 그대로 눌러요.'}</p>{shown}
    {!noTimeLimit && <Countdown ms={p.ms} running={!paused} onDone={go} id={p.digits.join()} />}
    <button className="primary" onClick={go}>다 외웠어요</button>
  </>
  const full = s.typed.length === p.digits.length
  return <>
    <p className="ask">외운 숫자를 {p.reverse ? <u>거꾸로</u> : '그대로'} 누르세요.</p>
    <p className="digits" aria-live="polite">{p.digits.map((_, i) => s.typed[i] ?? '_').join(' ')}</p>
    <div className="keys" style={rows(4)}>{[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => <button key={d} disabled={full} onClick={() => set({ ...s, typed: [...s.typed, d] })}>{d}</button>)}
      <button className="wide" disabled={!s.typed.length} onClick={() => set({ ...s, typed: s.typed.slice(0, -1) })}>하나 지우기</button><button disabled={full} onClick={() => set({ ...s, typed: [...s.typed, 0] })}>0</button></div>
    <div className="acts"><button className="secondary" onClick={() => useHelp(begin())}>숫자 다시 보기</button><button className="primary" disabled={!full} onClick={() => submit(s.typed.join() === answer.join(), s)}>다 눌렀어요</button></div>
  </>
}
const View = (v: ViewProps<P, S>) => (v.problem.mode === 'base' ? <Order {...(v as ViewProps<OrderProblem, S>)} /> : <Numbers {...(v as ViewProps<NumberProblem, S>)} />)
export const sequenceGame: GameDef<P, S> = {
  modes: { base: '순서 기억', number: '숫자 기억' },
  how: m => (m === 'number' ? '숫자를 외웠다가 누르세요. ‘거꾸로’라고 나오면 뒤에서부터 눌러요.' : '칸에 불이 차례로 켜져요. 켜진 순서대로 누르세요.'),
  make: (l, r, m) => (m === 'number' ? makeNumber(l, r) : makeOrder(l, r)), start: begin, retry: begin,
  hint: p => (p.mode === 'base' ? '순서가 조금 달라요. 이번에는 천천히 보여 드릴게요.' : '숫자가 조금 달라요. 다시 보고 눌러 봐요.'),
  solution: p => (p.mode === 'base' ? '번호 순서대로 켜졌어요.' : p.reverse ? '이 숫자를 거꾸로 누르는 문제였어요.' : '이 숫자였어요.'), View,
}
