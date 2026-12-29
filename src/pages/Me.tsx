import { useState } from 'react'
import { useApp } from '../services/store'
import { database, today } from '../services/player'
import { clearAll, exportBackup, parseBackup, restoreBackup, summarize, type Backup, type Summary } from '../storage/backup'
import { hasKorean } from '../services/speech'
import { canBuzz } from '../services/touch'
import { dateText } from './Result'
import type { Settings } from '../types'

const OPTIONS: [keyof Pick<Settings, 'bigText' | 'music' | 'effects' | 'buzz' | 'call' | 'sound' | 'noTimeLimit' | 'fixLevel'>, string, string][] = [
  ['bigText', '더 큰 글씨', '글씨를 한 단계 키워요.'], ['music', '배경음악', '산책과 게임에 음악이 나와요.'],
  ['effects', '효과음', '마작, 타일 매치, 색 물 나누기에서 소리가 나요.'], ['buzz', '진동', '누를 때 짧게 떨려요. 휴대폰이 무음이면 안 떨릴 수 있어요.'],
  ['call', '청기백기 구령 소리', '구령을 목소리로 불러요.'], ['sound', '안내 읽어 주기', '게임 설명과 안내를 목소리로 읽어요.'],
  ['noTimeLimit', '시간 제한 없이 하기', '다 볼 때까지 기다려요.'], ['fixLevel', '쉬운 단계 고정', '단계가 저절로 바뀌지 않아요.']]
async function download(b: Backup) {
  const name = `두뇌산책_백업_${b.exportedAt.slice(0, 10)}.json`, file = new File([JSON.stringify(b)], name, { type: 'application/json' })
  const url = URL.createObjectURL(file), a = document.createElement('a')
  a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
const Card = ({ t, s }: { t: string; s: Summary }) => <div className="card"><b>{t}</b><p>{dateText(s.savedAt)} 기준<br />{s.km}km · {s.days}일 · 게임 {s.games}번</p></div>

export function Me() {
  const { settings, change, load, go } = useApp()
  const [ask, setAsk] = useState<{ now: Backup; next: Backup }>(), [note, setNote] = useState(''), [bad, setBad] = useState(''), [wipe, setWipe] = useState(false)
  if (!settings) return null
  const tell = (ok: string, err = '') => { setNote(ok); setBad(err) }
  const backup = async () => { try { await download(await exportBackup(await database, settings.userId)); tell('백업 파일을 만들었어요. 받은 파일을 안전한 곳에 보관하세요.') } catch { tell('', '백업 파일을 만들지 못했어요. 다시 해 주세요.') } }
  const read = async (f?: File) => { if (!f) return; try { const next = parseBackup(await f.text()); setAsk({ now: await exportBackup(await database, settings.userId), next }); tell('') } catch (e) { tell('', `${(e as Error).message} 지금 기록은 그대로 있어요.`) } }
  const restore = async () => { if (!ask) return; try { await download(ask.now); await restoreBackup(await database, ask.next); setAsk(undefined); await load(); tell('기록을 불러왔어요. 바꾸기 전 기록도 파일로 저장했어요.') } catch { tell('', '불러오지 못했어요. 지금 기록은 그대로 있어요.') } }
  return <main><h1>내 정보</h1>
    <div>{OPTIONS.filter(([k]) => k !== 'buzz' || canBuzz).map(([k, t, d]) => <div className="option" key={k}><div><b id={k}>{t}</b><p className="note">{(k === 'call' || k === 'sound') && !hasKorean() ? '이 기기에 한국어 음성이 없어 글로만 보여요.' : d}</p></div><button role="switch" aria-checked={settings[k]} aria-labelledby={k} onClick={() => change({ [k]: !settings[k] })}>{settings[k] ? '켜짐' : '꺼짐'}</button></div>)}</div>
    <h2>기록 보관</h2><p>기록은 이 기기의 현재 브라우저에 저장됩니다. 기기를 바꾸기 전에 기록을 백업하세요.</p>
    {note && <p className="gift" role="status">{note}</p>}{bad && <p className="error" role="alert">{bad}</p>}
    {ask ? <><Card t="지금 기록" s={summarize(ask.now)} /><Card t="불러올 기록" s={summarize(ask.next)} /><p><b>지금 기록을 불러올 기록으로 바꿔요.</b> 지금 기록은 먼저 파일로 저장해 드려요.</p><button className="primary" onClick={() => void restore()}>백업하고 바꾸기</button><button className="secondary" onClick={() => setAsk(undefined)}>취소</button></>
      : <><button className="secondary" onClick={() => void backup()}>기록 백업하기</button><label className="secondary file">백업 파일 불러오기<input type="file" accept=".json,application/json" onChange={e => { void read(e.target.files?.[0]); e.target.value = '' }} /></label></>}
    <h2>기록 초기화</h2>
    {wipe ? <><p className="error"><b>거리, 엽서, 설정이 모두 사라져요. 되돌릴 수 없어요.</b></p><button className="secondary danger" onClick={() => void database.then(clearAll).then(() => go('home'))}>모두 지우기</button><button className="primary" onClick={() => setWipe(false)}>지우지 않기</button></> : <button className="secondary" onClick={() => setWipe(true)}>기록 모두 지우기</button>}
    {import.meta.env.DEV && <><h2>개발용</h2><button className="secondary" onClick={() => { sessionStorage.setItem('bw-day', String(Number(sessionStorage.getItem('bw-day') ?? 0) + 1)); void load() }}>하루 넘기기 ({today()})</button></>}
    <p className="note">하루 두뇌산책 시제품 {__APP_VERSION__}</p></main>
}
