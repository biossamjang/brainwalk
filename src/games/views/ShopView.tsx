import { Countdown, josa, rows } from '../../components/ui'
import { Goods } from '../../components/Goods'
import { ITEMS, type ItemId } from '../items'
import type { GameDef, ViewProps } from '../registry'
import { isRightShop, makeShop, type ShopProblem } from '../shopping'

interface S { stage: 'list' | 'shelf'; chosen: ItemId[] }
const begin = (): S => ({ stage: 'list', chosen: [] })
const names = (p: ShopProblem) => p.targets.map(t => ITEMS[t]).join(', ')
const List = ({ p }: { p: ShopProblem }) => <ul className="shoplist" style={{ gridTemplateColumns: `repeat(${Math.min(3, p.targets.length)}, 1fr)`, ...rows(p.targets.length / 3) }}>{p.targets.map(t => <li key={t}><Goods face={t} /></li>)}</ul>

function View({ problem: p, state: s, phase, paused, noTimeLimit, set, submit, useHelp, say }: ViewProps<ShopProblem, S>) {
  if (phase !== 'play') return <List p={p} />
  const go = () => { set({ stage: 'shelf', chosen: [] }); say('목록에 있던 물건을 고르세요.') }
  if (s.stage === 'list') return <>
    <p className="ask">살 물건 {p.targets.length}개를 외워 두세요.</p>
    <List p={p} />
    {!noTimeLimit && <Countdown ms={p.ms} running={!paused} onDone={go} id={p.targets.join()} />}
    <button className="primary" onClick={go}>다 외웠어요</button>
  </>
  const toggle = (i: ItemId) => set({ ...s, chosen: s.chosen.includes(i) ? s.chosen.filter(x => x !== i) : [...s.chosen, i] })
  return <>
    <p className="ask">목록에 있던 물건을 고르세요. <b>{s.chosen.length}/{p.targets.length}개</b></p>
    <div className={`shelf ${p.shelf.length > 12 ? 'wide' : ''}`} style={rows(p.shelf.length / (p.shelf.length > 12 ? 4 : 3))}>{p.shelf.map(i => <button key={i} aria-pressed={s.chosen.includes(i)} disabled={!s.chosen.includes(i) && s.chosen.length >= p.targets.length} onClick={() => toggle(i)}><Goods face={i} /></button>)}</div>
    <div className="acts"><button className="secondary" onClick={() => useHelp(begin())}>목록 다시 보기</button><button className="primary" disabled={s.chosen.length !== p.targets.length} onClick={() => submit(isRightShop(p, s.chosen), s)}>다 골랐어요</button></div>
  </>
}
export const shopGame: GameDef<ShopProblem, S> = {
  how: '장보기 목록을 외운 뒤, 진열대에서 같은 물건을 고르세요.',
  make: makeShop, start: begin, retry: begin,
  hint: () => '조금 달라요. 목록을 다시 보고 골라 봐요.',
  solution: p => `살 물건은 ${josa(names(p), '이었어요', '였어요')}.`, View,
}
