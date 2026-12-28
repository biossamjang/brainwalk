import { useApp } from '../services/store'
import { PATHS } from '../services/assets'
import { Picture, josa } from '../components/ui'
import { gameOf } from '../games/catalog'
import { nameOf } from '../games/registry'
import { LEGS, REST_CARDS, SEASONS, restCardNo, seasonCards } from '../engine/travel'
import type { Reward } from '../types'

const cityNo = (id: string) => Number(id.slice(5))
export const cityName = (id: string) => LEGS.find(l => l[0] === id)![1]
export const dateText = (at: number) => new Date(at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' })
export interface Card { key: string; path: string; spare?: string; name: string; at: number; note: string }
export const cityCard = (r: Reward): Card => ({ key: r.period + r.target, path: PATHS.postcard(cityNo(r.target)), spare: PATHS.city(cityNo(r.target)), name: r.target === 'city_01' ? '서울 완주' : cityName(r.target), at: r.at, note: `기념품: ${r.item}` })
/** 주 7일 참여로 받은 계절 엽서. 같은 그림을 다시 받으면 한 장에 횟수로 보여 준다. */
export function specialCards(rewards: Reward[]): (Card & { periods: string[] })[] {
  const got = rewards.filter(r => r.type === 'weekDays' && r.target === 'days7'), no = seasonCards(got.map(r => r.period))
  return [1, 2, 3, 4].flatMap(n => {
    const mine = got.filter(r => no.get(r.period) === n).sort((a, b) => a.at - b.at)
    return mine.length ? [{ key: `special${n}`, path: PATHS.special(n), name: `${SEASONS[n - 1]} 산책길`, at: mine.at(-1)!.at, note: mine.length > 1 ? `주 7일 참여 ${mine.length}번` : '주 7일 참여 선물', periods: mine.map(r => r.period) }] : []
  })
}
/** 휴게소 세 곳마다 받는 그림 카드 */
export const restCards = (rewards: Reward[]): Card[] => rewards.filter(r => r.type === 'rest' && restCardNo(r.target)).sort((a, b) => restCardNo(a.target) - restCardNo(b.target))
  .map(r => { const n = restCardNo(r.target); return { key: r.period + r.target, path: PATHS.rest(n), name: `${REST_CARDS[n - 1]} 쉼터`, at: r.at, note: '휴게소 그림 카드' } })
/** 엽서 그림이 없으면 도시 그림을, 그것도 없으면 이름과 받은 날만 보인다 */
export const CardPicture = ({ card: c, alt }: { card: Card; alt?: string }) => <Picture path={c.path} alt={alt} fallback={c.spare && <Picture path={c.spare} alt={alt} />} />
export function Postcard({ card: c }: { card: Card }) {
  return <figure className="postcard"><CardPicture card={c} alt={`${c.name} 엽서`} /><figcaption><b>{c.name}</b><span>{dateText(c.at)}</span><span>{c.note}</span></figcaption></figure>
}
const LABEL: Partial<Record<Reward['type'], string>> = { visit: '오늘 첫 방문', game: '게임 완료', allFive: '다섯 게임 완주', weekDays: '이번 주 5일 참여' }
export function Result() {
  const { outcome: o, games = [], done = [], rewards = [], walk, go, play, busy } = useApp()
  if (!o) return null
  const free = o.session.mode !== 'day', next = games.find(g => !done.includes(g)), name = nameOf(o.session.gameId, o.session.gameMode)
  const km = o.rewards.filter(r => r.km), cities = o.rewards.filter(r => r.type === 'city'), rests = o.rewards.filter(r => r.type === 'rest'), extra = o.rewards.filter(r => r.target === 'days3')
  const week7 = o.rewards.find(r => r.target === 'days7'), special = week7 && specialCards(rewards).find(c => c.periods.includes(week7.period))
  return <main>
    <div className="guide good"><Picture path={PATHS.sandeul('happy')} /><p><b>{name}{free ? '을 마쳤어요' : ' 완주!'}</b></p></div>
    {free ? <p>자유 게임은 거리와 난이도에 영향을 주지 않아요.</p> : <>
      {km.length > 0 ? <ul className="earned">{km.map(r => <li key={r.type + r.target}><span>{LABEL[r.type]}</span><b>+{r.km}km</b></li>)}<li className="total"><span>지금까지 걸은 거리</span><b>{o.km}km</b></li></ul> : <p>오늘 이미 받은 거리예요. 기록은 그대로 남아 있어요.</p>}
      {cities.map(r => <section key={r.target}><h2>{r.target === 'city_01' ? '서울로 돌아왔어요! 1,200km를 모두 걸었어요.' : `${cityName(r.target)}에 도착했어요!`}</h2><Postcard card={cityCard(r)} /></section>)}
      {special && <section><h2>이번 주 7일을 모두 걸었어요!</h2><Postcard card={{ ...special, at: week7.at }} /></section>}
      {rests.map(r => <p key={r.target} className="gift">휴게소에서 {josa(r.item, '을', '를')} 받았어요.</p>)}
      {restCards(rests).map(c => <section key={c.key}><h2>휴게소 그림 카드를 받았어요!</h2><Postcard card={c} /></section>)}
      {o.rewards.some(r => r.type === 'weekVariety') && <p className="gift">이번 주에 서로 다른 게임 7종을 했어요! 카드 짝 맞추기에 새 카드 무늬가 생겼어요.</p>}
      {extra.map(r => <p key={r.target} className="gift">이번 주 {r.target.slice(4)}일 참여! {josa(r.item, '을', '를')} 받았어요.</p>)}
    </>}
    {free ? <><button className="primary" disabled={busy} onClick={() => void play('free', o.session.gameId, o.session.run.level, o.session.gameMode)}>한 번 더</button><button className="secondary" onClick={() => go('free')}>다른 게임 고르기</button></>
      : next ? <><button className="primary" disabled={busy} onClick={() => void walk()}>다음 게임: {gameOf(next).name}</button><button className="secondary" onClick={() => go('home')}>쉬었다 하기</button></>
        : <><p><b>오늘 다섯 게임을 모두 마쳤어요.</b> 내일 새 산책이 열려요.</p><button className="primary" onClick={() => go('map')}>여행 지도 보기</button></>}
  </main>
}
