import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { useApp, type Page } from './services/store'
import { PATHS, assetUrl } from './services/assets'
import { setMusic, startMusic } from './services/music'
import { openSpeech } from './services/speech'
import { Home } from './pages/Home'
import { Free } from './pages/Free'
import { Stages } from './pages/Stages'
import { setEffects } from './services/sfx'
import { openTouch, setBuzz } from './services/touch'
import { TravelMap } from './pages/TravelMap'
import { Stats } from './pages/Stats'
import { Me } from './pages/Me'
import { Play } from './pages/Play'
import { Result } from './pages/Result'
import './styles/tokens.css'
import './styles/app.css'

const MENU: [Page, string, Parameters<typeof PATHS.menu>[0]][] = [['home', '홈', 'home'], ['free', '자유 게임', 'games'], ['map', '여행 지도', 'map'], ['stats', '내 기록', 'stats'], ['me', '내 정보', 'settings']]
const VIEW = { home: Home, free: Free, map: TravelMap, stats: Stats, me: Me, play: Play, result: Result, stages: Stages }

function App() {
  const { page, fatal, retry, settings, load, go, session } = useApp(), View = VIEW[page]
  useEffect(() => {
    void load()
    // 자정을 넘겨 돌아왔을 때 날짜를 다시 확인한다
    const f = () => { const p = useApp.getState().page; if (!document.hidden && p !== 'play' && p !== 'result') void load() }
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [load])
  useEffect(() => { document.documentElement.classList.toggle('big', settings?.bigText ?? false) }, [settings?.bigText])
  // 외우는 게임은 조용한 곡, 청기백기는 밝은 곡
  const tune = !settings?.music ? undefined : page !== 'play' ? 'walk' : session?.gameId === 'G05' ? 'play' : 'think'
  useEffect(() => setMusic(tune), [tune])
  useEffect(() => setEffects(settings?.effects ?? true), [settings?.effects])
  useEffect(() => setBuzz(settings?.buzz ?? true), [settings?.buzz])
  if (fatal) return <main><h1>하루 두뇌산책</h1><p className="error" role="alert">{fatal}</p><button className="primary" onClick={() => void load()}>다시 시도</button></main>
  return <>
    {retry && <div className="failed" role="alert"><p>저장하지 못했어요. 저장 공간을 확인해 주세요.</p><button onClick={retry}>다시 시도</button></div>}
    <View />
    {!['play', 'result', 'stages'].includes(page) && <nav aria-label="메뉴">{MENU.map(([p, t, i]) => <button key={p} aria-current={page === p ? 'page' : undefined} onClick={() => go(p)}><i style={{ maskImage: `url(${assetUrl(PATHS.menu(i))})`, WebkitMaskImage: `url(${assetUrl(PATHS.menu(i))})` }} />{t}</button>)}</nav>}
  </>
}
startMusic(); openSpeech(); openTouch()
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)

// 새 버전은 홈에서 이용자가 고를 때만 적용한다
const update = registerSW({ onNeedRefresh: () => useApp.setState({ updateApp: () => void update(true) }) })
