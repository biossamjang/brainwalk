import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { BoardHeader, Tool, WonSheet, useBox } from '../../components/Board'
import { sfx } from '../../services/sfx'
import { buzz } from '../../services/touch'
import { HOME, SOLO, SOLO_STAGES, WASTE, canFinish, canMove, dealOut, finished, grab, homeCount, isRed, makeCards, moveCards, pack, rankOf, solveCards, stepOn, steps, suitOf, turnOver, unpack, type CardsProblem, type Step, type Table } from '../solitaire'
import type { GameDef, ViewProps } from '../registry'

const RANK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUIT = ['스페이드', '하트', '다이아몬드', '클로버']
const PIP = [
  'M12 2C15 6.500 21 9.500 21 14a4.300 4.300 0 0 1-7.600 2.800L15 21.500H9l1.600-4.700A4.300 4.300 0 0 1 3 14C3 9.500 9 6.500 12 2z',
  'M12 21C5 15 2.500 12 2.500 8.200 2.500 5 5 3 7.500 3 9.600 3 11.200 4.200 12 5.800 12.800 4.200 14.400 3 16.500 3 19 3 21.500 5 21.500 8.200 21.500 12 19 15 12 21z',
  'M12 2 20 12 12 22 4 12z',
  'M12 2.500a4.500 4.500 0 0 1 3.900 6.700 4.600 4.600 0 1 1-2.500 8L15 21.500H9l1.600-4.300a4.600 4.600 0 1 1-2.500-8A4.500 4.500 0 0 1 12 2.500z',
]
/** J는 방패, Q는 작은 관, K는 왕관 */
const COURT = ['M5 4h14v8c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9z', 'M2.500 9c3 .5 4.500 2.500 5 4.500.6-4 2.300-7 4.500-9 2.200 2 3.900 5 4.500 9 .5-2 2-4 5-4.500L19.500 20h-15z', 'M2.500 7l5 4.500L12 4l4.500 7.500 5-4.500-2 13h-15z']
const nameOf = (c: number) => `${SUIT[suitOf(c)]} ${RANK[rankOf(c)]}`
const Pip = ({ s, className }: { s: number; className?: string }) => <svg className={className} viewBox="0 0 24 24" aria-hidden="true"><path d={PIP[s]} /></svg>

interface S { t: Table; past: string[]; helps: number; count: number }
const begin = (p: CardsProblem): S => ({ t: dealOut(p.deck), past: [], helps: 0, count: 0 })

interface CardProps { c: number; x: number; y: number; /** 기울기(도) */ r?: number; z: number; w: number; h: number; up: boolean; state: string; label: string; deal?: string }
const Card = memo(function Card({ c, x, y, r: tilt = 0, z, w, h, up, state, label, deal }: CardProps) {
  const s = suitOf(c), r = rankOf(c)
  return <button className={`pcard ${state} ${up ? (isRed(c) ? 'red' : 'ink') : 'down'}`} data-c={c} tabIndex={up ? 0 : -1} aria-hidden={up ? undefined : true} aria-label={label} style={{ width: w, height: h, zIndex: z, transform: `translate(${x}px, ${y}px) rotate(${tilt}deg)`, '--w': `${w}px`, ...(deal && { '--deal': deal }) } as CSSProperties}>
    <span className="cardback" />{up && <span className="face"><b>{RANK[r]}</b><Pip s={s} className="corner" />{r > 9 ? <svg className="court" viewBox="0 0 24 24" aria-hidden="true"><path d={COURT[r - 10]} /><path transform="translate(7.400 9.500) scale(.38)" d={PIP[s]} /></svg> : <Pip s={s} className="big" />}</span>}
  </button>
})
/** 힌트가 가리키는 남은 카드의 자리 */
const STOCK = 99
interface Press { c: number; from: number; n: number; x: number; y: number; id: number; moved: boolean }

