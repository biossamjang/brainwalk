/** 기기에 있는 음성만 쓴다. 음성이 없어도 화면의 글로 모두 할 수 있어야 한다. */
export function speak(text: string, on: boolean) {
  if (!on || !('speechSynthesis' in window)) return
  try {
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'ko-KR'; u.rate = 0.9
    speechSynthesis.speak(u)
  } catch { /* 음성을 쓸 수 없는 기기 */ }
}
export const hush = () => { try { window.speechSynthesis?.cancel() } catch { /* 없음 */ } }
