import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { FACES, LAYOUTS } from '../data/mahjong'
import { ITEMS, ITEM_IDS } from '../items'
import { STAGES, hintPair, isFree, linksOf, makeMahjong, pairsOf, reshuffle, type MahjongProblem, type Theme } from '../mahjong'
import { PATHS } from '../../services/assets'
import { Picture, josa } from '../../components/ui'
import { sfx } from '../../services/sfx'
import { useApp } from '../../services/store'
import type { GameDef, ViewProps } from '../registry'

interface S { faces: number[]; gone: boolean[]; past: [number, number][]; picked: number; helps: number }
const begin = (p: MahjongProblem): S => ({ faces: p.faces, gone: p.faces.map(() => false), past: [], picked: -1, helps: 0 })
const nameOf = (t: Theme, f: number) => (t === 'goods' ? ITEMS[ITEM_IDS[f]!] : FACES[f]!.name)
const pathOf = (t: Theme, f: number) => (t === 'goods' ? PATHS.item(ITEM_IDS[f]!) : PATHS.tile(FACES[f]!.id))
/** 패의 옆면. 윗부분은 상아색, 아랫부분은 대나무색이다. */
const side = (d: number) => [...Array.from({ length: d }, (_, i) => `${i + 1}px ${i + 1}px 0 ${i < d * .55 ? (i % 2 ? '#e6d6b2' : '#dccaa2') : '#2f7a55'}`), `${d + 2}px ${d + 5}px 7px #0007`].join(',')

const Tile = memo(function Tile({ x, y, z, w, h, f, theme, state, delay, tap, i }: { x: number; y: number; z: number; w: number; h: number; f: number; theme: Theme; state: string; delay: number; tap?: (i: number) => void; i: number }) {
  const style = { left: x, top: y, width: w, height: h, zIndex: z, '--in': `${delay}ms` } as CSSProperties
  return <button className={`tile ${theme} ${state}`} style={style} onClick={() => tap?.(i)} aria-label={`${nameOf(theme, f)}${state.includes('shut') ? ', 막힘' : ''}`} aria-pressed={state.includes('picked')}><Picture path={pathOf(theme, f)} fallback={<b>{nameOf(theme, f)}</b>} /></button>
})
const ICON = { back: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', hint: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.700 10.700c.8.700 1.200 1.300 1.200 2.300h5c0-1 .4-1.600 1.200-2.300A6 6 0 0 0 12 3z', mix: 'M3 7h3c5 0 7 10 12 10h3M18 14l3 3-3 3M3 17h3c2 0 3.400-1.500 4.600-3.500M13.500 10.500C14.700 8.500 16 7 18 7h3M18 4l3 3-3 3' }
const Tool = ({ icon, text, ...p }: { icon: keyof typeof ICON; text: string; disabled?: boolean; onClick(): void }) => <button {...p}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON[icon]} /></svg>{text}</button>

