import { Countdown, josa, rows } from '../../components/ui'
import { Goods } from '../../components/Goods'
import { ITEMS } from '../items'
import { makeGlance, makeSearch, type GlanceProblem, type SearchProblem } from '../glance'
import type { GameDef, ViewProps } from '../registry'

interface S { stage: 'look' | 'answer'; found: number[] }
type P = GlanceProblem | SearchProblem
const begin = (): S => ({ stage: 'look', found: [] })
const place = (c: number) => `${Math.floor(c / 3) + 1}줄 ${(c % 3) + 1}칸`

function Glance({ problem: p, state: s, phase, paused, noTimeLimit, set, submit, useHelp, say }: ViewProps<GlanceProblem, S>) {
  const show = phase !== 'play' || s.stage === 'look'
  const go = () => { set({ ...s, stage: 'answer' }); say('물음표 자리에 있던 그림을 고르세요.') }
  const board = <div className="room" style={rows(3)}><div className="spots">{p.cells.map((x, i) => <div key={i} className={i === p.ask && (!show || phase !== 'play') ? 'asked' : ''} role={x || i === p.ask ? 'img' : undefined}
    aria-label={show && x ? `${place(i)}, ${ITEMS[x]}` : !show && i === p.ask ? `${place(i)}, 물음표` : undefined}>{show ? x && <Goods face={x} /> : i === p.ask && <b>?</b>}</div>)}</div></div>
  if (phase !== 'play') return board
  if (s.stage === 'look') return <>
    <p className="ask">어떤 그림이 어디에 있는지 보세요.</p>{board}
    {!noTimeLimit && <Countdown ms={p.ms} running={!paused} onDone={go} id={p.cells.join()} />}
    <button className="primary" onClick={go}>다 봤어요</button>
  </>
  return <>
    <p className="ask">물음표 자리에 있던 그림을 고르세요.</p>{board}
    <div className={`shelf final ${p.choices.length === 4 ? 'four' : ''}`}>{p.choices.map(x => <button key={x} onClick={() => submit(x === p.answer, s)}><Goods face={x} /></button>)}</div>
    <button className="secondary" onClick={() => useHelp(begin())}>그림 다시 보기</button>
  </>
}
function Search({ problem: p, state: s, phase, set, submit }: ViewProps<SearchProblem, S>) {
  const over = phase === 'solved' || phase === 'solution'
  const tap = (i: number) => {
    if (p.cells[i] !== p.target) return submit(false, s)
    const found = [...s.found, i]
    if (found.length === p.count) return submit(true, { ...s, found })
    set({ ...s, found })
  }
  return <>
    {phase === 'play' && <div className="target" aria-live="polite"><Goods face={p.target} /><p className="ask">{josa(ITEMS[p.target], '을', '를')} 모두 찾으세요. {s.found.length}/{p.count}</p></div>}
    {phase !== 'hint' && <div className="cards search" style={{ gridTemplateColumns: `repeat(${p.cells.length === 9 ? 3 : 4}, 1fr)`, ...rows(p.cells.length / (p.cells.length === 9 ? 3 : 4)) }}>{p.cells.map((x, i) => {
      const hit = s.found.includes(i) || (over && x === p.target)
      return <button key={i} className={`up ${hit ? 'found' : ''}`} disabled={phase !== 'play' || hit} onClick={() => tap(i)} aria-label={`${ITEMS[x]}${hit ? ', 찾음' : ''}`}><Goods face={x} />{hit && <span className="tick" aria-hidden="true">✓</span>}</button>
    })}</div>}
  </>
}
const View = (v: ViewProps<P, S>) => (v.problem.mode === 'base' ? <Glance {...(v as ViewProps<GlanceProblem, S>)} /> : <Search {...(v as ViewProps<SearchProblem, S>)} />)
export const glanceGame: GameDef<P, S> = {
  modes: { base: '순간 기억', search: '그림 찾기' },
  how: m => (m === 'search' ? '여러 그림 가운데 정해진 그림을 모두 찾아 누르세요. 천천히 해도 돼요.' : '그림이 잠깐 보여요. 어디에 무엇이 있었는지 기억했다가, 물음표 자리의 그림을 고르세요.'),
  make: (l, r, m) => (m === 'search' ? makeSearch(l, r) : makeGlance(l, r)), start: begin, retry: begin,
  hint: p => (p.mode === 'base' ? '조금 달라요. 그림을 다시 보고 골라 봐요.' : `다른 그림이에요. ${josa(ITEMS[p.target], '을', '를')} 다시 찾아봐요.`),
  solution: p => (p.mode === 'base' ? `그 자리에는 ${josa(ITEMS[p.answer], '이', '가')} 있었어요.` : `${josa(ITEMS[p.target], '은', '는')} 모두 ${p.count}개였어요.`), View,
}
