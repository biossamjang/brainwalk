import { useEffect, useMemo, useRef, useState } from 'react'
import { BoardHeader, Sparks, Tool, WonSheet, useBox } from '../../components/Board'
import { sfx } from '../../services/sfx'
import { drawTube, shapeOf, surface, tiltFor, type Ink, type Layer, type Pt, type Shape } from '../tube'
import { DEPTH, WATERS, WATER_STAGES, amount, full, makeWater, moves, pour, solve, solved, topRun, veilOf, type Bottles, type Move, type WaterProblem } from '../water'
import type { GameDef, ViewProps } from '../registry'

/** 색 이름, 물 색, 문양 색, 문양(24×24). 색만으로 구별하지 않도록 문양을 함께 그린다. */
const INKS: (Ink & { name: string })[] = ([
  ['빨강', '#e0412f', '#fff', 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z'],
  ['파랑', '#2a6fd6', '#fff', 'M12 3.5 21 20H3z'],
  ['노랑', '#ffd43d', '#5a4300', 'M5 5h14v14H5z'],
  ['초록', '#2c9650', '#fff', 'M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6-5.9-3.3-5.9 3.3 1.3-6.6L2.5 9.5l6.6-.8z'],
  ['보라', '#8a50c4', '#fff', 'M12 20.5C4 14.6 2.5 11 3.6 7.8 5 4 10 3.8 12 8c2-4.2 7-4 8.4-.2 1.1 3.2-.4 6.8-8.4 12.7z'],
  ['주황', '#f58b22', '#3d2100', 'M12 2.5 20 12l-8 9.5L4 12z'],
  ['하늘', '#8fdcf4', '#0d4457', 'M2.5 7.5q4.7-5 9.5 0t9.5 0v4q-4.7 5-9.5 0t-9.5 0zM2.5 15q4.7-5 9.5 0t9.5 0v3.5q-4.7 5-9.5 0t-9.5 0z'],
  ['분홍', '#f79cc4', '#5c1136', 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'],
  ['연두', '#b9e04e', '#2f4a00', 'M15.5 3A9.500 9.500 0 1 0 21 16.500 8 8 0 0 1 15.500 3z'],
  ['갈색', '#8b5530', '#fff', 'M6 3l6 6 6-6 3 3-6 6 6 6-3 3-6-6-6 6-3-3 6-6-6-6z'],
  ['흰색', '#f5f1e6', '#4c4a42', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 5a4 4 0 1 1 0 8 4 4 0 0 1 0-8z'],
  ['검정', '#3a3f4a', '#fff', 'M14 2 5 13.500h5.500L9 22l10-12.500h-6z'],
] as const).map(([name, water, mark, d]) => ({ name, water, mark, d }))

interface S { now: Bottles; past: Bottles[]; veil: number[]; picked: number; extra: boolean; note: string; /** 힌트로 찾아 둔 나머지 풀이 */ plan: Move[]; helps: number }
const begin = (p: WaterProblem): S => ({ now: p.bottles, past: [], veil: WATERS[p.stage - 1]!.veiled ? veilOf(p.bottles) : [], picked: -1, extra: false, note: '', plan: [], helps: 0 })
const layersOf = (b: number[], veil = 0): Layer[] => b.map((c, i) => ({ c, v: 1, veiled: i < veil }))
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** 병들을 놓을 자리. 병이 가장 커지는 줄 수를 고른다. */
function place(n: number, W: number, H: number) {
  let best = { u: 0, w: 0, rows: 1, cols: n }
  for (let rows = 1; rows <= 3; rows++) { const cols = Math.ceil(n / rows), w = Math.min(62, (W - 12) / cols - 11), u = Math.min(w * .86, (H / rows - 46) / 4.55); const real = Math.min(w, u * 1.35); if (u + real * .6 > best.u + best.w * .6 + 1) best = { u, w: real, rows, cols } }
  const { u, w, rows, cols } = best, h = u * 4.55, cell = Math.min((W - 12) / cols, w + 34), gap = Math.min(H / rows, h + 74)
  const at = Array.from({ length: n }, (_, i): Pt => { const row = Math.floor(i / cols), count = row === rows - 1 ? n - row * cols : cols; return [W / 2 + (i % cols - (count - 1) / 2) * cell, (H - rows * gap) / 2 + row * gap + (gap - h) / 2 + 5] })
  return { at, shape: shapeOf(w, u), cell, rows }
}
interface Flow { key: number; m: Move; from: Layer[]; to: Layer[]; n: number; c: number; done: boolean }
/** 붓는 움직임. 실제 상태는 이미 옮겨져 있고, 두 병을 이 그림이 대신 보여 준다. */
function Pouring({ f, at, s, W, end }: { f: Flow; at: Pt[]; s: Shape; W: number; end(key: number): void }) {
  const g = useRef<SVGGElement>(null), stop = useRef(end); stop.current = end
  useEffect(() => {
    const [a, b] = [at[f.m[0]]!, at[f.m[1]]!], dir = b[0] > W / 2 ? 1 : -1, pivot: Pt = [dir * s.w / 2, 0], sum = (l: Layer[]) => l.reduce((n, x) => n + x.v, 0), v0 = sum(f.from), v1 = v0 - f.n
    // 병 입술을 받는 병 입구의 조금 위에 둔다
    const goal: Pt = [b[0] - pivot[0] - dir * s.w * .12, b[1] - 13], T = [170, 130 + 75 * f.n, 160], ease = (t: number) => t * t * (3 - 2 * t), a0 = tiltFor(s, v0), a1 = tiltFor(s, v1)
    let id = 0; const t0 = performance.now()
    const cut = (l: Layer[], n: number) => { const out = l.map(x => ({ ...x })); for (let i = out.length - 1; i >= 0 && n > 0; i--) { const d = Math.min(n, out[i]!.v); out[i]!.v -= d; n -= d } return out }
    const add = (l: Layer[], n: number) => { const out = [...l]; for (; n > 0; n -= 1) out.push({ c: f.c, v: Math.min(1, n) }); return out }
    const draw = (now: number) => {
      const t = now - t0, p = ease(Math.min(1, t / T[0]!)), q = Math.min(1, Math.max(0, (t - T[0]!) / T[1]!)), r = ease(Math.min(1, Math.max(0, (t - T[0]! - T[1]!) / T[2]!)))
      const k = r ? 1 - r : p, x = a[0] + (goal[0] - a[0]) * k, y = a[1] - 14 * (1 - r) * (1 - p) + (goal[1] - a[1]) * k, gone = f.n * q, deg = dir * (q ? tiltFor(s, v0 - gone) * (r ? 0 : 1) + (r ? a1 * (1 - r) : 0) : a0 * p)
      const target = add(f.to, gone); let out = drawTube(s, target, INKS, { x: b[0], y: b[1] })
      if (q > 0 && q < 1) { const lip = [x + pivot[0], y] as Pt, top = b[1] + surface(s.poly, Math.max(.02, sum(target)) * s.unit), w = Math.max(3.5, s.w * .13); out = `<rect x="${lip[0] - w / 2}" y="${lip[1] - 1}" width="${w}" height="${Math.max(0, top - lip[1] + 2)}" rx="${w / 2}" fill="${INKS[f.c]!.water}"/>` + out }
      if (g.current) g.current.innerHTML = out + drawTube(s, cut(f.from, gone), INKS, { x, y, deg, pivot })
      if (t < T[0]! + T[1]! + T[2]!) id = requestAnimationFrame(draw); else stop.current(f.key)
    }
    draw(t0); return () => cancelAnimationFrame(id)
  }, []) // 한 번 시작하면 끝까지 같은 움직임이다
  return <g ref={g} />
}

function View({ problem: p, state: s, phase, set, submit, pause }: ViewProps<WaterProblem, S>) {
  const stage = WATERS[p.stage - 1]!, play = phase === 'play', won = phase === 'solved', n = s.now.length
  const [box, [W, H]] = useBox(), { at, shape, cell } = useMemo(() => place(n, W || 360, H || 400), [n, W, H])
  const [flows, setFlows] = useState<Flow[]>([]), count = useRef(0), [shake, setShake] = useState(-1)
  const stuck = play && !flows.length && !moves(s.now).length, busy = new Set(flows.flatMap(f => f.m))
  useEffect(() => { if (shake >= 0) { const t = setTimeout(() => setShake(-1), 350); return () => clearTimeout(t) } }, [shake])
  useEffect(() => { if (stuck) sfx('blocked') }, [stuck])
  const end = (key: number) => { const f = flows.find(x => x.key === key); setFlows(l => l.filter(x => x.key !== key)); if (f?.done) sfx('match') }
  const go = (m: Move, note = '', plan: Move[] = [], helps = s.helps) => {
    const now = pour(s.now, m), k = amount(s.now, m), done = full(now[m[1]]!), a = s.now[m[0]]!, veil = s.veil.length ? veilOf(now, s.veil) : []
    if (still()) sfx(done ? 'match' : 'pour')
    else { setFlows(l => [...l.filter(f => !f.m.some(i => m.includes(i))), { key: ++count.current, m, from: layersOf(a, s.veil[m[0]]), to: layersOf(s.now[m[1]]!, s.veil[m[1]]), n: k, c: a.at(-1)!, done }]); setTimeout(() => sfx('pour'), 140) }
    const next: S = { ...s, now, veil, past: [...s.past, s.now], picked: -1, plan, note, helps }
    if (solved(now)) { setTimeout(() => sfx('win'), 700); return submit(true, next) }
    set(next)
  }
  const tap = (i: number) => {
    if (!play) return
    if (s.picked === i) { sfx('tap'); return set({ ...s, picked: -1, note: '' }) }
    if (s.picked >= 0 && amount(s.now, [s.picked, i])) { const m: Move = [s.picked, i], h = s.plan[0]; return go(m, '', h && h[0] === m[0] && h[1] === m[1] ? s.plan.slice(1) : []) }
    // 부을 수 없는 병을 누르면 그 병을 새로 고른 것으로 본다
    if (s.now[i]!.length && !full(s.now[i]!)) { sfx('pick'); return set({ ...s, picked: i, note: '' }) }
    sfx('blocked'); setShake(i)
  }
  const quiet = (next: Partial<S>) => { setFlows([]); set({ ...s, picked: -1, plan: [], note: '', ...next }) }
  const back = () => { sfx('tap'); quiet({ now: s.past.at(-1)!, past: s.past.slice(0, -1) }) }
  /** 막힌 길이면 풀 수 있는 가장 가까운 곳까지 되돌린다 */
  const rewind = () => { for (let i = s.past.length - 1; i >= 0; i--) if (solve(s.past[i]!)) { sfx('shuffle'); return quiet({ now: s.past[i]!, past: s.past.slice(0, i), helps: s.helps + 1, note: '풀 수 있는 곳까지 되돌렸어요.' }) } }
  const hint = () => { const plan = s.plan.length ? s.plan : solve(s.now); if (plan?.length) go(plan[0]!, '한 수를 대신 두었어요.', plan.slice(1), s.helps + 1); else rewind() }
  const more = () => { sfx('pick'); quiet({ extra: true, now: [...s.now, []], past: s.past.map(x => [...x, []]), veil: s.veil.length ? [...s.veil, 0] : [], helps: s.helps + 1, note: '빈 병을 하나 더 놓았어요.' }) }
  const again = () => { sfx('shuffle'); setFlows([]); set({ ...begin(p), veil: s.veil.length ? s.veil.slice(0, p.bottles.length).map((v, i) => Math.min(v, DEPTH - topRun(p.bottles[i]!))) : [], helps: s.helps }) }
  const next = p.stage < WATER_STAGES ? { stage: p.stage + 1, name: WATERS[p.stage]!.name } : undefined
  const shelves = [...new Set(at.map(a => a[1]))]

  return <div className="water">
    <BoardHeader title={`${p.stage}판 ${stage.name}`} pause={won ? undefined : pause}><span>모은 병 <b>{s.now.filter(full).length}/{stage.colors}</b></span><span>{s.past.length}번</span></BoardHeader>
    <p className="say" aria-live="polite">{won ? '' : s.note || (s.picked >= 0 ? '부을 병을 누르세요.' : '옮길 물이 있는 병을 누르세요.')}</p>
    <div className="felt" ref={box}>{W > 0 && <>
      {shelves.map(y => <div key={y} className="plank" style={{ top: y + shape.h + 3 }} />)}
      {s.now.map((b, i) => { const done = full(b), can = s.picked >= 0 && amount(s.now, [s.picked, i]) > 0, veil = s.veil[i] ?? 0, names = b.map((c, k) => (k < veil ? '모르는 색' : INKS[c]!.name)).reverse(), svgW = shape.w + 12
        return <button key={i} data-i={i} className={`tube ${s.picked === i ? 'up' : ''} ${can ? 'pourable' : ''} ${done ? 'whole' : ''} ${shake === i ? 'shake' : ''}`} style={{ left: at[i]![0] - cell / 2, top: at[i]![1] - 18, width: cell, height: shape.h + 30 }} disabled={!play} aria-pressed={s.picked === i} onClick={() => tap(i)}
          aria-label={`${i + 1}번 병, ${done ? `${names[0]} 다 모음` : b.length ? `위에서부터 ${names.join(', ')}` : '비어 있음'}`}>
          {!busy.has(i) && <><svg width={svgW} height={shape.h + 10} viewBox={`${-svgW / 2} -5 ${svgW} ${shape.h + 10}`} style={{ top: 13 }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: drawTube(shape, layersOf(b, veil), INKS) }} />
            {done && <span className="cork" style={{ width: shape.w * .86, height: shape.w * .42, top: 18 - shape.w * .28 }} />}</>}
        </button> })}
      {flows.length > 0 && <svg className="pours" width={W} height={H} aria-hidden="true">{flows.map(f => <Pouring key={f.key} f={f} at={at} s={shape} W={W} end={end} />)}</svg>}
      {s.past.length > 0 && <div className="fly">{s.now.map((b, i) => full(b) && !busy.has(i) && !s.past.at(-1)?.[i]?.every((c, k, l) => l.length === DEPTH && c === l[0]) ? <Sparks key={i} x={at[i]![0]} y={at[i]![1] + 6} r={46} /> : null)}</div>}
      {stuck && <div className="sheet late" role="alertdialog" aria-label="더 부을 곳이 없음"><h2>더 부을 곳이 없어요</h2><p>괜찮아요. 이어서 할 수 있어요.</p>{!s.extra && <button className="primary" onClick={more}>빈 병 하나 더 놓기</button>}<button className={s.extra ? 'primary' : 'secondary'} onClick={rewind}>풀 수 있는 곳까지 되돌리기</button><button className="secondary" onClick={again}>처음부터 다시</button></div>}
      {won && !flows.length && <WonSheet id="G10" name={stage.name} alone={!s.helps} next={next} />}
    </>}</div>
    <div className="tools four"><Tool icon="back" text="되돌리기" disabled={!s.past.length || !play} onClick={back} /><Tool icon="hint" text="힌트" disabled={!play} onClick={hint} /><Tool icon="tube" text="빈 병" left={s.extra ? 0 : 1} disabled={s.extra || !play} onClick={more} /><Tool icon="again" text="처음부터" disabled={!s.past.length || !play} onClick={again} /></div>
  </div>
}
/** 판 고르기에 보이는 작은 그림: 색의 수만큼 병을 그린다 */
function Thumb({ n }: { n: number }) {
  const { colors, empty, veiled } = WATERS[n - 1]!, all = colors + empty, cols = all > 5 ? Math.ceil(all / 2) : all, rows = Math.ceil(all / cols), w = Math.min(12, 76 / cols - 2.5), h = rows > 1 ? 34 : 46
  return <svg viewBox="0 0 80 84" aria-hidden="true">{Array.from({ length: all }, (_, i) => { const x = 40 + (i % cols - (Math.min(cols, all - Math.floor(i / cols) * cols) - 1) / 2) * (w + 2.5) - w / 2, y = (84 - rows * (h + 5)) / 2 + Math.floor(i / cols) * (h + 6), q = h * .22
    return <g key={i}>{i < colors && [0, 1, 2, 3].map(k => <rect key={k} x={x} y={y + h - (k + 1) * q} width={w} height={q + .3} fill={veiled && k < 3 ? '#7b8696' : INKS[(i * 5 + k * (k + 1) / 2 * 3 + n) % (colors > 8 ? 12 : 8)]!.water} />)}<path d={`M${x} ${y}V${y + h - w / 2}a${w / 2} ${w / 2} 0 0 0 ${w} 0V${y}`} fill="none" stroke="#33465e" strokeWidth="1.6" /></g> })}</svg>
}
export const waterGame: GameDef<WaterProblem, S> = {
  how: '병을 누르고 다른 병을 누르면 맨 위의 물이 옮겨져요. 같은 색 위나 빈 병에만 부을 수 있어요. 한 병에 한 색씩 모으면 끝나요. 물음표는 위의 물을 비우면 색이 보여요.',
  board: { bg: 'water', names: WATERS.map(w => w.name), note: n => { const { colors, veiled } = WATERS[n - 1]!; return `${colors}가지 색${veiled ? ' · ?' : ''}` }, Thumb, tiers: [['쉬움', 1, 9], ['보통', 10, 20], ['어려움', 21, 30]] },
  make: (level, r) => makeWater(level, r), start: begin, retry: begin, hint: () => '', solution: () => '', View,
}
