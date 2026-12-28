import { useState } from 'react'
import { useApp } from '../services/store'
import { PATHS } from '../services/assets'
import { Picture } from '../components/ui'
import { LEGS, REST_CARDS, TOTAL_KM, position } from '../engine/travel'
import { CardPicture, Postcard, cityCard, restCards, specialCards, type Card } from './Result'

const CITIES = LEGS.reduce<{ id: string; name: string; at: number }[]>((a, [id, name, leg]) => [...a, { id, name: id === 'city_01' ? '서울 완주' : name, at: (a.at(-1)?.at ?? 0) + leg }], [{ id: 'city_01', name: '서울', at: 0 }])
/** 고른 엽서 한 장은 크게, 나머지는 작은 그림으로 보여 준다 */
function Album({ title, total, cards, empty }: { title: string; total: number; cards: Card[]; empty: string }) {
  const [key, setKey] = useState(''), big = cards.find(c => c.key === key) ?? cards.reduce<Card | undefined>((a, c) => (!a || c.at >= a.at ? c : a), undefined)
  return <section><h2>{title} {cards.length}/{total}</h2>
    {!big ? <p>{empty}</p> : <><Postcard key={big.key} card={big} />
      {cards.length > 1 && <div className="thumbs">{cards.map(c => <button key={c.key} aria-pressed={c === big} onClick={() => setKey(c.key)}><CardPicture card={c} /><span>{c.name}</span></button>)}</div>}</>}
  </section>
}
export function TravelMap() {
  const { km = 0, rewards = [] } = useApp(), at = position(km), [all, setAll] = useState(false)
  const cards = rewards.filter(r => r.type === 'city').sort((a, b) => a.at - b.at || a.target.localeCompare(b.target)).map(cityCard), snacks = rewards.filter(r => r.type === 'rest')
  // 한 번에 여러 도시를 지나면 받은 시각이 같을 수 있어 여행 순서로 다시 놓는다
  const order = (c: Card) => CITIES.findIndex((s, i) => i > 0 && c.key.endsWith(s.id))
  cards.sort((a, b) => order(a) - order(b))
  const count = (f: (r: (typeof rewards)[number]) => boolean) => rewards.filter(f).length
  const gifts = ([['주 3일 도장', count(r => r.target === 'days3')], ['카드 무늬', count(r => r.type === 'weekVariety')]] as [string, number][]).filter(g => g[1])
  // 평소에는 지금 있는 곳과 다음 세 도시만 보여 준다
  const here = CITIES.findLastIndex(s => km >= s.at), shown = all ? CITIES : CITIES.slice(here, here + 4)
  const bag = new Map<string, number>(); for (const r of snacks) bag.set(r.item, (bag.get(r.item) ?? 0) + 1)
  return <main><h1>여행 지도</h1><p>{at.finished ? <><b>{TOTAL_KM.toLocaleString('ko-KR')}km 완주!</b> 모두 {km.toLocaleString('ko-KR')}km 걸었어요.</> : <><b>{km.toLocaleString('ko-KR')}km</b> 걸었어요. {at.to}까지 {at.left}km 남았어요.</>}</p>
    <ol className="route">{shown.map(s => { const i = CITIES.indexOf(s); return <li key={i} className={km >= s.at ? 'hit' : ''} aria-current={i === here ? 'step' : undefined}><Picture path={PATHS.city(Number(s.id.slice(5)))} fallback={<i />} /><b>{s.name}</b><span>{i === here ? '지금 여기' : km >= s.at ? (i ? '도착' : '출발') : `${s.at - km}km 남음`}</span></li> })}</ol>
    <button className="secondary" aria-expanded={all} onClick={() => setAll(!all)}>{all ? '가까운 도시만 보기' : '여행길 모두 보기'}</button>
    <Album title="추억 앨범" total={LEGS.length} cards={cards} empty="수원에 도착하면 첫 엽서를 받아요." />
    <Album title="계절 엽서" total={4} cards={specialCards(rewards)} empty="한 주에 7일을 모두 걸으면 계절 엽서를 받아요. 쉬어도 거리는 줄지 않아요." />
    <Album title="휴게소 그림" total={REST_CARDS.length} cards={restCards(rewards)} empty="휴게소 세 곳을 지날 때마다 한 장씩 받아요." />
    {snacks.length > 0 && <p>휴게소에서 받은 간식: {[...bag].map(([t, n]) => (n > 1 ? `${t} ${n}개` : t)).join(', ')}</p>}
    {gifts.length > 0 && <p>주간 선물: {gifts.map(([t, n]) => `${t} ${n}개`).join(', ')}</p>}</main>
}
