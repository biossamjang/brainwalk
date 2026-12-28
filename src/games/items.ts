/** ASSET_SPEC에 준비된 상품만 넣는다. 상품을 늘리면 장보기의 다음 단계가 자동으로 열린다. */
export const ITEMS = { apple: '사과', pear: '배', milk: '우유', tofu: '두부', onion: '양파', potato: '감자',
  carrot: '당근', banana: '바나나', grapes: '포도', broccoli: '브로콜리', fish: '생선', bread: '빵',
  strawberry: '딸기', corn: '옥수수', eggplant: '가지', watermelon: '수박',
  mushroom: '버섯', cheese: '치즈', shrimp: '새우', egg: '달걀' } as const
export type ItemId = keyof typeof ITEMS
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[]
