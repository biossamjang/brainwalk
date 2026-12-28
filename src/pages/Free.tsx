import { useApp } from '../services/store'
import { PATHS } from '../services/assets'
import { Picture } from '../components/ui'
import { gameOf } from '../games/catalog'
import { PLAYABLE, maxLevelOf } from '../games/registry'
export function Free() {
  const { play, busy, freeLevels: levels } = useApp()
  return <main><h1>자유 게임</h1><p>원하는 만큼 해 보세요. 거리와 난이도에는 영향을 주지 않아요.</p>
    <ul className="free">{PLAYABLE.map(g => { const lv = levels[g] ?? 1, max = maxLevelOf(g), to = (n: number) => useApp.setState({ freeLevels: { ...levels, [g]: n } }); return <li key={g}>
      <button className="game" disabled={busy} onClick={() => void play('free', g, lv)}><Picture path={PATHS.game(g)} /><b>{gameOf(g).name}</b></button>
      <div className="stepper"><button aria-label={`${gameOf(g).name} 쉽게`} disabled={lv <= 1} onClick={() => to(lv - 1)}>−</button><span>{lv}단계</span><button aria-label={`${gameOf(g).name} 어렵게`} disabled={lv >= max} onClick={() => to(lv + 1)}>+</button></div>
    </li> })}</ul></main>
}
