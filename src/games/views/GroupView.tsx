import { useRef, useState, type PointerEvent } from 'react'
import { makeGroup, type GroupProblem } from '../group'
import type { GameDef, ViewProps } from '../registry'

/** at은 낱말을 넣은 묶음의 번호. sure는 맞다고 확인된 낱말이라 더 움직이지 않는다. */
interface S { at: Record<string, number>; sure: string[]; picked: string; misses: number; helped: boolean; note: string }
const begin = (): S => ({ at: {}, sure: [], picked: '', misses: 0, helped: false, note: '' })
const TRAY = -1
function View({ problem: p, state, phase, paused, set, submit, useHelp }: ViewProps<GroupProblem, S>) {
  const s = state.at ? state : begin() // 0.7에서 하다 만 판은 상태의 모양이 달라 처음부터 한다
  const extras = p.extras ?? [], right = (w: string) => p.groups.findIndex(g => g.words.includes(w))
  const [drag, setDrag] = useState<{ word: string; x: number; y: number; over?: number }>()
  const from = useRef<{ word: string; x: number; y: number; moved: boolean } | undefined>(undefined)
  /** 손가락을 뗄 때 이미 처리한 시각. 뒤따라오는 click을 한 번 더 처리하지 않는다. */
  const handled = useRef(0)
  if (phase !== 'play') return <ul className="bundles">{p.groups.map(g => <li key={g.name}><b>{g.name}</b><span>{g.words.join(', ')}</span></li>)}{extras.length > 0 && <li className="none"><b>맞는 곳이 없는 낱말</b><span>{extras.join(', ')}</span></li>}</ul>

  const tray = p.words.filter(w => s.at[w] === undefined)
  const put = (w: string, to: number) => { const { [w]: _, ...at } = s.at; set({ ...s, picked: '', note: '', at: to === TRAY ? at : { ...at, [w]: to } }) }
  const placeAt = (x: number, y: number) => { const v = document.elementsFromPoint(x, y).map(e => e.closest<HTMLElement>('[data-place]')).find(Boolean)?.dataset.place; return v === undefined ? undefined : Number(v) }
  const down = (w: string) => (e: PointerEvent) => { if (paused || !e.isPrimary || e.button > 0) return; from.current = { word: w, x: e.pageX, y: e.pageY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId) }
  const move = (e: PointerEvent) => {
    const f = from.current; if (!f) return
    const x = e.pageX - f.x, y = e.pageY - f.y
    // 조금 흔들린 것은 누르기로 본다
    if (!f.moved && Math.hypot(x, y) < 10) return
    f.moved = true
    if (e.clientY < 60) scrollBy(0, -14); else if (e.clientY > innerHeight - 60) scrollBy(0, 14)
    setDrag({ word: f.word, x, y, over: placeAt(e.clientX, e.clientY) })
  }
  const choose = (w: string, where: number) => {
    // 다른 곳의 낱말을 고른 채 묶음 안의 낱말을 누르면 그 묶음에 넣으려는 것으로 본다
    if (s.picked && s.picked !== w && where !== TRAY && (s.at[s.picked] ?? TRAY) !== where) put(s.picked, where)
    else set({ ...s, note: '', picked: s.picked === w ? '' : w })
  }
  const up = (where: number) => (e: PointerEvent) => {
    const f = from.current; from.current = undefined
    if (!f) return
    handled.current = Date.now()
    // 빠르게 이어 누르면 click이 오지 않는 브라우저가 있어 여기서 바로 고른다
    if (!f.moved) return choose(f.word, where)
    const to = placeAt(e.clientX, e.clientY); setDrag(undefined)
    if (to !== undefined && to !== (s.at[f.word] ?? TRAY)) put(f.word, to)
  }
  const cancel = () => { from.current = undefined; setDrag(undefined) }
  /** 묶음이나 아래 칸을 눌렀을 때. 고른 낱말이 있으면 그리로 옮긴다. */
  const tapPlace = (to: number) => { if (s.picked && (s.at[s.picked] ?? TRAY) !== to) put(s.picked, to) }
  const word = (w: string, where: number) => {
    const sure = s.sure.includes(w), d = drag?.word === w ? drag : undefined
    return <button key={w} className={`word ${sure ? 'sure' : ''} ${d ? 'drag' : ''}`} disabled={sure} aria-pressed={s.picked === w} style={d && { transform: `translate(${d.x}px, ${d.y}px)` }}
      onPointerDown={down(w)} onPointerMove={move} onPointerUp={up(where)} onPointerCancel={cancel}
      onClick={e => { e.stopPropagation(); if (Date.now() - handled.current > 600) choose(w, where) /* 자판과 화면 읽기 도구 */ }}>{w}{sure && ' ✓'}</button>
  }
  const ready = extras.length ? p.groups.every((_, i) => Object.values(s.at).includes(i)) : tray.length === 0
  const check = () => {
    const placed = Object.keys(s.at), sure = placed.filter(w => s.at[w] === right(w)), wrong = placed.length - sure.length, missed = p.words.filter(w => s.at[w] === undefined && !extras.includes(w)).length
    if (!wrong && !missed) return submit(true, { ...s, picked: '', sure })
    const misses = s.misses + wrong + missed, note = wrong ? `${wrong}개는 자리가 달라요. 다시 놓아 보세요.` : `모두 맞아요! 아래에 넣을 낱말이 ${missed}개 더 있어요.`
    const next: S = { ...s, picked: '', sure, misses, note, at: Object.fromEntries(sure.map(w => [w, s.at[w]!])), helped: s.helped || misses > p.spare }
    // 맞은 것은 그대로 두고 이어서 한다. 봐주는 횟수를 넘으면 한 번에 맞힌 것으로 세지 않는다.
    if (next.helped) useHelp(next); else set(next)
  }
  const tell = () => { const w = p.words.find(x => !s.sure.includes(x) && !extras.includes(x))!; useHelp({ ...s, picked: '', helped: true, sure: [...s.sure, w], at: { ...s.at, [w]: right(w) }, note: `‘${w}’의 자리를 알려 드렸어요.` }) }
  const place = (i: number, more = '') => ({ 'data-place': i, className: `${more} ${s.picked && (s.at[s.picked] ?? TRAY) !== i ? 'can' : ''} ${drag && drag.over === i ? 'over' : ''}`, onClick: () => tapPlace(i) })
  return <>
    <p className="ask small">{s.picked ? `‘${s.picked}’, 어디에 넣을까요?` : '낱말을 맞는 묶음으로 끌어다 놓으세요.'}</p>
    <div className="boxes">{p.groups.map((g, i) => <div key={g.name} {...place(i, 'box')}>
      <button className="name" disabled={!s.picked} aria-label={s.picked ? `${s.picked}, ${g.name}에 넣기` : g.name}>{g.name}</button>
      <div className="in">{Object.keys(s.at).filter(w => s.at[w] === i).map(w => word(w, i))}</div></div>)}</div>
    <div {...place(TRAY, p.words.length > 10 ? 'tray many' : 'tray')}>{tray.map(w => word(w, TRAY))}</div>
    <p className="tell" role="status">{s.note || (extras.length ? '맞는 곳이 없는 낱말은 남겨 두세요.' : '')}</p>
    <div className={`acts ${s.helped ? 'three' : ''}`}>{s.helped && <button className="secondary" onClick={() => submit(false, s)}>풀이 보기</button>}<button className="secondary" disabled={s.sure.length >= p.words.length - extras.length} onClick={tell}>하나 알려 주기</button><button className="primary" disabled={!ready} onClick={check}>다 했어요</button></div>
  </>
}
export const groupGame: GameDef<GroupProblem, S> = {
  how: '낱말을 끌어서 맞는 묶음에 넣으세요. 낱말을 누르고 묶음을 눌러도 돼요. 묶음마다 낱말 수가 달라요.',
  make: makeGroup, key: p => p.groups.map(g => g.name).sort().join(), start: begin, retry: begin,
  hint: () => '비슷한 것끼리 다시 넣어 봐요.', solution: () => '이렇게 묶을 수 있어요.', View,
}
