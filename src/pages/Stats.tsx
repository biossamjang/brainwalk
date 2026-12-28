import { useState } from 'react'
import { useApp } from '../services/store'
import { weekStart } from '../engine/clock'
import { nameOf } from '../games/registry'
import type { GameId } from '../types'
type Range = 'day' | 'week' | 'month'
export function Stats() {
  const { rewards = [], results = [], day = '' } = useApp(), [range, setRange] = useState<Range>('week')
  const from = range === 'day' ? day : range === 'week' ? weekStart(day) : day.slice(0, 8) + '01'
  const inside = (d: string) => d >= from && d <= day
  const games = rewards.filter(r => r.type === 'game' && inside(r.period))
  // 주간 보너스는 기간이 그 주의 월요일이라, 받은 날을 기준으로 센다
  const got = rewards.filter(r => inside(r.type === 'weekDays' ? new Date(r.at + 9 * 36e5).toISOString().slice(0, 10) : r.period))
  const rows = new Map<string, { g: GameId; m: string; lv: number; ok: number; n: number }>()
  for (const r of results.filter(r => inside(r.day))) { const k = r.gameId + r.gameMode + r.level, x = rows.get(k) ?? { g: r.gameId, m: r.gameMode, lv: r.level, ok: 0, n: 0 }; x.n++; if (r.firstTryCorrect) x.ok++; rows.set(k, x) }
  return <main><h1>내 기록</h1>
    <div className="tabs" role="group" aria-label="기간">{([['day', '오늘'], ['week', '이번 주'], ['month', '이번 달']] as [Range, string][]).map(([k, t]) => <button key={k} aria-pressed={range === k} onClick={() => setRange(k)}>{t}</button>)}</div>
    <dl className="numbers"><div><dt>산책한 날</dt><dd>{new Set(games.map(r => r.period)).size}일</dd></div><div><dt>마친 게임</dt><dd>{games.length}번</dd></div><div><dt>걸은 거리</dt><dd>{got.reduce((a, r) => a + r.km, 0)}km</dd></div></dl>
    <h2>한 번에 맞힌 문제</h2>{rows.size ? <ul className="plain">{[...rows.values()].sort((a, b) => a.g.localeCompare(b.g) || a.m.localeCompare(b.m) || a.lv - b.lv).map(x => <li key={x.g + x.m + x.lv}><b>{nameOf(x.g, x.m)} {x.lv}단계</b><span>{x.n}문제 중 {x.ok}문제</span></li>)}</ul> : <p>아직 푼 문제가 없어요.</p>}
    <p className="note">개인 활동 기록이에요. 건강 상태나 치매 위험도를 알려 주지 않아요.</p></main>
}
