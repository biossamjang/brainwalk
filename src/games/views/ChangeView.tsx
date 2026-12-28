import { won } from '../../components/ui'
import { PATHS } from '../../services/assets'
import { Picture } from '../../components/ui'
import { CASH, isRightChange, makeChange, type ChangeProblem } from '../change'
import type { GameDef, ViewProps } from '../registry'

interface S { cash: number[] }
const Receipt = ({ p }: { p: ChangeProblem }) => <dl className="receipt">
  {p.goods.map(g => <div key={g.label}><dt><Picture path={PATHS.item(g.item)} />{g.label}</dt><dd>{won(g.price)}</dd></div>)}
  <div className="paid"><dt>손님이 낸 돈</dt><dd>{won(p.paid)}</dd></div>
</dl>
/** 가장 적은 장수로 내는 방법 */
const best = (n: number) => CASH.map(v => { const k = Math.floor(n / v); n -= k * v; return k ? `${won(v)} ${k}개` : '' }).filter(Boolean).join(', ')

function View({ problem: p, state: s, phase, retrying, set, submit }: ViewProps<ChangeProblem, S>) {
  if (phase !== 'play') return <Receipt p={p} />
  const sum = s.cash.reduce((a, b) => a + b, 0)
  return <>
    <p className="ask">{retrying ? `물건값은 모두 ${won(p.sum)}이에요. ${won(p.paid)}에서 빼 보세요.` : '거스름돈을 얼마 드려야 할까요?'}</p>
    <Receipt p={p} />
    <p className="chosen" aria-live="polite"><span>고른 돈</span><b>{won(sum)}</b></p>
    <div className="cash">{CASH.filter(v => v < p.paid).map(v => <button key={v} className={v < 1000 ? 'coin' : ''} disabled={s.cash.length >= 40} onClick={() => set({ cash: [...s.cash, v] })}>{won(v)}</button>)}</div>
    <div className="two"><button className="secondary" disabled={!sum} onClick={() => set({ cash: s.cash.slice(0, -1) })}>하나 취소</button><button className="secondary" disabled={!sum} onClick={() => set({ cash: [] })}>모두 취소</button></div>
    <button className="primary" disabled={!sum} onClick={() => submit(isRightChange(p, s.cash), s)}>이만큼 드리기</button>
  </>
}
export const changeGame: GameDef<ChangeProblem, S> = {
  how: '물건값을 보고, 손님께 드릴 거스름돈만큼 지폐와 동전을 누르세요.',
  make: makeChange, start: () => ({ cash: [] }), retry: () => ({ cash: [] }),
  hint: p => `금액이 조금 달라요. 물건값은 모두 ${won(p.sum)}이에요.`,
  solution: p => `거스름돈은 ${won(p.answer)}이에요. ${best(p.answer)}로 드리면 돼요.`, View,
}
