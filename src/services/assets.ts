import { FACES } from '../games/data/mahjong'
import { ITEMS, type ItemId } from '../games/items'
/** 이미지 경로는 이 파일에만 둔다. docs/ASSET_SPEC.md의 표와 같아야 한다. */
export const assetUrl = (path: string) => `${import.meta.env.BASE_URL}assets/${path}`
const two = (n: number) => String(n).padStart(2, '0')
export const PATHS = {
  home: 'backgrounds/bg_home.webp',
  /** 판을 골라 하는 게임의 배경. 없으면 CSS 바탕색만 보인다. */
  board: (name: 'market' | 'mahjong' | 'cards' | 'water') => `backgrounds/bg_${name}.webp`,
  sandeul: (mood: 'default' | 'happy' | 'cheer') => `characters/sandeul_${mood}.webp`,
  game: (id: string) => `icons/game_${id.slice(1)}.webp`,
  menu: (name: 'home' | 'games' | 'map' | 'stats' | 'settings') => `icons/${name}.svg`,
  item: (id: ItemId) => `items/${id}.webp`,
  tile: (id: string) => `tiles/${id}.webp`,
  city: (n: number) => `cities/city_${two(n)}.webp`,
  postcard: (n: number) => `postcards/postcard_${two(n)}.webp`,
  special: (n: number) => `postcards/special_${two(n)}.webp`,
  rest: (n: number) => `postcards/rest_${two(n)}.webp`,
}
/** 앱에 필요한 전체 목록과 규격. npm run assets와 시험에서 쓴다. */
export const REQUIRED: [path: string, width: number, height: number][] = [
  [PATHS.home, 1080, 1920], [PATHS.board('market'), 1080, 1920], [PATHS.board('mahjong'), 1080, 1920], [PATHS.board('cards'), 1080, 1920], [PATHS.board('water'), 1080, 1920],
  ...(['default', 'happy', 'cheer'] as const).map(m => [PATHS.sandeul(m), 768, 768] as [string, number, number]),
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map(n => [PATHS.game(`G${two(n)}`), 512, 512] as [string, number, number]),
  ...(['home', 'games', 'map', 'stats', 'settings'] as const).map(m => [PATHS.menu(m), 24, 24] as [string, number, number]),
  ...(Object.keys(ITEMS) as ItemId[]).map(i => [PATHS.item(i), 256, 256] as [string, number, number]),
  ...Array.from({ length: 15 }, (_, i) => i + 1).map(n => [PATHS.city(n), 1280, 720] as [string, number, number]),
  ...Array.from({ length: 15 }, (_, i) => i + 1).map(n => [PATHS.postcard(n), 1200, 800] as [string, number, number]),
  ...Array.from({ length: 10 }, (_, i) => i + 1).map(n => [PATHS.rest(n), 1200, 800] as [string, number, number]),
  ...[1, 2, 3, 4].map(n => [PATHS.special(n), 1200, 800] as [string, number, number]),
  ...FACES.map(f => [PATHS.tile(f.id), 240, 300] as [string, number, number]),
  ['icons/app_192.png', 192, 192], ['icons/app_512.png', 512, 512],
]
/** docs/ASSET_REQUEST.md에 요청한 그림. 아직 없어도 되고, 들어오면 규격을 검사한다. 앱에서 쓰기 시작하면 REQUIRED로 옮긴다. */
export const REQUESTED: [path: string, width: number, height: number][] = [
]
