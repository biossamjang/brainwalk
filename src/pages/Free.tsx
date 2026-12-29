import { useApp } from '../services/store'
import { PATHS } from '../services/assets'
import { Picture } from '../components/ui'
import { gameOf } from '../games/catalog'
import { PLAYABLE, defOf, wonOf, maxLevelOf, modesOf, nameOf } from '../games/registry'
import type { GameId } from '../types'
export function Free() {
  const { play, go, busy, freeLevels: levels, settings, change } = useApp(), favorites = settings?.favorites ?? []
  const like = (g: GameId) => change({ favorites: favorites.includes(g) ? favorites.filter(x => x !== g) : [...favorites, g] })
  return <main><h1>자유 게임</h1><p>원하는 만큼 해 보세요. 거리와 난이도에는 영향을 주지 않아요.</p>
    <ul className="free">{PLAYABLE.map(g => <li key={g}>
      {modesOf(g).map(m => { const k = g + m, name = nameOf(g, m), max = maxLevelOf(g), lv = Math.min(levels[k] ?? 1, max), to = (n: number) => useApp.setState({ freeLevels: { ...levels, [k]: n } }); return <div key={m} className="entry">
        <button className="game" disabled={busy} onClick={() => (defOf(g).board ? go('stages', g) : void play('free', g, lv, m))}><Picture path={PATHS.game(g)} /><b>{name}</b></button>
        {defOf(g).board ? <p className="note">{settings ? wonOf(settings, g).length : 0}/{maxLevelOf(g)}판 완성 · 난이도와 판을 고를 수 있어요</p> : <div className="stepper"><button aria-label={`${name} 쉽게`} disabled={lv <= 1} onClick={() => to(lv - 1)}>−</button><span>{lv}단계</span><button aria-label={`${name} 어렵게`} disabled={lv >= max} onClick={() => to(lv + 1)}>+</button></div>}
      </div> })}
      {gameOf(g).daily ? <button className="like" aria-pressed={favorites.includes(g)} aria-label={`${gameOf(g).name} 좋아하는 게임`} onClick={() => like(g)}>{favorites.includes(g) ? '♥ 좋아하는 게임' : '♡ 좋아하는 게임으로'}</button> : <p className="note">자유 게임에서만 하는 게임이에요.</p>}
    </li>)}</ul><p className="note">좋아하는 게임은 오늘의 산책에 더 자주 나와요.</p></main>
}
