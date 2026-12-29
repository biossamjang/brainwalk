import { useEffect, useRef } from 'react'
import { Countdown, rows } from '../../components/ui'
import type { GameDef, ViewProps } from '../registry'
import { fitSize, makePath, tapPath, type PathProblem } from '../path'

interface S { stage: 'show' | 'move'; cells: number[]; note: string }
/** 보드 내부 폭. 좌우 여백 16px을 뺀다. */
const usable = () => Math.min(window.innerWidth, 560) - 32
const begin = (p: PathProblem): S => ({ stage: 'show', cells: [p.path[0]!], note: '' })

function Board({ p, cells, onTap }: { p: PathProblem; cells: number[]; onTap?: (c: number) => void }) {
  const goal = p.path.at(-1)!, n = p.size
  const at = (c: number) => `${(c % n) * 60 + 28},${Math.floor(c / n) * 60 + 28}`
  return <div className="room" style={rows(n)}><div className="board" style={{ gridTemplateColumns: `repeat(${n}, 1fr)`, maxWidth: n * 88 }}>
    <svg viewBox={`0 0 ${n * 60 - 4} ${n * 60 - 4}`} aria-hidden="true"><polyline points={cells.map(at).join(' ')} /></svg>
    {Array.from({ length: n * n }, (_, c) => {
      const k = cells.indexOf(c), start = c === p.path[0], end = c === goal
      const mark = start ? '출발' : end ? '집' : k > 0 ? String(k) : ''
      return <button key={c} className={`${k >= 0 ? 'on' : ''} ${end ? 'end' : ''}`} disabled={!onTap} onClick={() => onTap?.(c)}
        aria-label={`${Math.floor(c / n) + 1}줄 ${(c % n) + 1}칸${mark ? `, ${end && k > 0 ? `${k}번째, 집` : mark}` : ''}`}><span>{mark}</span></button>
    })}
  </div></div>
}
function View({ problem: p, state: s, phase, paused, noTimeLimit, set, submit, useHelp, remake, say }: ViewProps<PathProblem, S>) {
  const fit = useRef(remake); fit.current = remake
  useEffect(() => {
    const check = () => { if (phase === 'play' && fitSize(usable()) < p.size) fit.current() }
    check(); addEventListener('resize', check)
    return () => removeEventListener('resize', check)
  }, [p, phase])
  if (phase !== 'play') return <Board p={p} cells={phase === 'hint' ? s.cells : p.path} />
  const go = () => { set({ ...s, stage: 'move' }); say(`집까지 ${p.path.length - 1}칸을 차례로 누르세요.`) }
  if (s.stage === 'show') return <>
    <p className="ask">길을 잘 봐 두세요.</p>
    <Board p={p} cells={p.path} />
    {!noTimeLimit && <Countdown ms={p.ms} running={!paused} onDone={go} id={p.path.join()} />}
    <button className="primary" onClick={go}>다 봤어요</button>
  </>
  const tap = (c: number) => {
    const r = tapPath(p, s.cells, c)
    if (r === 'ignore') return set({ ...s, note: s.cells.includes(c) ? '' : '바로 옆 칸을 눌러 주세요.' })
    if (r === 'wrong') return submit(false, s)
    const cells = [...s.cells, c]
    if (r === 'goal') return submit(true, { ...s, cells, note: '' })
    set({ ...s, cells, note: `잘하고 있어요. ${p.path.length - cells.length}칸 남았어요.` })
  }
  return <>
    <p className="ask" aria-live="polite">{s.note || `집까지 ${p.path.length - 1}칸을 차례로 누르세요.`}</p>
    <Board p={p} cells={s.cells} onTap={tap} />
    <button className="secondary" onClick={() => useHelp(begin(p))}>길 다시 보기</button>
  </>
}
export const pathGame: GameDef<PathProblem, S> = {
  how: '잠깐 보이는 길을 기억했다가, 출발에서 집까지 차례로 누르세요.',
  make: (l, r) => makePath(l, usable(), r), start: begin, retry: begin,
  hint: () => '조금 달라요. 길을 한 번 더 보고 해 봐요.',
  solution: () => '번호 순서대로 가는 길이었어요.', View,
}
