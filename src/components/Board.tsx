import { memo, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { PATHS } from '../services/assets'
import { useApp } from '../services/store'
import type { GameId } from '../types'
import type { Layout } from '../games/data/mahjong'
import { Picture, josa } from './ui'
/** 판을 골라 하는 게임(마작, 타일 매치)이 함께 쓰는 부품 */

/** 타일의 옆면. 윗부분은 상아색, 아랫부분은 base 색이다. */
export const side = (d: number, base: string) => [...Array.from({ length: d }, (_, i) => `${i + 1}px ${i + 1}px 0 ${i < d * .55 ? (i % 2 ? '#e6d6b2' : '#dccaa2') : base}`), `${d + 2}px ${d + 5}px 7px #0007`].join(',')
interface TileProps { i: number; x: number; y: number; z: number; w: number; h: number; path: string; name: string; state: string; delay?: number; tap?: (i: number) => void }
export const Tile = memo(function Tile({ i, x, y, z, w, h, path, name, state, delay = 0, tap }: TileProps) {
  return <button className={`tile ${state}`} data-i={i} style={{ left: x, top: y, width: w, height: h, zIndex: z, '--in': `${delay}ms` } as CSSProperties} onClick={() => tap?.(i)}
    aria-label={`${name}${state.includes('shut') ? ', 막힘' : ''}`} aria-pressed={state.includes('picked')}><Picture path={path} fallback={<b>{name}</b>} /></button>
})
const ICON = {
  tube: 'M7 3h7M8 3v13a2.500 2.500 0 0 0 5 0V3M8 11h5M19 7v6M16 10h6', again: 'M4 5v5h5M4.500 10A8 8 0 1 1 4 14',
  back: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', hint: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.7 10.7c.8.7 1.2 1.3 1.2 2.3h5c0-1 .4-1.6 1.2-2.3A6 6 0 0 0 12 3z',
  mix: 'M3 7h3c5 0 7 10 12 10h3M18 14l3 3-3 3M3 17h3c2 0 3.4-1.5 4.6-3.5M13.5 10.5C14.700 8.5 16 7 18 7h3M18 4l3 3-3 3', pull: 'M12 15V4M7.5 8.500 12 4l4.500 4.500M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
}
export const Tool = ({ icon, text, left, ...p }: { icon: keyof typeof ICON; text: string; left?: number; disabled?: boolean; onClick(): void }) => <button {...p}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON[icon]} /></svg>{text}{left !== undefined && <em aria-label={`${left}번 남음`}>{left}</em>}</button>
/** 요소의 안쪽 크기. 화면이 돌아가거나 주소창이 접히면 다시 잰다. */
export function useBox() {
  const box = useRef<HTMLDivElement>(null), [size, setSize] = useState<[number, number]>([0, 0])
  useLayoutEffect(() => {
    const el = box.current; if (!el) return
    const fit = () => setSize([el.clientWidth, el.clientHeight]); fit()
    const o = new ResizeObserver(fit); o.observe(el); return () => o.disconnect()
  }, [])
  return [box, size] as const
}
export const Sparks = ({ x, y, r }: { x: number; y: number; r: number }) => <>{Array.from({ length: 10 }, (_, k) => <i key={k} style={{ left: x, top: y, '--a': `${k * 36}deg`, '--r': `${r}px` } as CSSProperties} />)}</>
export function BoardHeader({ title, pause, children }: { title: string; pause?: () => void; children: ReactNode }) {
  const leave = useApp(a => a.leave)
  return <header className="playbar"><div><h1>{title}</h1><p className="count">{children}</p></div>{pause && <button onClick={pause}>일시정지</button>}<button onClick={() => void leave()}>나가기</button></header>
}
/** 다 풀었을 때의 안내 */
export function WonSheet({ id, name, alone, next, mode }: { id: GameId; name: string; alone: boolean; next?: { stage: number; name: string }; mode?: string }) {
  const { play, go } = useApp()
  return <div className="sheet won" role="dialog" aria-label="완성"><div className="confetti" aria-hidden="true">{Array.from({ length: 26 }, (_, k) => <i key={k} style={{ left: `${(k * 37) % 100}%`, '--c': ['#f6c85f', '#d8432f', '#2467c4', '#2c8a4b', '#f49ac1'][k % 5], '--d': `${(k * 53) % 700}ms`, '--s': `${1500 + (k * 71) % 900}ms` } as CSSProperties} />)}</div>
    <Picture path={PATHS.sandeul('happy')} /><h2>{josa(name, '을', '를')} 다 풀었어요!</h2><p>{alone ? '도움 없이 해냈어요. 대단해요!' : '끝까지 해냈어요.'}</p>
    {next && <button className="primary" onClick={() => void play('free', id, next.stage, mode)}>다음 판: {next.name}</button>}<button className="secondary" onClick={() => go('stages', id)}>판 고르기</button></div>
}
/** 판 모양의 작은 그림. 층이 높을수록 밝다. */
function LayoutThumb({ spots }: Layout) {
  const mx = Math.max(...spots.map(s => s.x)) + 2, my = Math.max(...spots.map(s => s.y)) + 2, mz = Math.max(3, ...spots.map(s => s.z)), x0 = 8 - mx / 2, y0 = 7 - my / 2
  return <svg viewBox="-.6 -.8 17.6 20" aria-hidden="true">{spots.map((s, i) => <rect key={i} x={x0 + s.x - s.z * .25} y={(y0 + s.y) * 1.25 - s.z * .25 + .6} width="1.8" height="2.28" rx=".35" fill={`hsl(44 ${38 + s.z / mz * 60}% ${68 + s.z / mz * 29}%)`} stroke="#4c5f4a" strokeWidth=".18" />)}</svg>
}
/** 타일을 쌓는 게임의 판 고르기 정보 */
export const boardOf = (layouts: Layout[], unit: string) => ({ names: layouts.map(l => l.name), note: (n: number) => `${layouts[n - 1]!.spots.length}${unit}`, Thumb: ({ n }: { n: number }) => <LayoutThumb {...layouts[n - 1]!} /> })
