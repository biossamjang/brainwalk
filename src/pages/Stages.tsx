import { useState } from 'react'
import { useApp } from '../services/store'
import { gameOf } from '../games/catalog'
import { defOf, howOf, wonOf } from '../games/registry'

/** 판 고르기. 잠긴 판은 없다. 난이도를 고르면 그 난이도의 판만 보인다. */
export function Stages() {
  const { settings, change, play, go, busy, kept: all = [], boardGame: id, freeLevels } = useApp(), [open, setHelp] = useState<boolean>(), board = defOf(id).board
  if (!settings || !board) return null
  const { names, note, Thumb, tiers } = board, kept = all.find(s => s.gameId === id), won = wonOf(settings, id)
  // 처음 하는 이용자에게는 방법을 펼쳐 보인다
  const help = open ?? (!won.length && !kept), theme = settings.tiles, first = (from: number, to: number) => names.findIndex((_, i) => i + 1 >= from && i < to && !won.includes(i + 1)) + 1
  // 마지막에 고른 난이도, 하다 만 판, 아직 풀지 않은 첫 판의 순서로 보여 줄 난이도를 정한다
  const at = freeLevels[id] ?? kept?.run.level ?? (first(1, names.length) || 1), [tier, from, to] = tiers.find(([, a, b]) => at >= a && at <= b) ?? tiers[0]!
  const left = first(from, to), next = left || from, here = kept && kept.run.level >= from && kept.run.level <= to ? kept : undefined
  const start = (n: number) => void play('free', id, n, id === 'G11' ? theme : 'base')
  return <><header className="playbar"><h1>{gameOf(id).name}</h1><button onClick={() => setHelp(!help)} aria-expanded={help}>방법</button><button onClick={() => go('free')}>나가기</button></header>
    <main className="stages">
      <div className="pickone tiers" role="group" aria-label="난이도">{tiers.map(([t, a, b]) => <button key={t} aria-pressed={t === tier} onClick={() => useApp.setState({ freeLevels: { ...freeLevels, [id]: a } })}>{t}<small>{a}~{b}판</small></button>)}</div>
      {here ? <button className="primary" onClick={() => useApp.setState({ session: here, page: 'play', intro: false, freeLevels: { ...freeLevels, [id]: here.run.level } })}>이어 하기: {here.run.level}판 {names[here.run.level - 1]}</button>
        : <button className="primary" disabled={busy} onClick={() => start(next)}>{left ? '시작하기' : '다시 하기'}: {next}판 {names[next - 1]}</button>}
      {help && <p className="card">{howOf(id, 'base')}</p>}
      {id === 'G11' && <div className="pickone" role="group" aria-label="패 그림">{([['classic', '마작 패'], ['goods', '그림 패']] as const).map(([k, t]) => <button key={k} aria-pressed={theme === k} onClick={() => change({ tiles: k })}>{t}</button>)}</div>}
      <section><h2>판 고르기 <small>{tier} {won.filter(n => n >= from && n <= to).length}/{to - from + 1} 완성</small></h2>
        <ul>{names.slice(from - 1, to).map((name, i) => { const n = from + i, done = won.includes(n); return <li key={n}><button className={`${done ? 'done' : ''} ${n === next && !done ? 'next' : ''}`} disabled={busy} onClick={() => start(n)} aria-label={`${n}판 ${name}, ${note(n)}${done ? ', 완성' : ''}`}><Thumb n={n} /><b>{n}. {name}</b><small>{done ? '✓ 완성' : note(n)}</small></button></li> })}</ul></section>
    </main></>
}
