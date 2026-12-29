import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { boardOf, BoardHeader, Sparks, Tile, Tool, WonSheet, side, useBox } from '../../components/Board'
import { FACES, LAYOUTS } from '../data/mahjong'
import { ITEMS, ITEM_IDS } from '../items'
import { STAGES, hintPair, isFree, linksOf, makeMahjong, pairsOf, reshuffle, type MahjongProblem, type Theme } from '../mahjong'
import { PATHS } from '../../services/assets'
import { Picture } from '../../components/ui'
import { sfx } from '../../services/sfx'
import type { GameDef, ViewProps } from '../registry'

interface S { faces: number[]; gone: boolean[]; past: [number, number][]; picked: number; helps: number }
const begin = (p: MahjongProblem): S => ({ faces: p.faces, gone: p.faces.map(() => false), past: [], picked: -1, helps: 0 })
const nameOf = (t: Theme, f: number) => (t === 'goods' ? ITEMS[ITEM_IDS[f]!] : FACES[f]!.name)
const pathOf = (t: Theme, f: number) => (t === 'goods' ? PATHS.item(ITEM_IDS[f]!) : PATHS.tile(FACES[f]!.id))
function View({ problem: p, state: s, phase, paused, set, submit, pause }: ViewProps<MahjongProblem, S>) {
  const { spots, name } = LAYOUTS[p.stage - 1]!, links = useMemo(() => linksOf(spots), [spots])
  const [box, size] = useBox()
  const [hint, setHint] = useState<number[]>([]), [shake, setShake] = useState(-1), [fly, setFly] = useState<{ key: number; pair: [number, number]; f: number }[]>([])
  const count = useRef(0), fresh = useRef(s.past.length === 0 && s.helps === 0)
  // 판이 화면을 꽉 채우도록 패 크기를 정한다. 두께만큼 왼쪽 위로 쌓아 올린다.
  const cols = Math.max(...spots.map(a => a.x)) / 2 + 1, rows = Math.max(...spots.map(a => a.y)) / 2 + 1, top = Math.max(...spots.map(a => a.z))
  const w = Math.min(84, (size[0] - 20) / (cols + (top + 1.6) * .11), (size[1] - 16) / (rows * 1.25 + (top + 1.8) * .11)), h = w * 1.25, d = Math.max(3, Math.round(w * .11))
  const left0 = (size[0] - cols * w - top * d - d) / 2 + top * d, top0 = (size[1] - rows * h - top * d - d) / 2 + top * d
  const at = (i: number) => ({ x: left0 + spots[i]!.x / 2 * w - spots[i]!.z * d, y: top0 + spots[i]!.y / 2 * h - spots[i]!.z * d })
  const free = useMemo(() => links.map((l, i) => !s.gone[i] && isFree(l, j => s.gone[j]!)), [links, s.gone]), pairs = useMemo(() => pairsOf(s.faces, links, s.gone), [s.faces, links, s.gone])
  const left = s.gone.filter(x => !x).length, stuck = phase === 'play' && left > 0 && !pairs.length

  useEffect(() => { if (shake >= 0) { const t = setTimeout(() => setShake(-1), 350); return () => clearTimeout(t) } }, [shake])
  const live = useRef<(i: number) => void>(() => {})
  live.current = i => {
    if (phase !== 'play' || paused) return
    if (!free[i]) { sfx('blocked'); setShake(i); return }
    setHint([])
    if (s.picked === i) return set({ ...s, picked: -1 })
    if (s.picked < 0 || s.faces[s.picked] !== s.faces[i]) { sfx('tap'); return set({ ...s, picked: i }) }
    const a = s.picked, gone = s.gone.map((x, j) => x || j === a || j === i), next: S = { ...s, gone, picked: -1, past: [...s.past, [a, i]] }
    const key = ++count.current
    // 빠르게 이어 맞춰도 저마다 제때 사라진다
    fresh.current = false; setFly(f => [...f, { key, pair: [a, i], f: s.faces[i]! }]); setTimeout(() => setFly(f => f.filter(x => x.key !== key)), 620)
    if (gone.every(Boolean)) { sfx('match'); setTimeout(() => sfx('win'), 350); return submit(true, next) }
    sfx('match'); set(next)
  }
  const tap = useRef((i: number) => live.current(i)).current
  const back = () => { const last = s.past.at(-1); if (!last) return; setHint([]); fresh.current = false; set({ ...s, picked: -1, past: s.past.slice(0, -1), gone: s.gone.map((x, i) => x && !last.includes(i)) }) }
  const show = () => { const h = hintPair(s.faces, links, s.gone, Math.random); if (h) { sfx('tap'); setHint(h); set({ ...s, picked: -1, helps: s.helps + 1 }) } }
  const mix = () => { sfx('shuffle'); setHint([]); fresh.current = true; const n = reshuffle(spots, links, s.faces, s.gone, Math.random); set({ ...s, ...n, picked: -1, past: [], helps: s.helps + 1 }) }
  const won = phase === 'solved', next = p.stage < STAGES ? { stage: p.stage + 1, name: LAYOUTS[p.stage]!.name } : undefined

  return <div className="mahjong">
    <BoardHeader title={`${p.stage}판 ${name}`} pause={won ? undefined : pause}><span>남은 패 <b>{left}</b></span><span>짝 <b>{pairs.length}</b></span></BoardHeader>
    <div className="felt" ref={box}>{size[0] > 0 && <div style={{ '--side': side(d, '#2f7a55') } as CSSProperties}>
      {spots.map((a, i) => !s.gone[i] && <Tile key={`${i}-${s.faces[i]}`} i={i} {...at(i)} z={a.z * 1000 + a.y * 20 + a.x + (s.picked === i ? 500 : 0)} w={w} h={h} path={pathOf(p.theme, s.faces[i]!)} name={nameOf(p.theme, s.faces[i]!)} tap={tap} delay={fresh.current ? a.z * 130 + (a.x + a.y) * 14 : 0}
        state={`${p.theme} ${a.z ? 'high' : ''} ${free[i] ? '' : 'shut'} ${s.picked === i ? 'picked' : ''} ${hint.includes(i) ? 'hint' : ''} ${shake === i ? 'shake' : ''} ${fresh.current ? 'fresh' : ''}`} />)}
      {fly.map(({ key, pair, f }) => { const [a, b] = pair.map(at) as [{ x: number; y: number }, { x: number; y: number }], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, gap = w * .52, order = a.x <= b.x ? [-1, 1] : [1, -1]
        return <div key={key} className="fly" aria-hidden="true">{[a, b].map((q, k) => <span key={k} className={`tile ${p.theme}`} style={{ left: q.x, top: q.y, width: w, height: h, '--dx': `${mx + order[k]! * gap - q.x}px`, '--dy': `${my - q.y}px` } as CSSProperties}><Picture path={pathOf(p.theme, f)} /></span>)}
          <Sparks x={mx + w / 2} y={my + h / 2} r={w * 1.3} /></div> })}
    </div>}
      {stuck && !fly.length && <div className="sheet" role="alertdialog" aria-label="맞출 짝이 없음"><h2>맞출 짝이 없어요</h2><p>남은 패를 섞으면 끝까지 할 수 있어요.</p><button className="primary" onClick={mix}>섞어서 이어 하기</button>{s.past.length > 0 && <button className="secondary" onClick={back}>한 수 되돌리기</button>}</div>}
      {won && !fly.length && <WonSheet id="G11" name={name} alone={!s.helps} next={next} mode={p.theme} />}
    </div>
    <div className="tools"><Tool icon="back" text="되돌리기" disabled={!s.past.length || won} onClick={back} /><Tool icon="hint" text="힌트" disabled={won || !pairs.length} onClick={show} /><Tool icon="mix" text="섞기" disabled={won || left < 4} onClick={mix} /></div>
  </div>
}
export const mahjongGame: GameDef<MahjongProblem, S> = {
  how: '같은 그림 두 장을 눌러 없애요. 밝은 패만 집을 수 있어요. 위에 다른 패가 없고, 왼쪽이나 오른쪽이 비어 있어야 해요.',
  board: { bg: 'mahjong', ...boardOf(LAYOUTS, '장'), tiers: [['쉬움', 1, 8], ['보통', 9, 16], ['어려움', 17, 24]] },
  make: (level, r, mode) => makeMahjong(level, r, mode === 'goods' ? 'goods' : 'classic'), start: begin, retry: begin,
  hint: () => '', solution: () => '', View,
}