function View({ problem: p, state: s, phase, set, submit, pause }: ViewProps<CardsProblem, S>) {
  const { t } = s, stage = SOLO[p.stage - 1]!, play = phase === 'play', won = phase === 'solved'
  const [box, [W, H]] = useBox(), press = useRef<Press | undefined>(undefined), handled = useRef(0), [drag, setDrag] = useState<number[]>([])
  const [shake, setShake] = useState<number[]>([]), [hint, setHint] = useState<{ cards: number[]; to?: number; text: string }>(), [auto, setAuto] = useState(false), [sheet, setSheet] = useState(false), fresh = useRef(!s.past.length && !s.helps), plan = useRef<Step[]>([])
  const stuck = useMemo(() => play && !steps(t, p.draw).length, [play, t, p.draw]), ready = play && canFinish(t, p.draw)

  // 자리 재기: 일곱 줄이 폭을 채우고, 카드가 많이 쌓인 줄은 간격을 좁혀 화면 안에 둔다
  const g = W > 480 ? 9 : 4, w = Math.min(76, (W - 12 - 6 * g) / 7), h = Math.min(w * 1.42, H * .24), left = (W - 7 * w - 6 * g) / 2, colX = (i: number) => left + i * (w + g), top = 6, y0 = top + h + 12
  const at = useMemo(() => {
    const m = new Map<number, { x: number; y: number; r?: number; z: number; up: boolean; from: number; n: number }>(), low = Math.max(5, h * .15)
    t.cols.forEach((col, i) => { const shut = t.shut[i]!, open = col.length - shut, gap = Math.min(h * .48, (H - y0 - h - shut * low - 8) / Math.max(1, open - 1)); col.forEach((c, k) => m.set(c, { x: colX(i), y: y0 + Math.min(k, shut) * low + Math.max(0, k - shut) * gap, z: 20 + k, up: k >= shut, from: i, n: col.length - k })) })
    const fan = Math.min(p.draw, t.pos)
    t.deck.forEach((c, k) => { const up = k < t.pos, i = k - (t.pos - fan), side = k % 2 ? 1 : -1, big = p.draw === 1
      // 넘긴 카드는 손으로 놓은 것처럼 조금씩 어긋나게 쌓는다. 맨 위 네 장만 보이면 되므로 그 밑은 반듯하게 둔다.
      const loose = up && k >= t.pos - 4 ? { r: side * (big ? 2.2 + (c * 7 % 5) * .55 : 1 + (c * 7 % 3) * .4), dx: side * (big ? 1 + c % 3 * .7 : 0) - (big ? 3 : 1), dy: (c * 5 % 4) - 1 } : { r: 0, dx: up && big ? -3 : 0, dy: 0 }
      m.set(c, up ? { x: colX(5) - (fan - 1 - Math.max(0, i)) * w * .42 + loose.dx, y: top + loose.dy, r: loose.r, z: 20 + k, up, from: WASTE, n: k === t.pos - 1 ? 1 : 0 } : { x: colX(6), y: top, z: 60 - k, up, from: -1, n: 0 }) })
    t.home.forEach((n, i) => { for (let r = 0; r < n; r++) m.set(i * 13 + r, { x: colX(i), y: top, z: 20 + r, up: true, from: HOME + i, n: r === n - 1 ? 1 : 0 }) })
    return m
  }, [t, W, H, p.draw])

  // 자리를 옮기는 카드는 다 갈 때까지 위에 보이게 하고, 새로 열리는 카드만 뒤집는 모양을 보인다
  const was = useRef(at), [air, setAir] = useState<Map<number, string>>(new Map())
  useLayoutEffect(() => {
    const old = was.current; was.current = at
    const next = new Map<number, string>()
    at.forEach((a, c) => { const o = old.get(c)!; if (o.from !== a.from) next.set(c, a.up && !o.up ? 'go flip now' : 'go'); else if (a.up && !o.up) next.set(c, 'flip') })
    setAir(x => (x.size || next.size ? next : x)); if (!next.size) return
    const x = setTimeout(() => setAir(new Map()), 460); return () => clearTimeout(x)
  }, [at])
  useEffect(() => { if (shake.length) { const x = setTimeout(() => setShake([]), 350); return () => clearTimeout(x) } }, [shake])
  useEffect(() => { if (won) { const x = setTimeout(() => setSheet(true), 650); return () => clearTimeout(x) } }, [won])
  useEffect(() => { if (stuck) sfx('blocked') }, [stuck])

  const commit = (next: Table, sound: 'card' | 'home' = 'card', helps = s.helps) => {
    // 힌트대로 두었으면 찾아 둔 풀이를 이어서 쓴다
    const [first, ...rest] = plan.current, now = pack(next)
    plan.current = !first ? [] : first.turns ? (now === pack(turnOver(t, p.draw)) ? [{ ...first, turns: first.turns - 1 }, ...rest] : []) : now === pack(stepOn(t, p.draw, first)) ? rest : []
    fresh.current = false; setHint(undefined); sfx(sound)
    const state: S = { t: next, past: [...s.past, pack(t)], helps, count: s.count + 1 }
    if (finished(next)) { setAuto(false); setTimeout(() => sfx('win'), 350); return submit(true, state) }
    set(state)
  }
  const go = (from: number, to: number, n: number) => commit(moveCards(t, from, to, n), to >= HOME ? 'home' : 'card')
  const turn = () => { if (play && t.deck.length) commit(turnOver(t, p.draw)); else sfx('blocked') }
  // 남은 것이 올리는 일뿐이면 차례로 올려 준다
  useEffect(() => {
    if (!auto || !play) return
    const x = setTimeout(() => { const next = steps(t, p.draw).filter(a => a.to === HOME).sort((a, b) => a.turns - b.turns)[0]; if (next) commit(stepOn(t, p.draw, next)); else setAuto(false) }, 95)
    return () => clearTimeout(x)
  }, [auto, play, t])

  /** 누른 카드가 갈 만한 곳: 위의 자리, 카드가 있는 줄, 빈 줄의 순서 */
  const goal = (from: number, n: number): number | undefined => {
    if (from >= HOME) return undefined
    if (canMove(t, from, HOME, n)) return HOME
    const to = t.cols.map((_, i) => i).filter(i => canMove(t, from, i, n)).sort((a, b) => Number(!t.cols[a]!.length) - Number(!t.cols[b]!.length))[0]
    // 줄에 하나뿐인 K를 다른 빈 줄로 옮기는 것은 제자리걸음이다
    return to !== undefined && !t.cols[to]!.length && from < WASTE && t.cols[from]!.length === n ? undefined : to
  }
  const tap = (c: number) => {
    const a = at.get(c); if (!a || !play || auto) return
    if (a.from === -1) return turn()
    if (!a.up || !a.n || a.from >= HOME) return
    const to = goal(a.from, a.n)
    if (to === undefined) { sfx('blocked'); return setShake(grab(t, a.from, a.n)) }
    go(a.from, to, a.n)
  }
  const down = (e: PointerEvent) => {
    if (!play || auto || !e.isPrimary || e.button > 0 || press.current) return
    // 빠르게 이어 넘기면 날아가는 카드가 눌릴 수 있으므로, 남은 카드의 자리는 그림이 아니라 위치로 안다
    const r = e.currentTarget.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top
    if (px > colX(6) - g / 2 && py < top + h + 4) { handled.current = Date.now(); buzz('soft'); return turn() }
    const el = (e.target as Element).closest<HTMLElement>('[data-c]'); if (!el) return
    handled.current = Date.now(); buzz('soft')
    const c = Number(el.dataset.c), a = at.get(c)!; if (a.from === -1) return turn()
    if (!a.up || !a.n) return
    press.current = { c, from: a.from, n: a.n, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }; e.currentTarget.setPointerCapture(e.pointerId)
    setDrag(grab(t, a.from, a.n))
  }
  const held = (f: (el: HTMLElement) => void) => { const a = press.current; if (a) grab(t, a.from, a.n).forEach(c => { const el = box.current?.querySelector<HTMLElement>(`[data-c="${c}"]`); if (el) f(el) }) }
  const letGo = () => { held(el => { el.classList.remove('drag'); el.style.translate = '' }); press.current = undefined; setDrag([]) }
  const move = (e: PointerEvent) => {
    const a = press.current; if (!a || a.id !== e.pointerId) return
    const dx = e.clientX - a.x, dy = e.clientY - a.y; if (!a.moved && Math.hypot(dx, dy) < 9) return
    // 끄는 동안에는 화면 전체를 다시 그리지 않고 그 카드만 옮긴다
    a.moved = true; held(el => { el.classList.add('drag'); el.style.translate = `${dx}px ${dy}px` })
  }
  const up = (e: PointerEvent) => {
    const a = press.current; if (!a || a.id !== e.pointerId) return
    letGo(); handled.current = Date.now()
    if (!a.moved) return tap(a.c)
    const from = at.get(a.c)!, cx = from.x + e.clientX - a.x + w / 2, cy = from.y + e.clientY - a.y + h * .4
    const cols = t.cols.map((_, i) => i).filter(i => canMove(t, a.from, i, a.n)).map(i => [i, Math.abs(colX(i) + w / 2 - cx)] as const).sort((x, y) => x[1] - y[1])[0]
    if (cy < y0 && cx < colX(4) + w / 2 && canMove(t, a.from, HOME, a.n)) return go(a.from, HOME, a.n)
    if (cy > y0 - h * .5 && cols && cols[1] < w * .95) return go(a.from, cols[0], a.n)
    sfx('blocked')
  }
  const cancel = letGo
  /** 자판과 화면 읽기 도구 */
  const click = (e: MouseEvent | KeyboardEvent) => { if (Date.now() - handled.current < 600) return; const el = (e.target as Element).closest<HTMLElement>('[data-c], [data-stock]'); if (el?.dataset.stock !== undefined) turn(); else if (el) tap(Number(el.dataset.c)) }

  const jump = (next: Partial<S>) => { fresh.current = false; plan.current = []; setHint(undefined); setAuto(false); set({ ...s, ...next }) }
  const back = () => { sfx('card'); jump({ t: unpack(s.past.at(-1)!), past: s.past.slice(0, -1), count: s.count + 1 }) }
  /** 풀 수 있는 가장 가까운 곳까지 되돌린다. 풀리는 자리의 앞은 모두 풀리므로 반씩 좁혀 찾는다. */
  const rewind = () => {
    let lo = 0, hi = s.past.length - 1
    while (lo < hi) { const m = Math.ceil((lo + hi) / 2); if (solveCards(unpack(s.past[m]!), p.draw)) lo = m; else hi = m - 1 }
    sfx('shuffle'); jump({ t: unpack(s.past[lo]!), past: s.past.slice(0, lo), helps: s.helps + 1, count: s.count + 1 })
    setHint({ cards: [], text: '풀 수 있는 곳까지 되돌렸어요.' })
  }
  const help = () => {
    const found = plan.current.length ? plan.current : solveCards(t, p.draw, 6000); plan.current = found ?? []
    if (!found && s.past.length) return setHint({ cards: [], to: -1, text: '여기서 끝까지 가는 길을 찾지 못했어요.' })
    const next: Step | undefined = found?.[0] ?? steps(t, p.draw)[0]; if (!next) return
    sfx('pick'); set({ ...s, helps: s.helps + 1 })
    if (next.turns) return setHint({ cards: t.pos < t.deck.length ? [t.deck[t.pos]!] : [], to: STOCK, text: t.pos === t.deck.length ? '오른쪽 위를 눌러 카드를 다시 엎으세요.' : '오른쪽 위의 카드를 넘기세요.' })
    const cards = grab(t, next.from, next.n), last = next.to < HOME ? t.cols[next.to]!.at(-1) : undefined
    setHint({ cards, to: next.to >= HOME ? HOME + suitOf(cards[0]!) : next.to, text: next.to >= HOME ? `${nameOf(cards[0]!)}: 위로 올리세요.` : last === undefined ? `${nameOf(cards[0]!)}: 빈 줄로 옮기세요.` : `${nameOf(cards[0]!)}: ${nameOf(last)} 위로 옮기세요.` })
  }
  const again = () => { sfx('shuffle'); fresh.current = true; plan.current = []; setHint(undefined); setAuto(false); set({ ...s, t: dealOut(p.deck), past: [...s.past, pack(t)] }) }
  const next = p.stage < SOLO_STAGES ? { stage: p.stage + 1, name: SOLO[p.stage]!.name } : undefined

  return <div className="solo">
    <BoardHeader title={`${p.stage}판 ${stage.name}`} pause={won ? undefined : pause}><span>올린 카드 <b>{homeCount(t)}/52</b></span><span>{p.draw === 1 ? '한 장씩' : '세 장씩'}</span></BoardHeader>
    <div className="felt" ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onClick={click}>{W > 0 && <>
      <button className={`spot stock ${hint?.to === STOCK ? 'aim' : ''}`} data-stock="" aria-label={t.pos === t.deck.length ? '카드 다시 엎기' : `카드 ${p.draw === 1 ? '한 장' : '세 장'} 넘기기, ${t.deck.length - t.pos}장 남음`} style={{ left: colX(6), top, width: w, height: h }}>{t.deck.length > 0 && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5v5h5M4.500 10A8 8 0 1 1 4 14" /></svg>}</button>
      {[0, 1, 2, 3].map(i => <i key={i} className={`spot home ${hint?.to === HOME + i ? 'aim' : ''}`} style={{ left: colX(i), top, width: w, height: h }}><Pip s={i} /></i>)}
      {t.cols.map((_, i) => <i key={i} className={`spot ${hint?.to === i ? 'aim' : ''}`} style={{ left: colX(i), top: y0, width: w, height: h }} />)}
      {/* 그리는 순서가 바뀌면 브라우저가 움직임을 끊으므로 늘 카드 번호 순서로 그린다 */}
      {Array.from({ length: 52 }, (_, c) => {
        const a = at.get(c)!, d = drag.includes(c), aim = hint && (hint.cards.includes(c) || (hint.to !== undefined && hint.to >= 0 && ((hint.to < WASTE && t.cols[hint.to]!.at(-1) === c) || (hint.to >= HOME && hint.to !== STOCK && a.from === hint.to && a.n === 1))))
        return <Card key={c} c={c} w={w} h={h} x={a.x} y={a.y} r={a.r} z={a.z + (d || air.get(c)?.startsWith('go') ? 500 : 0)} up={a.up} state={`${d ? 'held' : ''} ${air.get(c) ?? ''} ${shake.includes(c) ? 'shake' : ''} ${aim ? 'aim' : ''} ${a.from === -1 ? (c === t.deck[t.pos] ? '' : 'flat') : a.from === WASTE && a.z < 16 + t.pos ? 'flat' : ''} ${fresh.current && a.from < WASTE && a.from >= 0 ? 'fresh' : ''}`}
          deal={fresh.current && a.from >= 0 && a.from < WASTE ? `${(a.z - 20) * 70 + a.from * 34}ms` : undefined} label={!a.up ? '뒤집힌 카드' : `${nameOf(c)}, ${a.from < WASTE ? `${a.from + 1}번 줄` : a.from === WASTE ? '넘긴 카드' : '올린 카드'}`} />
      })}
      {hint && <p className="toast" role="status">{hint.text}{hint.to === -1 && <button onClick={rewind}>풀 수 있는 곳까지 되돌리기</button>}</p>}
      {ready && !auto && <button className="primary finish" onClick={() => setAuto(true)}>모두 올리기</button>}
      {stuck && <div className="sheet late" role="alertdialog" aria-label="더 옮길 곳이 없음"><h2>더 옮길 곳이 없어요</h2><p>괜찮아요. 이어서 할 수 있어요.</p><button className="primary" onClick={rewind}>풀 수 있는 곳까지 되돌리기</button><button className="secondary" onClick={again}>처음부터 다시</button></div>}
      {won && sheet && <WonSheet id="G12" name={stage.name} alone={!s.helps} next={next} />}
    </>}</div>
    <div className="tools"><Tool icon="back" text="되돌리기" disabled={!s.past.length || !play} onClick={back} /><Tool icon="hint" text="힌트" disabled={!play || auto} onClick={help} /><Tool icon="again" text="처음부터" disabled={!s.past.length || !play} onClick={again} /></div>
  </div>
}
/** 판 고르기의 작은 그림: 한 번에 넘기는 장수만큼 펼친 카드 */
function Thumb({ n }: { n: number }) {
  const { draw } = SOLO[n - 1]!, hue = (n * 12 + 330) % 360, turns = draw === 1 ? [-9, 7] : [-20, -2, 16]
  return <svg viewBox="0 0 80 84" aria-hidden="true">{turns.map((a, i) => <g key={i} transform={`rotate(${a} 40 92)`}><rect x="19" y="9" width="42" height="60" rx="6" fill="#fff" stroke="#8a8f98" />{i === turns.length - 1 ? <path transform="translate(25 24) scale(1.25)" d={PIP[n % 4]} fill={n % 4 === 1 || n % 4 === 2 ? '#c8281f' : '#1d2733'} /> : <rect x="22" y="12" width="36" height="54" rx="4" fill={`hsl(${hue} 45% 45%)`} />}</g>)}</svg>
}
export const soloGame: GameDef<CardsProblem, S> = {
  how: '카드를 누르면 갈 수 있는 곳으로 옮겨 가요. 끌어서 옮겨도 돼요. 아래 줄에는 색을 번갈아 큰 수부터 놓고, 빈 줄에는 K만 놓아요. 위의 네 자리에 A부터 K까지 모두 올리면 끝나요.',
  board: { bg: 'cards', names: SOLO.map(x => x.name), note: n => (SOLO[n - 1]!.draw === 1 ? '한 장씩' : '세 장씩'), Thumb, tiers: [['쉬움', 1, 9], ['보통', 10, 20], ['어려움', 21, 30]] },
  make: makeCards, key: p => p.deck.slice(0, 8).join(), start: begin, retry: begin, hint: () => '', solution: () => '', View,
}
