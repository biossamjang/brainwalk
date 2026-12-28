import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { DailyPlan, LevelState, Result, Reward, RewardType, Session, Settings, Travel } from '../types'

export const DB_VERSION = 1
interface Schema extends DBSchema {
  dailyPlan: { key: [string, string]; value: DailyPlan }
  sessions: { key: string; value: Session; indexes: { byUser: string } }
  results: { key: [string, number]; value: Result; indexes: { byUser: string } }
  rewards: { key: [string, RewardType, string, string]; value: Reward; indexes: { byUserType: [string, RewardType] } }
  travel: { key: string; value: Travel }
  levels: { key: [string, string, string]; value: LevelState & { userId: string; gameId: string; gameMode: string } }
  settings: { key: string; value: Settings }
}
export type DB = IDBPDatabase<Schema>
export const openBrainwalk = (name = 'brainwalk'): Promise<DB> =>
  openDB<Schema>(name, DB_VERSION, {
    upgrade(db, from) {
      // 버전을 올릴 때는 아래에 from < 2 블록을 추가하고, 이미 배포한 블록은 고치지 않는다
      if (from < 1) {
        db.createObjectStore('dailyPlan', { keyPath: ['userId', 'day'] })
        db.createObjectStore('sessions', { keyPath: 'id' }).createIndex('byUser', 'userId')
        db.createObjectStore('results', { keyPath: ['sessionId', 'question'] }).createIndex('byUser', 'userId')
        db.createObjectStore('rewards', { keyPath: ['userId', 'type', 'period', 'target'] }).createIndex('byUserType', ['userId', 'type'])
        db.createObjectStore('travel', { keyPath: 'userId' })
        db.createObjectStore('levels', { keyPath: ['userId', 'gameId', 'gameMode'] })
        db.createObjectStore('settings', { keyPath: 'userId' })
      }
    },
  })
