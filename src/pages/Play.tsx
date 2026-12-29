import { useEffect, useState } from 'react'
import { useApp } from '../services/store'
import { hush, speak } from '../services/speech'
import { PATHS } from '../services/assets'
import { Picture } from '../components/ui'
import { gameOf } from '../games/catalog'
import { defOf, howOf, nameOf } from '../games/registry'

export function Play() {
  const a = useApp(), [paused, setPaused] = useState(false)
  const s = a.session, sound = a.settings?.sound ?? false
  // 전화가 오거나 다른 앱으로 가면 멈추고, 돌아오면 이용자가 직접 이어서 한다
  useEffect(() => {
    const f = () => { if (document.hidden && !useApp.getState().intro) setPaused(true) }
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [])
  useEffect(() => { if (paused) hush() }, [paused])
  const how = s ? howOf(s.gameId, s.gameMode) : ''
  useEffect(() => { if (a.intro) speak(how, sound) }, [a.intro, how, sound])
  if (!s) return null
  const def = defOf(s.gameId), { run } = s, name = nameOf(s.gameId, s.gameMode)
  const tail = s.mode === 'practice' ? ' 연습' : ''
  const last = s.question + 1 >= s.total
  // 판이 있는 게임은 화면을 꽉 채우고, 끝난 뒤의 안내도 직접 보여 준다
  if (def.board && !paused) return <div className={`stagegame ${s.gameId}`}>{def.board.bg && <div className={`gamebg bg-${def.board.bg}`} aria-hidden="true"><Picture path={PATHS.board(def.board.bg)} /></div>}<def.View key={s.id + s.run.level + s.updatedAt} problem={run.problem} state={run.view} phase={run.phase} retrying={false} paused={false} noTimeLimit set={a.setView} submit={a.submit} useHelp={a.help} remake={a.remake} say={() => {}} call={() => {}} pause={() => setPaused(true)} /></div>
  return <>
    <header className="playbar"><div><h1>{name}{tail}</h1>{!a.intro && !paused && s.total > 1 && <div className="progress"><span>{s.question + 1}/{s.total}</span>{Array.from({ length: s.total }, (_, i) => <i key={i} className={i < s.question ? 'done' : i === s.question ? 'now' : ''} />)}</div>}</div>{!a.intro && !paused && <button onClick={() => setPaused(true)}>일시정지</button>}<button onClick={() => void a.leave()}>나가기</button></header>
    <main className={a.intro || paused ? '' : 'playing'}>
      {a.intro ? <>
        <div className="guide"><Picture path={PATHS.sandeul('default')} /><p>{how}</p></div>
        <p>{s.mode === 'practice' ? '연습 한 문제예요. 틀려도 괜찮아요.' : `${s.total}문제 · ${run.level}단계`}</p>
        <button className="primary" onClick={a.begin}>시작하기</button>
      </> : paused ? <div className="paused"><h2>잠시 멈췄어요</h2><p>{s.mode === 'day' || def.board ? '여기까지 한 내용은 이 기기에 저장돼 있어요.' : '준비되면 이어서 하세요.'}</p><button className="primary" onClick={() => setPaused(false)}>이어서 하기</button><button className="secondary" onClick={() => a.change({ music: !a.settings!.music })}>{a.settings!.music ? '배경음악 끄기' : '배경음악 켜기'}</button></div> : <>
        {run.phase === 'solved' && <div className="guide good" role="status"><Picture path={PATHS.sandeul('happy')} /><p><b>잘하셨어요!</b>{!gameOf(s.gameId).daily ? '' : run.tries === 1 ? ' 한 번에 해냈어요.' : ' 다시 해서 해냈어요.'}</p></div>}
        {run.phase === 'hint' && <div className="guide" role="status"><Picture path={PATHS.sandeul('cheer')} /><p>{def.hint(run.problem)}</p></div>}
        {run.phase === 'solution' && <div className="guide" role="status"><Picture path={PATHS.sandeul('default')} /><p>{def.solution(run.problem)}</p></div>}
        <def.View key={`${s.id}-${s.question}`} problem={run.problem} state={run.view} phase={run.phase} retrying={run.tries > 0} paused={paused} noTimeLimit={a.settings!.noTimeLimit}
          set={a.setView} submit={(ok, view, fin) => a.submit(ok, view, fin)} useHelp={a.help} remake={a.remake} say={t => speak(t, sound)} call={t => speak(t, a.settings!.call || sound, true)} />
        {run.phase === 'hint' && <div className="acts"><button className="secondary" onClick={a.giveUp}>풀이 보기</button><button className="primary" onClick={a.again}>다시 해 보기</button></div>}
        {(run.phase === 'solved' || run.phase === 'solution') && (run.offer === 'offerUp'
          ? <><p>다섯 문제를 모두 한 번에 맞혔어요. 조금 더 어렵게 해 볼까요?</p><div className="two"><button className="primary" onClick={() => a.next(true)}>어렵게</button><button className="secondary" onClick={() => a.next(false)}>지금이 좋아요</button></div></>
          : <>{run.offer === 'down' && <p>다음 문제는 조금 더 쉽게 낼게요.</p>}{run.offer === 'offerRest' && <p>천천히 해도 괜찮아요. 잠시 쉬었다가 다시 이어서 해도 돼요.</p>}
            <button className="primary" disabled={a.busy} onClick={() => a.next()}>{s.mode === 'practice' ? '첫 게임 하러 가기' : last ? '마치기' : '다음 문제'}</button></>)}
      </>}
    </main>
  </>
}
