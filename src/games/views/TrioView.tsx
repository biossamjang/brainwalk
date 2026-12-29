import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { boardOf, BoardHeader, Sparks, Tile, Tool, WonSheet, side, useBox } from '../../components/Board'
import { Picture } from '../../components/ui'
import { PATHS } from '../../services/assets'
import { sfx } from '../../services/sfx'
import { TRIOS } from '../data/trio'
import { ITEMS, ITEM_IDS } from '../items'
import { SLOTS, TRIO_STAGES, coversOf, drop, makeTrio, openOf, remix, type TrioProblem } from '../trio'
import type { GameDef, ViewProps } from '../registry'

/** 판의 상태. on은 판에 남아 있는지, tray는 바구니, shelf는 꺼내 둔 것(타일의 번호) */
interface Spots { on: boolean[]; tray: number[]; shelf: number[] }
interface S extends Spots { faces: number[]; past: Spots[]; pulls: number; mixes: number; helps: number }
/** ROW는 꺼내 둔 타일을 한 줄에 놓는 수 */
const HELP = 2, RATIO = 1.08, ROW = 9
const begin = (p: TrioProblem): S => ({ faces: p.faces, on: p.faces.map(() => true), tray: [], shelf: [], past: [], pulls: HELP, mixes: HELP, helps: 0 })
const pathOf = (f: number) => PATHS.item(ITEM_IDS[f]!), nameOf = (f: number) => ITEMS[ITEM_IDS[f]!]