function View({ problem: p, state: s, phase, paused, set, submit, pause }: ViewProps<MahjongProblem, S>) {
  const { spots, name } = LAYOUTS[p.stage - 1]!, links = useMemo(() => linksOf(spots), [spots])
  const box = useRef<HTMLDivElement>(null), [size, setSize] = useState<[number, number]>([0, 0])
  const [hint, setHint] = useState<number[]>([]), [shake, setShake] = useState(-1), [fly, setFly] = useState<{ key: number; pair: [number, number]; f: number }[]>([])
  const count = useRef(0), fresh = useRef(s.past.length === 0 && s.helps === 0), { play, go, leave } = useApp()
  useLayoutEffect(() => {
    const el = box.current; if (!el) return
    const fit = () => setSize([el.clientWidth, el.clientHeight]); fit()
    const o = new ResizeObserver(fit); o.observe(el); return () => o.disconnect()
  }, [])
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
  const won = phase === 'solved', next = p.stage < STAGES ? p.stage + 1 : undefined

  return <div className="mahjong">
    <header className="playbar"><div><h1>{p.stage}판 {name}</h1><p className="count"><span>남은 패 <b>{left}</b></span><span>짝 <b>{pairs.length}</b></span></p></div>{!won && <button onClick={pause}>일시정지</button>}<button onClick={() => void leave()}>나가기</button></header>
    <div className="felt" ref={box}>{size[0] > 0 && <div style={{ '--side': side(d) } as CSSProperties}>
      {spots.map((a, i) => !s.gone[i] && <Tile key={`${i}-${s.faces[i]}`} i={i} {...at(i)} z={a.z * 1000 + a.y * 20 + a.x + (s.picked === i ? 500 : 0)} w={w} h={h} f={s.faces[i]!} theme={p.theme} tap={tap} delay={fresh.current ? a.z * 130 + (a.x + a.y) * 14 : -1}
        state={`${a.z ? 'high' : ''} ${free[i] ? '' : 'shut'} ${s.picked === i ? 'picked' : ''} ${hint.includes(i) ? 'hint' : ''} ${shake === i ? 'shake' : ''} ${fresh.current ? 'fresh' : ''}`} />)}
      {fly.map(({ key, pair, f }) => { const [a, b] = pair.map(at) as [{ x: number; y: number }, { x: number; y: number }], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, gap = w * .52, order = a.x <= b.x ? [-1, 1] : [1, -1]
        return <div key={key} className="fly" aria-hidden="true">{[a, b].map((q, k) => <span key={k} className={`tile ${p.theme}`} style={{ left: q.x, top: q.y, width: w, height: h, '--dx': `${mx + order[k]! * gap - q.x}px`, '--dy': `${my - q.y}px` } as CSSProperties}><Picture path={pathOf(p.theme, f)} /></span>)}
          {Array.from({ length: 10 }, (_, k) => <i key={k} style={{ left: mx + w / 2, top: my + h / 2, '--a': `${k * 36}deg`, '--r': `${w * 1.3}px` } as CSSProperties} />)}</div> })}
    </div>}
      {stuck && !fly.length && <div className="sheet" role="alertdialog" aria-label="맞출 짝이 없음"><h2>맞출 짝이 없어요</h2><p>남은 패를 섞으면 끝까지 할 수 있어요.</p><button className="primary" onClick={mix}>섞어서 이어 하기</button>{s.past.length > 0 && <button className="secondary" onClick={back}>한 수 되돌리기</button>}</div>}
      {won && !fly.length && <div className="sheet won" role="dialog" aria-label="완성"><div className="confetti" aria-hidden="true">{Array.from({ length: 26 }, (_, k) => <i key={k} style={{ left: `${(k * 37) % 100}%`, '--c': ['#f6c85f', '#d8432f', '#2467c4', '#2c8a4b', '#f49ac1'][k % 5], '--d': `${(k * 53) % 700}ms`, '--s': `${1500 + (k * 71) % 900}ms` } as CSSProperties} />)}</div>
        <Picture path={PATHS.sandeul('happy')} /><h2>{josa(name, '을', '를')} 다 풀었어요!</h2><p>{s.helps ? '끝까지 해냈어요.' : '도움 없이 해냈어요. 대단해요!'}</p>
        {next && <button className="primary" onClick={() => void play('free', 'G11', next, p.theme)}>다음 판: {LAYOUTS[next - 1]!.name}</button>}<button className="secondary" onClick={() => go('stages')}>판 고르기</button></div>}
    </div>
    <div className="tools"><Tool icon="back" text="되돌리기" disabled={!s.past.length || won} onClick={back} /><Tool icon="hint" text="힌트" disabled={won || !pairs.length} onClick={show} /><Tool icon="mix" text="섞기" disabled={won || left < 4} onClick={mix} /></div>
  </div>
}
export const mahjongGame: GameDef<MahjongProblem, S> = {
  how: '같은 그림 두 장을 눌러 없애요. 밝은 패만 집을 수 있어요. 위에 다른 패가 없고, 왼쪽이나 오른쪽이 비어 있어야 해요.',
  stages: STAGES, make: (level, r, mode) => makeMahjong(level, r, mode === 'goods' ? 'goods' : 'classic'), start: begin, retry: begin,
  hint: () => '', solution: () => '', View,
}
