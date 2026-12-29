import { useEffect } from 'react'
import { Goods } from '../../components/Goods'
import { Picture, josa, rows } from '../../components/ui'
import { PATHS } from '../../services/assets'
import { initials, makeInitial, type InitialProblem, type OldInitialProblem } from '../initials'
import type { GameDef, ViewProps } from '../registry'

/** picked는 누른 글자판의 번호. 같은 글자가 둘일 수 있어 글자 대신 번호로 적는다. */
interface S { help: boolean; picked: number[] }
function View({ problem: p, state: s, phase, paused, set, submit, useHelp, say }: ViewProps<InitialProblem | OldInitialProblem, S>) {
  const play = phase === 'play', over = phase === 'solved' || phase === 'solution', letters = [...p.word], first = initials(p.word)
  useEffect(() => { if (play && !paused && p.clue) say(p.clue) }, [p, play, paused])
  const typed = p.type === 'build' ? s.picked.map(i => p.tiles[i]!) : []
  const full = typed.length === letters.length
  return <>
    {over ? p.item ? <div className="answer"><Goods face={p.item} /></div> : <p className="meaning">{p.clue}</p>
      : p.item ? <div className="clue"><Picture path={PATHS.item(p.item)} alt="문제 그림" fallback={<p className="meaning">그림을 불러오지 못했어요. 초성을 보고 맞춰 보세요.</p>} /></div> : <p className="clue ask">{p.clue}</p>}
    <div className="letters" role="img" aria-label={over ? p.word : `초성 ${first.join(' ')}${typed.length ? `, 고른 글자 ${typed.join(' ')}` : ''}`}>{letters.map((c, i) => {
      const shown = over ? c : typed[i] ?? (s.help && i === 0 ? c : '')
      return <span key={i} className={shown ? 'on' : ''}>{shown || first[i]}</span>
    })}</div>
    {play && p.type === 'choose' && <><p className="ask small">초성에 맞는 낱말을 고르세요.</p>
      <div className="choices">{p.choices.map(c => <button key={c} onClick={() => submit(c === p.word, s)}>{c}</button>)}</div></>}
    {play && p.type === 'build' && <><p className="ask small">글자를 차례로 눌러 낱말을 만드세요.</p>
      <div className="tiles" style={rows(p.tiles.length / 4)}>{p.tiles.map((c, i) => <button key={i} disabled={full || s.picked.includes(i)} onClick={() => set({ ...s, picked: [...s.picked, i] })}>{c}</button>)}</div>
      <div className={`acts ${s.help ? '' : 'three'}`}>{!s.help && <button className="secondary" onClick={() => useHelp({ ...s, help: true })}>첫 글자 보기</button>}<button className="secondary" disabled={!s.picked.length} onClick={() => set({ ...s, picked: s.picked.slice(0, -1) })}>하나 지우기</button><button className="primary" disabled={!full} onClick={() => submit(typed.join('') === p.word, s)}>다 됐어요</button></div></>}
    {play && p.type === 'choose' && !s.help && <button className="secondary" onClick={() => useHelp({ ...s, help: true })}>첫 글자 보기</button>}
  </>
}
export const initialGame: GameDef<InitialProblem | OldInitialProblem, S> = {
  how: '그림이나 설명을 보고, 글자를 차례로 눌러 낱말을 만드세요. 시간 제한은 없어요.',
  make: makeInitial, key: p => p.word,
  start: () => ({ help: false, picked: [] }), retry: () => ({ help: true, picked: [] }),
  hint: p => `조금 달라요. 첫 글자는 ‘${p.word[0]}’${josa(p.word[0]!, '이에요', '예요').slice(1)}.`,
  solution: p => `답은 ${josa(p.word, '이에요', '예요')}.`, View,
}