function View({ problem: p, state: s, phase, set, submit, pause }: ViewProps<TrioProblem, S>) {
  const layout = TRIOS[p.stage - 1]!, { spots, name } = layout, covers = useMemo(() => coversOf(layout), [layout])
  const [box, size] = useBox(), tray = useRef<HTMLDivElement>(null), [shake, setShake] = useState(-1)
  /** 셋이 모인 순간을 잠깐 보여 준다. 실제 상태에서는 이미 비워져 있다. */
  const [show, setShow] = useState<{ key: number; tray: number[]; hit: number[] }>(), count = useRef(0)
  const [come, setCome] = useState<{ i: number; dx: number; dy: number; k: number }>(), fresh = useRef(!s.past.length && !s.helps)
  const cols = Math.max(...spots.map(a => a.x)) / 2 + 1, rows = Math.max(...spots.map(a => a.y)) / 2 + 1, top = Math.max(...spots.map(a => a.z))
  // 위층일수록 조금씩 위로 올려 높이를 드러낸다
  const lift = .05, w = Math.min(78, (size[0] - 22) / (cols + .15), (size[1] - 18) / ((rows + .15) * RATIO + top * lift)), h = w * RATIO, d = Math.max(3, Math.round(w * .1))
  const left0 = (size[0] - cols * w - d) / 2, top0 = (size[1] - rows * h - d - top * lift * w) / 2 + top * lift * w
  const slot = Math.min(54, (size[0] - 28 - (SLOTS - 1) * 4) / SLOTS), open = useMemo(() => new Set(openOf(covers, s.on)), [covers, s.on])
  const left = s.on.filter(Boolean).length + s.tray.length + s.shelf.length, full = phase === 'play' && s.tray.length >= SLOTS, won = phase === 'solved'

  useEffect(() => { if (shake >= 0) { const t = setTimeout(() => setShake(-1), 350); return () => clearTimeout(t) } }, [shake])
  const snap = (): Spots[] => [...s.past, { on: s.on, tray: s.tray, shelf: s.shelf }].slice(-40)
  const live = useRef<(i: number) => void>(() => {})
  live.current = i => {
    if (phase !== 'play' || full) return
    const out = s.shelf.includes(i)
    if (!out && !open.has(i)) { sfx('blocked'); return setShake(i) }
    const r = drop(s.tray, i, (a, b) => s.faces[a] === s.faces[b]), at = r.full.indexOf(i)
    // 있던 자리에서 바구니 칸까지 날아오게 한다
    const a = document.querySelector(`.trio [data-i="${i}"]`)?.getBoundingClientRect(), b = tray.current?.getBoundingClientRect()
    if (a && b) setCome({ i, dx: a.left - (b.left + 6 + at * (slot + 4)), dy: a.top - (b.top + 6), k: a.width / slot })
    fresh.current = false
    const next: S = { ...s, past: snap(), on: out ? s.on : s.on.map((x, j) => x && j !== i), shelf: s.shelf.filter(x => x !== i), tray: r.tray }
    if (r.hit.length) { const key = ++count.current; setShow({ key, tray: r.full, hit: r.hit }); setTimeout(() => setShow(x => (x?.key === key ? undefined : x)), 620); setTimeout(() => sfx('match'), 130) }
    else { setShow(undefined); sfx(r.tray.length >= SLOTS ? 'blocked' : 'tap') }
    if (!next.tray.length && !next.shelf.length && !next.on.some(Boolean)) { setTimeout(() => sfx('win'), 500); return submit(true, next) }
    set(next)
  }
  const tap = useRef((i: number) => live.current(i)).current
  const back = () => { const last = s.past.at(-1); if (!last) return; setShow(undefined); setCome(undefined); fresh.current = false; sfx('tap'); set({ ...s, ...last, past: s.past.slice(0, -1) }) }
  /** 바구니의 끝에서 세 개를 꺼내 둔다. 막혔을 때 쓰는 것은 횟수에서 빼지 않는다. */
  const pull = (free = false) => { setShow(undefined); setCome(undefined); fresh.current = false; sfx('shuffle'); set({ ...s, past: snap(), tray: s.tray.slice(0, -3), shelf: [...s.shelf, ...s.tray.slice(-3)], pulls: s.pulls - (free ? 0 : 1), helps: s.helps + 1 }) }
  const mix = () => {
    sfx('shuffle'); fresh.current = true; setShow(undefined); setCome(undefined)
    // 꺼내 둔 것도 함께 섞는다. 그것은 아무것에도 막히지 않는다.
    const loose = covers.map((c, i) => (s.shelf.includes(i) ? [] : c.filter(j => !s.shelf.includes(j)))), on = s.on.map((x, i) => x || s.shelf.includes(i))
    set({ ...s, faces: remix(s.faces, loose, { on, tray: s.tray.map(i => s.faces[i]!) }, Math.random), past: [], mixes: s.mixes - 1, helps: s.helps + 1 })
  }
  const seen = show?.tray ?? s.tray, small = Math.min(slot, 44, (size[0] - 28) / Math.min(ROW, Math.max(1, s.shelf.length)) - 4)
  const next = p.stage < TRIO_STAGES ? { stage: p.stage + 1, name: TRIOS[p.stage]!.name } : undefined

  return <div className="trio">
    <BoardHeader title={`${p.stage}판 ${name}`} pause={won ? undefined : pause}><span>남은 타일 <b>{left}</b></span></BoardHeader>
    <div className="awning" aria-hidden="true" />
    <div className="felt" ref={box}>{size[0] > 0 && <div style={{ '--side': side(d, '#b98a55') } as CSSProperties}>
      {spots.map((a, i) => s.on[i] && <Tile key={`${i}-${s.faces[i]}`} i={i} x={left0 + a.x / 2 * w} y={top0 + a.y / 2 * h - a.z * lift * w} z={a.z * 1000 + a.y * 20 + a.x} w={w} h={h} path={pathOf(s.faces[i]!)} name={nameOf(s.faces[i]!)} tap={tap}
        delay={fresh.current ? a.z * 110 + (a.x + a.y) * 12 : 0} state={`goods ${a.z ? 'high' : ''} ${open.has(i) ? '' : 'shut'} ${shake === i ? 'shake' : ''} ${fresh.current ? 'fresh' : ''}`} />)}
    </div>}</div>
    {s.shelf.length > 0 && <div className="shelfrow" aria-label="꺼내 둔 타일" style={{ height: Math.ceil(s.shelf.length / ROW) * (small * RATIO + 5) + 3, '--side': side(3, '#b98a55') } as CSSProperties}>{s.shelf.map((i, k) => <Tile key={i} i={i} x={(size[0] - Math.min(ROW, s.shelf.length) * (small + 4)) / 2 + (k % ROW) * (small + 4)} y={2 + Math.floor(k / ROW) * (small * RATIO + 5)} z={1} w={small} h={small * RATIO} path={pathOf(s.faces[i]!)} name={nameOf(s.faces[i]!)} state="goods" tap={tap} />)}</div>}
    <div className={`basket ${s.tray.length >= SLOTS - 1 && !show ? 'tight' : ''}`} ref={tray} role="group" aria-label={`바구니 ${s.tray.length}/${SLOTS}: ${s.tray.map(i => nameOf(s.faces[i]!)).join(', ') || '비어 있음'}`} style={{ width: SLOTS * slot + (SLOTS - 1) * 4 + 12, height: slot * RATIO + 12, '--side': side(3, '#b98a55') } as CSSProperties}>
      {Array.from({ length: SLOTS }, (_, k) => <u key={k} style={{ left: 6 + k * (slot + 4), width: slot }} />)}
      {seen.map((i, k) => { const hit = show?.hit.includes(i), c = come?.i === i ? come : undefined
        return <span key={i} className={`tile goods ${c ? 'come' : ''} ${hit ? 'pop' : ''}`} style={{ left: 6 + k * (slot + 4), top: 6, width: slot, height: slot * RATIO, ...(c && { '--dx': `${c.dx}px`, '--dy': `${c.dy}px`, '--k': c.k }) } as CSSProperties}><Picture path={pathOf(s.faces[i]!)} /></span> })}
      {show && <div className="fly" key={show.key}><Sparks x={6 + (show.tray.indexOf(show.hit[1]!) + .5) * (slot + 4)} y={6 + slot / 2} r={slot * 1.5} /></div>}
    </div>
    <div className="tools"><Tool icon="back" text="되돌리기" disabled={!s.past.length || won} onClick={back} /><Tool icon="pull" text="꺼내기" left={s.pulls} disabled={won || !s.pulls || !s.tray.length} onClick={() => pull()} /><Tool icon="mix" text="섞기" left={s.mixes} disabled={won || full || !s.mixes} onClick={mix} /></div>
    {full && <div className="sheet late" role="alertdialog" aria-label="바구니가 가득 참"><h2>바구니가 가득 찼어요</h2><p>세 개를 꺼내 두면 이어서 할 수 있어요.</p><button className="primary" onClick={() => pull(true)}>세 개 꺼내고 이어 하기</button><button className="secondary" onClick={back}>한 수 되돌리기</button><button className="secondary" onClick={() => { fresh.current = true; set(begin(p)) }}>처음부터 다시</button></div>}
    {won && !show && <WonSheet id="G14" name={name} alone={!s.helps} next={next} />}
  </div>
}
export const trioGame: GameDef<TrioProblem, S> = {
  how: '타일을 누르면 아래 바구니로 가요. 같은 그림 셋이 모이면 사라져요. 일곱 칸이 다 차기 전에 모두 치우세요. 밝은 타일만 누를 수 있어요.',
  board: { bg: 'market', ...boardOf(TRIOS, '개'), tiers: [['쉬움', 1, 9], ['보통', 10, 20], ['어려움', 21, 30]] },
  make: (level, r) => makeTrio(level, r), start: begin, retry: begin, hint: () => '', solution: () => '', View,
}
