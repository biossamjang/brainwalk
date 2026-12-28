import { useApp } from '../services/store'
import { PATHS } from '../services/assets'
import { Picture, josa } from '../components/ui'
import { gameOf } from '../games/catalog'
import { nameOf } from '../games/registry'
import { LEGS } from '../engine/travel'
import type { Reward } from '../types'

const cityNo = (id: string) => Number(id.slice(5))
export const cityName = (id: string) => LEGS.find(l => l[0] === id)![1]
export const dateText = (at: number) => new Date(at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' })
/** 그림이 없으면 도시 이름과 도착일만 보인다 */
export function Postcard({ reward: r }: { reward: Reward }) {
  return <figure className="postcard"><Picture path={PATHS.postcard(cityNo(r.target))} alt={`${cityName(r.target)} 엽서`} /><figcaption><b>{cityName(r.target)}</b><span>{dateText(r.at)}</span><span>기념품: {r.item}</span></figcaption></figure>
}
const LABEL: Partial<Record<Reward['type'], string>> = { visit: '오늘 첫 방문', game: '게임 완료', allFive: '다섯 게임 완주', weekDays: '이번 주 5일 참여' }
export function Result() {
  const { outcome: o, games = [], done = [], walk, go, play, busy } = useApp()
  if (!o) return null
  const free = o.session.mode !== 'day', next = games.find(g => !done.includes(g)), name = nameOf(o.session.gameId, o.session.gameMode)
  const km = o.rewards.filter(r => r.km), cities = o.rewards.filter(r => r.type === 'city'), rests = o.rewards.filter(r => r.type === 'rest'), extra = o.rewards.filter(r => r.type === 'weekDays' && r.item)
  return <main>
    <div className="guide good"><Picture path={PATHS.sandeul('happy')} /><p><b>{name}{free ? '을 마쳤어요' : ' 완주!'}</b></p></div>
    {free ? <p>자유 게임은 거리와 난이도에 영향을 주지 않아요.</p> : <>
      {km.length > 0 ? <ul className="earned">{km.map(r => <li key={r.type + r.target}><span>{LABEL[r.type]}</span><b>+{r.km}km</b></li>)}<li className="total"><span>지금까지 걸은 거리</span><b>{o.km}km</b></li></ul> : <p>오늘 이미 받은 거리예요. 기록은 그대로 남아 있어요.</p>}
      {cities.map(r => <section key={r.target}><h2>{cityName(r.target)}에 도착했어요!</h2><Postcard reward={r} /></section>)}
      {rests.map(r => <p key={r.target} className="gift">휴게소에서 {josa(r.item, '을', '를')} 받았어요.</p>)}
      {o.rewards.some(r => r.type === 'weekVariety') && <p className="gift">이번 주에 서로 다른 게임 7종을 했어요! 카드 짝 맞추기에 새 카드 무늬가 생겼어요.</p>}
      {extra.map(r => <p key={r.target} className="gift">이번 주 {r.target.slice(4)}일 참여! {josa(r.item, '을', '를')} 받았어요.</p>)}
    </>}
    {free ? <><button className="primary" disabled={busy} onClick={() => void play('free', o.session.gameId, o.session.run.level, o.session.gameMode)}>한 번 더</button><button className="secondary" onClick={() => go('free')}>다른 게임 고르기</button></>
      : next ? <><button className="primary" disabled={busy} onClick={() => void walk()}>다음 게임: {gameOf(next).name}</button><button className="secondary" onClick={() => go('home')}>쉬었다 하기</button></>
        : <><p><b>오늘 다섯 게임을 모두 마쳤어요.</b> 내일 새 산책이 열려요.</p><button className="primary" onClick={() => go('map')}>여행 지도 보기</button></>}
  </main>
}
