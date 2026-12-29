/**
 * 누르는 느낌: 게임 조각은 손가락을 뗄 때가 아니라 닿는 순간 반응하고, 누를 때마다 짧게 진동한다.
 * 진동은 안드로이드에서만 된다. 아이폰은 웹 앱의 진동을 지원하지 않는다.
 */
type Feel = 'tap' | 'soft' | 'match' | 'blocked' | 'win'
const FEEL: Record<Feel, number | number[]> = { tap: 18, soft: 10, match: [25, 45, 40], blocked: [12, 45, 12], win: [40, 60, 40, 60, 120] }
let on = true
export const canBuzz = typeof navigator !== 'undefined' && 'vibrate' in navigator
export const setBuzz = (v: boolean) => { on = v }
export function buzz(f: Feel) { if (on && canBuzz) try { navigator.vibrate(FEEL[f]) } catch { /* 진동할 수 없어도 게임은 이어진다 */ } }

/** 화면을 밀 일이 없는 자리의 조각 */
const NOW = '.felt .tile, .shelfrow .tile, .tube, .flags button'
/** 화면이 길어 밀어야 할 때는 잘못 눌리지 않게 손을 뗄 때 반응하는 조각 */
const FITS = '.pads button, .keys button, .cards button, .board button, .shelf:not(.final) button, .tiles button, .cash button'
const fits = () => document.documentElement.scrollHeight <= innerHeight + 2

export function openTouch() {
  let down = false, until = 0
  document.addEventListener('pointerdown', e => {
    const b = e.target instanceof Element && e.pointerType !== 'mouse' ? e.target.closest('button') : null
    down = false; until = 0
    if (!b || b.disabled || !(b.matches(NOW) || (b.matches(FITS) && fits()))) return
    down = true; buzz('tap'); b.click()
  }, true)
  const up = () => { if (down) { down = false; until = performance.now() + 700 } }
  document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true)
  document.addEventListener('click', e => {
    if (!e.isTrusted) return
    // 닿는 순간 이미 처리했으니 손을 뗄 때 오는 클릭은 버린다. 그 사이 나타난 버튼이 눌리는 것도 막는다.
    if (e.detail > 0 && (down || performance.now() < until)) { until = 0; e.stopImmediatePropagation(); e.preventDefault(); return }
    // 솔리테어의 카드는 누를 때 스스로 알린다
    if (e.target instanceof Element && !(e.detail && e.target.closest('.solo .felt')) && e.target.closest('button:not(:disabled), summary, .file')) buzz('tap')
  }, true)
  // 아이폰은 이 듣개가 있어야 누르는 동안의 모양(:active)이 보인다
  document.addEventListener('touchstart', () => {}, { passive: true })
}
