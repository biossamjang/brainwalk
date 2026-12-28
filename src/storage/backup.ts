import type { DB } from './db'
import { DB_VERSION } from './db'

const STORES = ['dailyPlan', 'sessions', 'results', 'rewards', 'travel', 'levels', 'settings'] as const
type Store = (typeof STORES)[number]
export interface Backup { format: 'brainwalk-backup'; version: number; exportedAt: string; userId: string; data: Record<Store, Record<string, unknown>[]> }
export interface Summary { savedAt: number; km: number; days: number; games: number }

export async function exportBackup(db: DB, userId: string): Promise<Backup> {
  const tx = db.transaction(STORES, 'readonly'), data = {} as Backup['data']
  for (const s of STORES) data[s] = (await tx.objectStore(s).getAll()) as unknown as Record<string, unknown>[]
  await tx.done
  return { format: 'brainwalk-backup', version: DB_VERSION, exportedAt: new Date().toISOString(), userId, data }
}

/** 각 저장소의 키가 되는 항목. 하나라도 없으면 복원하지 않는다. */
const KEYS: Record<Store, [string, 'string' | 'number'][]> = {
  dailyPlan: [['userId', 'string'], ['day', 'string']], sessions: [['id', 'string'], ['userId', 'string'], ['gameId', 'string']],
  results: [['sessionId', 'string'], ['question', 'number'], ['userId', 'string']],
  rewards: [['userId', 'string'], ['type', 'string'], ['period', 'string'], ['target', 'string'], ['km', 'number'], ['at', 'number']],
  travel: [['userId', 'string'], ['round', 'number'], ['km', 'number']], levels: [['userId', 'string'], ['gameId', 'string'], ['gameMode', 'string'], ['level', 'number']],
  settings: [['userId', 'string']],
}
/** 문제가 있으면 이용자에게 보여 줄 이유를 던진다. */
export function parseBackup(text: string): Backup {
  let b: Backup
  try { b = JSON.parse(text) as Backup } catch { throw new Error('백업 파일이 아니거나 내용이 깨졌어요.') }
  if (b?.format !== 'brainwalk-backup' || typeof b.userId !== 'string' || !b.data) throw new Error('하루 두뇌산책의 백업 파일이 아니에요.')
  if (!(b.version >= 1 && b.version <= DB_VERSION)) throw new Error('더 새로운 버전에서 만든 파일이에요. 앱을 새로 고친 뒤 다시 해 주세요.')
  for (const s of STORES) {
    const rows = b.data[s]
    if (!Array.isArray(rows)) throw new Error('백업 파일에 빠진 내용이 있어요.')
    for (const r of rows) for (const [k, t] of KEYS[s]) if (typeof r?.[k] !== t || r.userId !== b.userId) throw new Error('백업 파일의 내용이 올바르지 않아요.')
  }
  const sum = b.data.rewards.reduce((a, r) => a + (r.km as number), 0)
  if (b.data.settings.length !== 1 || b.data.travel.length > 1 || sum !== ((b.data.travel[0]?.km as number) ?? 0)) throw new Error('백업 파일의 거리 기록이 서로 맞지 않아요.')
  return b
}
export function summarize(b: Backup): Summary {
  const games = b.data.rewards.filter(r => r.type === 'game')
  return { savedAt: Date.parse(b.exportedAt), km: (b.data.travel[0]?.km as number) ?? 0, days: new Set(games.map(r => r.period)).size, games: games.length }
}
/** 지우고 넣는 일을 한 트랜잭션에서 한다. 실패하면 기존 기록이 그대로 남는다. */
export async function restoreBackup(db: DB, b: Backup): Promise<void> {
  const tx = db.transaction(STORES, 'readwrite')
  try {
    for (const s of STORES) {
      await tx.objectStore(s).clear()
      for (const r of b.data[s]) await tx.objectStore(s).put(r as never)
    }
    await tx.done
  } catch (e) { try { tx.abort() } catch { /* 이미 취소됨 */ } await tx.done.catch(() => {}); throw e }
}
export async function clearAll(db: DB): Promise<void> {
  const tx = db.transaction(STORES, 'readwrite')
  for (const s of STORES) await tx.objectStore(s).clear()
  await tx.done
}
