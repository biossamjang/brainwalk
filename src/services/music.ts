import { mix, type TuneName } from '../engine/tunes'
/**
 * 배경음악. 악보를 한 번 소리로 만들어 두고 끊김 없이 되풀이한다.
 * 브라우저는 이용자가 화면을 한 번 누른 뒤에만 소리를 허용한다. 소리를 쓸 수 없어도 게임에는 영향이 없다.
 */
const VOLUME = .3, DUCKED = .07
let ctx: AudioContext | undefined, out: GainNode | undefined, touched = false
let want: TuneName | undefined, playing: { name: TuneName; source: AudioBufferSourceNode; gain: GainNode } | undefined
const made = new Map<TuneName, Promise<AudioBuffer>>()

const RATE = 22050
const get = (name: TuneName) => {
  let p = made.get(name)
  if (!p) made.set(name, (p = mix(name, RATE).then(data => { const b = ctx!.createBuffer(1, data.length, RATE); b.copyToChannel(data, 0); return b })))
  return p
}
const fade = (g: GainNode, to: number, sec: number) => { const t = ctx!.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(to, t, sec / 3) }
/** 음악과 효과음이 함께 쓴다. 아직 화면을 누르지 않았거나 소리를 낼 수 없으면 undefined. */
export function audioContext(): AudioContext | undefined {
  if (!touched || !('AudioContext' in window)) return
  try { if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = VOLUME; out.connect(ctx.destination) } if (ctx.state !== 'running' && !document.hidden) void ctx.resume().catch(() => {}) } catch { return }
  return ctx
}
async function apply() {
  if (!touched || !('AudioContext' in window)) return
  try {
    if (want) audioContext()
    if (!ctx) return
    if (want && !document.hidden && ctx.state !== 'running') void ctx.resume().catch(() => {})
    if (playing?.name === want) return
    if (playing) { fade(playing.gain, 0, .6); playing.source.stop(ctx.currentTime + 1); playing = undefined }
    const name = want
    if (!name) return
    const buffer = await get(name)
    // 만드는 동안 화면이 바뀌었으면 그쪽에 맡긴다
    if (want !== name || playing) return
    const source = ctx.createBufferSource(), gain = ctx.createGain()
    source.buffer = buffer; source.loop = true
    gain.gain.value = 0; source.connect(gain).connect(out!); source.start(); fade(gain, 1, .8)
    playing = { name, source, gain }
  } catch (e) { console.warn('배경음악을 낼 수 없음', e) }
}
export const setMusic = (name: TuneName | undefined) => { want = name; void apply() }
/** 음성이 나오는 동안 음악을 줄인다 */
export const duck = (on: boolean) => { if (ctx && out) fade(out, on ? DUCKED : VOLUME, on ? .15 : .6) }
/** 첫 누르기에서 소리를 연다. 다른 앱에 다녀오면 멈췄다가 잇는다. */
export function startMusic() {
  // 이용자가 듣던 다른 앱의 음악을 끊지 않는다(Safari)
  try { const n = navigator as { audioSession?: { type: string } }; if (n.audioSession) n.audioSession.type = 'ambient' } catch { /* 없음 */ }
  const touch = () => { touched = true; void apply() }
  for (const e of ['pointerup', 'click', 'keydown']) addEventListener(e, touch, { capture: true, passive: true })
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) void ctx.suspend().catch(() => {}); else void apply() })
}
