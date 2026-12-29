import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { assetUrl } from '../services/assets'

/** 그림이 없으면 fallback을 보여 준다. 그림이 없어도 모든 기능이 동작해야 한다. */
export function Picture({ path, alt = '', className = '', fallback = null }: { path: string; alt?: string; className?: string; fallback?: ReactNode }) {
  const [broken, setBroken] = useState('')
  if (broken === path) return <>{fallback}</>
  return <img className={className} src={assetUrl(path)} alt={alt} draggable={false} onError={() => setBroken(path)} />
}
/** 남은 시간 막대. 멈추면 그 자리에서 기다린다. */
export function Countdown({ ms, running, onDone, id }: { ms: number; running: boolean; onDone(): void; id: string }) {
  const left = useRef(ms), done = useRef(onDone), bar = useRef<HTMLElement>(null)
  done.current = onDone
  useEffect(() => { left.current = ms }, [id, ms])
  useEffect(() => {
    if (!running) return
    let last = performance.now()
    const t = setInterval(() => {
      const now = performance.now()
      left.current -= now - last; last = now
      if (bar.current) bar.current.style.width = `${Math.max(0, (left.current / ms) * 100)}%`
      if (left.current <= 0) { clearInterval(t); done.current() }
    }, 100)
    return () => clearInterval(t)
  }, [running, id, ms])
  return <div className="bar" aria-hidden="true"><i ref={bar} style={{ width: `${(left.current / ms) * 100}%` }} /></div>
}
export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`
/** 앞말의 받침에 맞는 조사 */
export const josa = (w: string, withBatchim: string, without: string) => {
  const c = w.charCodeAt(w.length - 1) - 0xac00
  return w + (c >= 0 && c < 11172 && c % 28 ? withBatchim : without)
}
/** 줄 수를 CSS에 알린다. 남은 높이를 줄마다 고르게 나누는 데 쓴다. */
export const rows = (n: number) => ({ '--rows': Math.ceil(n) }) as CSSProperties
