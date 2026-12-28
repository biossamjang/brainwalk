import { useEffect } from 'react'
import { fullProverb, makeProverb, type ProverbProblem } from '../proverb'
import type { GameDef, ViewProps } from '../registry'

interface S { help: boolean; wrong: string[] }
function View({ problem: p, state: s, phase, paused, submit, useHelp, say }: ViewProps<ProverbProblem, S>) {
  const play = phase === 'play'
  useEffect(() => { if (play && !paused) say(`${p.before}, 무엇, ${p.after}`) }, [p, play, paused])
  return <>
    <p className="saying">{p.before}{phase === 'solved' || phase === 'solution' ? <b>{p.answer}</b> : <span className="blank" role="img" aria-label="빈칸">?</span>}{p.after}</p>
    {(s.help || !play) && phase !== 'hint' && <p className="meaning"><b>뜻</b> {p.meaning}</p>}
    {play && <>
      <p className="ask small">빈칸에 들어갈 말을 고르세요.</p>
      <div className="choices">{p.choices.map(c => <button key={c} disabled={s.wrong.includes(c)} onClick={() => (c === p.answer ? submit(true, s) : submit(false, { ...s, wrong: [...s.wrong, c] }))}>{c}</button>)}</div>
      {!s.help && <button className="secondary" onClick={() => useHelp({ ...s, help: true })}>뜻 보기</button>}
    </>}
  </>
}
export const proverbGame: GameDef<ProverbProblem, S> = {
  how: '널리 쓰는 속담을 완성해 보세요. 빈칸에 들어갈 말을 고르면 돼요. 시간 제한은 없어요.',
  make: makeProverb, key: fullProverb,
  start: () => ({ help: false, wrong: [] }), retry: () => ({ help: true, wrong: [] }),
  hint: p => `조금 달라요. 뜻은 이래요. ${p.meaning}`,
  solution: () => '이런 속담이에요. 함께 읽어 보세요.', View,
}
