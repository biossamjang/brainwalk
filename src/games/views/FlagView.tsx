import { useEffect, useRef } from 'react'
import { Countdown } from '../../components/ui'
import { FLAG_LEVELS, START, afterCommand, isGoodFlags, makeFlags, needed, press, type Act, type FlagProblem, type Flags, type Side } from '../flags'
import type { GameDef, ViewProps } from '../registry'

interface S { stage: 'ready' | 'go' | 'told'; at: number; done: Side[]; marks: boolean[]; flags: Flags; slow: boolean }
const begin = (slow: boolean): S => ({ stage: 'ready', at: 0, done: [], marks: [], flags: START, slow })
const NAME = { blue: '청기', white: '백기' }
const Flag = ({ side, act }: { side: Side; act: Act }) => <svg className={`flag ${act}`} viewBox="0 0 120 130" role="img" aria-label={`${NAME[side]} ${act === 'up' ? '올라감' : '내려감'}`}>
  <path d="M16 7v118" stroke="#704220" strokeWidth="8" strokeLinecap="round" />
  <path d="M15 8v116" stroke="#cc8d47" strokeWidth="3" strokeLinecap="round" />
  <circle cx="16" cy="7" r="5.5" fill="#ffca51" stroke="#704220" strokeWidth="2" />
  <g className="cloth" strokeLinejoin="round">
    <path d="M20 14 Q43 -2 68 11 T115 10 Q102 36 114 60 Q94 74 68 61 T20 64 Z"
      fill={side === 'blue' ? '#1759bd' : '#fff'} stroke="#192f52" strokeWidth="3" />
    <path d="M23 16 Q42 2 64 12 Q42 7 23 26Z" fill={side === 'blue' ? '#529eff' : '#e0e9f6'} />
    <path d="M109 22 Q99 37 94 61 Q101 56 110 58 Q102 43 109 22Z" fill={side === 'blue' ? '#103f91' : '#c4d3e7'} />
    <text x="65" y="39" textAnchor="middle" fontSize="24" fontWeight="700"
      fill={side === 'blue' ? '#fff' : '#192f52'}>{NAME[side]}</text>
    {side === 'blue'
      ? <path d="M35 48q7-6 14 0t14 0 14 0 14 0" stroke="#fff" strokeWidth="3.5" fill="none" />
      : <path d="M35 48h56" stroke="#192f52" strokeWidth="3.5" strokeDasharray="8 4" />}
  </g>
</svg>
/** 문제에 ‘내려’ 구령이 없으면 1단계다. 1단계는 구령마다 깃발을 내린다. */
const resets = (p: FlagProblem) => !p.commands.some(c => c.act === 'down') && p.ms === FLAG_LEVELS[0]![3] * 1000

function View({ problem: p, state: s, phase, paused, noTimeLimit, set, submit, call }: ViewProps<FlagProblem, S>) {
  const c = p.commands[s.at]!, live = useRef({ s, set, submit, call }); live.current = { s, set, submit, call }
  const cue = phase === 'play' && s.stage === 'go' ? s.at : -1
  useEffect(() => { if (cue >= 0 && !paused) live.current.call(p.commands[cue]!.text) }, [cue, paused, p])
  useEffect(() => {
    if (phase !== 'play' || s.stage !== 'told' || paused) return
    const t = setTimeout(() => {
      const { s, set, submit } = live.current
      if (s.at + 1 < p.commands.length) set({ ...s, stage: 'go', at: s.at + 1, done: [] })
      else submit(isGoodFlags(s.marks), s)
    }, s.marks.at(-1) ? 1100 : 2200)
    return () => clearTimeout(t)
  }, [phase, s.stage, s.at, paused, p])
  if (phase !== 'play') return <ol className="calls">{p.commands.map((x, i) => <li key={i}><b>{x.text}</b><span>{x.not ? '그대로 두기' : '깃발 움직이기'}</span></li>)}</ol>
  if (s.stage === 'ready') return <>
    <p className="ask">깃발을 누르면 올라가고, 다시 누르면 내려가요. 구령은 다섯 번 나와요.</p>
    <div className="flags"><Flag side="blue" act="down" /><Flag side="white" act="down" /></div>
    <button className="primary" onClick={() => set({ ...s, stage: 'go' })}>구령 시작</button>
  </>
  const act = (a: { side: Side; act: Act } | 'keep') => {
    if (s.stage !== 'go') return
    const r = press(c, s.done, a)
    if (r === 'more' && a !== 'keep') return set({ ...s, done: [...s.done, a.side], flags: { ...s.flags, [a.side]: a.act } })
    // 틀려도 다음 구령을 위해 깃발은 구령대로 놓는다
    set({ ...s, stage: 'told', marks: [...s.marks, r === 'right'], flags: resets(p) ? { ...START, ...Object.fromEntries(needed(c).map(x => [x, c.act])) } : afterCommand(s.flags, c, false) })
  }
  const told = s.stage === 'told', ok = s.marks.at(-1)
  const flags = resets(p) && !told && s.done.length === 0 ? START : s.flags
  return <>
    <p className={`call ${told ? (ok ? 'ok' : 'no') : ''}`} aria-live="assertive">{told ? (ok ? `맞아요! ${c.text}` : `구령은 “${c.text}”였어요`) : c.text}</p>
    <div className="flags">{(['blue', 'white'] as Side[]).map(side => {
      // 누를 때마다 올라감과 내려감이 바뀐다. 두 깃발 구령에서 이미 움직인 깃발은 다시 눌러도 틀리지 않는다.
      const next: Act = flags[side] === 'up' ? 'down' : 'up'
      return <button key={side} disabled={told || s.done.includes(side)} onClick={() => act({ side, act: next })} aria-label={`${NAME[side]} ${next === 'up' ? '올리기' : '내리기'}`}><Flag side={side} act={flags[side]} /></button>
    })}</div>
    <button className="secondary" disabled={told} onClick={() => act('keep')}>그대로 두기</button>
    {!noTimeLimit && <Countdown ms={s.slow ? p.ms * 1.5 : p.ms} running={!paused && !told} onDone={() => act('keep')} id={`${s.at}-${s.slow}`} />}
    <p className="note">구령 {s.at + 1}/5</p>
  </>
}
export const flagGame: GameDef<FlagProblem, S> = {
  how: '구령에 맞는 깃발 그림을 누르세요. 누를 때마다 올라가고 내려가요. ‘하지 마’ 구령에는 그대로 두면 돼요.',
  make: makeFlags, start: () => begin(false), retry: () => begin(true),
  hint: () => '헷갈리기 쉬워요. 이번에는 조금 더 천천히 해 봐요.',
  solution: () => '이런 구령이었어요. 함께 읽어 보세요.', View,
}
