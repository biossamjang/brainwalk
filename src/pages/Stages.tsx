import { useState } from 'react'
import { useApp } from '../services/store'
import { LAYOUTS, type Layout } from '../games/data/mahjong'
import { howOf } from '../games/registry'

/** 판 모양의 작은 그림. 층이 높을수록 밝다. */
function Thumb({ spots }: Layout) {
  const mx = Math.max(...spots.map(s => s.x)) + 2, my = Math.max(...spots.map(s => s.y)) + 2, x0 = 8 - mx / 2, y0 = 7 - my / 2
  return <svg viewBox="-.6 -.8 17.600 20" aria-hidden="true">{spots.map((s, i) => <rect key={i} x={x0 + s.x - s.z * .25} y={(y0 + s.y) * 1.25 - s.z * .25 + .6} width="1.8" height="2.280" rx=".35" fill={['#cdbb92', '#e2d3ae', '#f3e8ca', '#fffaf0'][s.z]} stroke="#4c5f4a" strokeWidth=".18" />)}</svg>
}
const TIERS: [string, number, number][] = [['쉬움', 1, 8], ['보통', 9, 16], ['어려움', 17, 24]]
/** 마작의 판 고르기. 잠긴 판은 없다. */
export function Stages() {
  const { settings, change, play, go, busy, kept } = useApp(), [open, setHelp] = useState<boolean>()
  if (!settings) return null
  // 처음 하는 이용자에게는 방법을 펼쳐 보인다
  const won = settings.mahjong, help = open ?? (!won.length && !kept), theme = settings.tiles, next = LAYOUTS.findIndex((_, i) => !won.includes(i + 1)) + 1 || 1
  const start = (n: number) => void play('free', 'G11', n, theme)
  return <><header className="playbar"><h1>마작 짝 맞추기</h1><button onClick={() => setHelp(!help)} aria-expanded={help}>방법</button><button onClick={() => go('free')}>나가기</button></header>
    <main className="stages">
      {help && <p className="card">{howOf('G11', 'base')} 막히면 ‘섞기’를 누르세요.</p>}
      {kept ? <><button className="primary" onClick={() => useApp.setState({ session: kept, page: 'play', intro: false })}>이어 하기: {kept.run.level}판 {LAYOUTS[kept.run.level - 1]!.name}</button></>
        : <button className="primary" disabled={busy} onClick={() => start(next)}>{!won.length ? '시작하기' : won.length < LAYOUTS.length ? '다음 판' : '다시 하기'}: {next}판 {LAYOUTS[next - 1]!.name}</button>}
      <div className="pickone" role="group" aria-label="패 그림">{([['classic', '마작 패'], ['goods', '그림 패']] as const).map(([k, t]) => <button key={k} aria-pressed={theme === k} onClick={() => change({ tiles: k })}>{t}</button>)}</div>
      {TIERS.map(([t, a, b]) => <section key={t}><h2>{t} <small>{won.filter(n => n >= a && n <= b).length}/{b - a + 1}</small></h2>
        <ul>{LAYOUTS.slice(a - 1, b).map((l, i) => { const n = a + i, done = won.includes(n); return <li key={n}><button className={`${done ? 'done' : ''} ${n === next && !done ? 'next' : ''}`} disabled={busy} onClick={() => start(n)} aria-label={`${n}판 ${l.name}, 패 ${l.spots.length}장${done ? ', 완성' : ''}`}><Thumb {...l} /><b>{n}. {l.name}</b><small>{done ? '✓ 완성' : `${l.spots.length}장`}</small></button></li> })}</ul></section>)}
    </main></>
}
