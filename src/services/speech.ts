import { duck } from './music'
/** 기기에 있는 음성만 쓴다. 음성이 없어도 화면의 글로 모두 할 수 있어야 한다. */
let current: SpeechSynthesisUtterance | undefined, timer = 0
const korean = () => speechSynthesis.getVoices().find(v => /^ko/i.test(v.lang))
/** 음성 목록을 받았는데 한국어가 없으면 false. 목록을 아직 못 받았으면 알 수 없으므로 true. */
export const hasKorean = () => { try { return 'speechSynthesis' in window && (speechSynthesis.getVoices().length === 0 || !!korean()) } catch { return false } }
const over = (u?: SpeechSynthesisUtterance) => { if (u && u !== current) return; current = undefined; clearTimeout(timer); duck(false) }
/** call은 구령. 조금 더 또렷하고 힘 있게 읽는다. */
export function speak(text: string, on: boolean, call = false) {
  if (!on || !hasKorean()) return
  try {
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text), v = korean()
    u.lang = 'ko-KR'; if (v) u.voice = v
    u.rate = call ? 1 : 0.9; u.pitch = call ? 1.15 : 1
    u.onend = u.onerror = () => over(u)
    current = u; duck(true); clearTimeout(timer)
    timer = window.setTimeout(() => over(u), 2000 + text.length * 250) // 끝났다는 신호가 오지 않는 기기 대비
    speechSynthesis.speak(u)
  } catch { over() /* 음성을 쓸 수 없는 기기 */ }
}
export const hush = () => { try { window.speechSynthesis?.cancel() } catch { /* 없음 */ } over() }
/** iPhone은 누른 순간에 한 번 말해 두어야 그 뒤의 음성이 나온다 */
export function openSpeech() {
  const f = () => { removeEventListener('click', f, true); try { if (!current) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u) } } catch { /* 없음 */ } }
  addEventListener('click', f, true)
  try { speechSynthesis.getVoices() } catch { /* 목록을 미리 부른다 */ }
}
