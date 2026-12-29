import { useEffect, useRef } from 'react'
import { Countdown, rows } from '../../components/ui'
import { Goods, faceName } from '../../components/Goods'
import { useApp } from '../../services/store'
import { isGoodCards, makeCards, type CardProblem } from '../cards'
import type { GameDef, ViewProps } from '../registry'

interface S { stage: 'look' | 'find'; open: number[]; found: number[]; turns: number }
const begin = (): S => ({ stage: 'look', open: [], found: [], turns: 0 })

function View({ problem: p, state: s, phase, paused, noTimeLimit, set, submit, say }: ViewProps<CardProblem, S>) {
  const live = useRef({ s, set }); live.current = { s, set }
  // 주간 7종 미션을 마칠 때마다 뒷면 무늬가 하나씩 바뀐다
  const back = useApp(a => (a.rewards ?? []).filter(r => r.type === 'weekVariety').length % 4)
  const miss = phase === 'play' && s.open.length === 2
  useEffect(() => {
    if (!miss || paused) return
    const t = setTimeout(() => { const { s, set } = live.current; if (s.open.length === 2) set({ ...s, open: [] }) }, 1600)
    return () => clearTimeout(t)
  }, [miss, paused, s.turns])
  const looking = s.stage === 'look', all = phase !== 'play' || looking
  const go = () => { set({ ...s, stage: 'find' }); say('같은 그림 두 장을 찾으세요.') }
  const flip = (i: number) => {
    const open = s.open.length === 2 ? [] : s.open
    if (open.includes(i)) return
    const now = [...open, i]
    if (now.length < 2) return set({ ...s, open: now })
    const turns = s.turns + 1, match = p.deck[now[0]!] === p.deck[i]
    const next: S = match ? { ...s, turns, open: [], found: [...s.found, ...now] } : { ...s, turns, open: now }
    if (next.found.length === p.deck.length) return submit(isGoodCards(p, turns), next, true)
    set(next)
  }
  const cols = p.deck.length === 6 ? 3 : 4
  return <>
    {phase === 'play' && <p className="ask" aria-live="polite">{looking ? '카드를 잠깐 봐 두세요.' : s.open.length === 1 ? `${faceName(p.deck[s.open[0]!]!)}의 짝을 찾으세요.` : miss ? '다른 그림이에요. 이어서 찾아보세요.' : `같은 그림 두 장을 찾으세요. ${s.found.length / 2}/${p.pairs}쌍`}</p>}
    <div className="cards" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, ...rows(p.deck.length / cols) }}>{p.deck.map((f, i) => {
      const found = s.found.includes(i), up = all || found || s.open.includes(i)
      return <button key={i} className={`${up ? 'up' : `back${back}`} ${found ? 'found' : ''}`} disabled={all || found} onClick={() => flip(i)} aria-label={up ? `${i + 1}번 카드, ${faceName(f)}${found ? ', 찾음' : ''}` : `${i + 1}번 카드, 뒤집혀 있음`}>{up ? <Goods face={f} /> : <span aria-hidden="true">?</span>}</button>
    })}</div>
    {phase === 'play' && looking && <>{!noTimeLimit && <Countdown ms={p.previewMs} running={!paused} onDone={go} id={p.deck.join()} />}<button className="primary" onClick={go}>다 봤어요</button></>}
  </>
}
export const cardGame: GameDef<CardProblem, S> = {
  how: '카드를 잠깐 본 뒤, 같은 그림 두 장을 차례로 찾으세요.',
  make: makeCards, start: begin, retry: begin,
  hint: () => '천천히 다시 찾아봐요.', solution: () => '모두 찾았어요.', View,
}
