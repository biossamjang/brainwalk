import { useApp } from '../services/store'
import { PATHS } from '../services/assets'
import { Picture } from '../components/ui'
import { LEGS, REWARD_LIMIT_KM, position } from '../engine/travel'
import { Postcard } from './Result'
export function TravelMap() {
  const { km = 0, rewards = [] } = useApp(), at = position(km)
  const cards = rewards.filter(r => r.type === 'city').sort((a, b) => a.at - b.at), snacks = rewards.filter(r => r.type === 'rest')
  const count = (f: (r: (typeof rewards)[number]) => boolean) => rewards.filter(f).length
  const gifts = ([['주 3일 도장', count(r => r.target === 'days3')], ['주 7일 특별 엽서', count(r => r.target === 'days7')], ['카드 무늬', count(r => r.type === 'weekVariety')]] as [string, number][]).filter(g => g[1])
  let sum = 0
  const stops = LEGS.map(([id, name, leg]) => ({ id, name, at: (sum += leg) })).filter(s => s.at <= REWARD_LIMIT_KM)
  return <main><h1>여행 지도</h1><p><b>{km}km</b> 걸었어요. {at.to}까지 {at.left}km 남았어요.</p>
    <ol className="route"><li className="hit"><Picture path={PATHS.city(1)} fallback={<i />} /><b>서울</b><span>출발</span></li>{stops.map(s => <li key={s.id} className={km >= s.at ? 'hit' : ''}><Picture path={PATHS.city(Number(s.id.slice(5)))} fallback={<i />} /><b>{s.name}</b><span>{km >= s.at ? '도착' : `${s.at - km}km 남음`}</span></li>)}</ol>
    {km >= REWARD_LIMIT_KM && <p className="gift">시제품은 대전까지예요. 이후에 걷는 거리도 모두 쌓아 두었다가 다음 도시가 열리면 이어서 써요.</p>}
    <h2>추억 앨범</h2>{cards.length ? <div className="album">{cards.map(r => <Postcard key={r.target} reward={r} />)}</div> : <p>수원에 도착하면 첫 엽서를 받아요.</p>}
    {snacks.length > 0 && <p>휴게소에서 받은 간식: {snacks.map(r => r.item).join(', ')}</p>}
    {gifts.length > 0 && <p>주간 선물: {gifts.map(([t, n]) => `${t} ${n}개`).join(', ')}</p>}</main>
}
