import { useApp } from '../services/store'
import { PATHS } from '../services/assets'
import { Picture } from '../components/ui'
import { KINDS, gameOf } from '../games/catalog'
import { PLAYABLE, defOf, wonOf, maxLevelOf, modesOf, nameOf } from '../games/registry'
import type { GameId } from '../types'
export function Free() {
  const { play, go, busy, freeLevels: levels, settings, change, kind } = useApp(), favorites = settings?.favorites ?? []
  const like = (g: GameId) => change({ favorites: favorites.includes(g) ? favorites.filter(x => x !== g) : [...favorites, g] })
  return <main><h1>자유 게임</h1>
    <div className="pickone kinds" role="group" aria-label="게임 종류">{KINDS.map(([t], i) => <button key={t} aria-pressed={i === kind} onClick={() => useApp.setState({ kind: i })}>{t}</button>)}</div>
    <ul className="free">{KINDS[kind]![1].filter(g => PLAYABLE.includes(g)).map(g => <li key={g}>
      {modesOf(g).map(m => { const k = g + m, name = nameOf(g, m), max = maxLevelOf(g), lv = Math.min(levels[k] ?? 1, max), to = (n: number) => useApp.setState({ freeLevels: { ...levels, [k]: n } }); return <div key={m} className="entry">
        <button className="game" disabled={busy} onClick={() => (defOf(g).board ? go('stages', g) : void play('free', g, lv, m))}><Picture path={PATHS.game(g)} /><b>{name}</b></button>
        {defOf(g).board ? <p className="note">{settings ? wonOf(settings, g).length : 0}/{maxLevelOf(g)}판 완성 · 난이도와 판을 고를 수 있어요</p> : <div className="stepper"><button aria-label={`${name} 쉽게`} disabled={lv <= 1} onClick={() => to(lv - 1)}>−</button><span>{lv}단계</span><button aria-label={`${name} 어렵게`} disabled={lv >= max} onClick={() => to(lv + 1)}>+</button></div>}
      </div> })}
      {gameOf(g).daily && <button className="like" aria-pressed={favorites.includes(g)} aria-label={`${gameOf(g).name} 좋아하는 게임`} onClick={() => like(g)}>{favorites.includes(g) ? '♥ 좋아하는 게임' : '♡ 좋아하는 게임으로'}</button>}
    </li>)}</ul><p className="note">원하는 만큼 해 보세요. 거리와 난이도에는 영향을 주지 않아요.{kind > 0 && ' 좋아하는 게임은 오늘의 산책에 더 자주 나와요.'}</p></main>
}
