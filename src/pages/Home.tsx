import { useState } from 'react'
import { useApp } from '../services/store'
import { PATHS } from '../services/assets'
import { Picture } from '../components/ui'
import { position } from '../engine/travel'
import { DAILY_V10, gameOf } from '../games/catalog'
import type { GameId } from '../types'

const kakao = /KAKAOTALK/i.test(navigator.userAgent), ios = /iPhone|iPad/i.test(navigator.userAgent)
const installed = matchMedia('(display-mode: standalone)').matches
/** 일요일에는 하고 싶은 게임 두 가지를 직접 고를 수 있다. 고르지 않고 시작해도 된다. */
function Sunday({ two, setTwo }: { two?: GameId[]; setTwo(v?: GameId[]): void }) {
  const { picked, pick, busy } = useApp()
  if (!two) return <div className="card"><p>{picked ? <>직접 고른 게임: <b>{picked.map(g => gameOf(g).name).join(', ')}</b></> : <><b>일요일이에요!</b> 오늘은 하고 싶은 게임 두 가지를 직접 골라 보세요.</>}</p>
    <button className="secondary" onClick={() => setTwo(picked ?? [])}>{picked ? '다시 고르기' : '직접 고르기'}</button></div>
  const tap = (g: GameId) => setTwo(two.includes(g) ? two.filter(x => x !== g) : two.length < 2 ? [...two, g] : two)
  return <section className="card" aria-label="일요일 게임 고르기"><p role="status"><b>{two.length < 2 ? `게임 두 가지를 고르세요. ${two.length}/2` : '두 가지를 골랐어요. 나머지 셋은 산들이가 골라요.'}</b></p>
    <div className="picks">{DAILY_V10.map(g => <button key={g} aria-pressed={two.includes(g)} disabled={two.length === 2 && !two.includes(g)} onClick={() => tap(g)}><Picture path={PATHS.game(g)} /><span>{gameOf(g).name}</span></button>)}</div>
    <button className="primary" disabled={two.length < 2 || busy} onClick={() => { pick(two); setTwo(undefined); scrollTo(0, 0) }}>이렇게 할래요</button>
    <button className="secondary" onClick={() => setTwo(undefined)}>{picked ? '그대로 두기' : '알아서 골라 주세요'}</button></section>
}
export function Home() {
  const { settings, games = [], done = [], km = 0, resume, walk, busy, updateApp, change, canPick } = useApp(), [two, setTwo] = useState<GameId[]>()
  if (!settings) return <main><p>산책을 준비하고 있어요.</p></main>
  const first = !settings.practiced, at = position(km), next = resume?.gameId ?? games.find(g => !done.includes(g))
  return <>
    <header className="scene"><Picture path={PATHS.home} className="cover" />
      <h1>하루 두뇌산책</h1>
      <button className="tune" role="switch" aria-checked={settings.music} aria-label="배경음악" onClick={() => change({ music: !settings.music })}><span aria-hidden="true">♪</span> {settings.music ? '켜짐' : '꺼짐'}</button>
      <div className="leg" role="img" aria-label={at.finished ? '서울까지 완주' : `${at.from}에서 ${at.to}까지 ${at.left}km 남음`}>
        <div className="track"><i style={{ width: `${at.ratio * 100}%` }} /><span style={{ left: `${at.ratio * 100}%` }}><Picture path={PATHS.sandeul('default')} fallback={<b className="dot" />} /></span></div>
        <div className="ends"><b>{at.from}</b><b>{at.to}</b></div>
      </div>
    </header>
    <main>
      {updateApp && <div className="card"><p>새 버전이 준비됐어요. 기록은 그대로 남아요.</p><button className="secondary" onClick={updateApp}>새 버전으로 바꾸기</button></div>}
      {first ? <p>하루 10분, 생각하며 떠나는 여행이에요. 가입 없이 연습 한 문제부터 시작해요.</p>
        : <p className="status"><b>오늘 {done.length}/5 완료</b><span>{next ? <>다음은 <b>{gameOf(next).name}</b>{resume && ` ${resume.question + 1}번째 문제`}</> : '내일 새 산책이 열려요'}</span><span>{at.finished ? '1,200km를 모두 걸었어요!' : `${at.to}까지 ${at.left}km 남았어요`}</span></p>}
      {canPick && <Sunday two={two} setTwo={setTwo} />}
      {/* 고르는 동안에는 시작 버튼과 목록을 숨겨, 고른 것을 놓치고 시작하지 않게 한다 */}
      {!(canPick && two) && <><button className="primary" disabled={!next || busy} onClick={() => void walk()}>{!next ? '오늘 산책을 모두 마쳤어요' : first || (!done.length && !resume) ? '오늘의 산책 시작' : '산책 이어하기'}</button>
      {first && <div className="card"><p>기록은 <b>이 기기의 현재 브라우저</b>에 저장됩니다. 기기를 바꾸기 전에 기록을 백업하세요.</p>
        {kakao && <p><b>카카오톡 안에서 열렸어요.</b> 오른쪽 아래 메뉴에서 ‘다른 브라우저로 열기’를 누른 뒤 시작하세요.</p>}
        {!installed && <details open={ios}><summary>홈 화면에 추가하는 방법</summary><p>{ios ? 'Safari 아래쪽의 공유 버튼을 누르고 ‘홈 화면에 추가’를 고르세요. 그다음 홈 화면의 두뇌산책을 열어 시작하세요.' : '브라우저 메뉴에서 ‘홈 화면에 추가’ 또는 ‘앱 설치’를 고르세요.'}</p><p>추가하지 않고 바로 시작해도 돼요.</p></details>}</div>}
      <ol className="plan">{games.map(g => <li key={g} className={done.includes(g) ? 'done' : ''}><Picture path={PATHS.game(g)} /><b>{gameOf(g).name}</b><span>{done.includes(g) ? '✓ 완료' : g === resume?.gameId ? '하는 중' : gameOf(g).minutes}</span></li>)}</ol></>}
    </main>
  </>
}
