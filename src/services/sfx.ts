import { audioContext } from './music'
import { buzz } from './touch'
/** 짧은 효과음. 음원 파일 없이 그 자리에서 만든다. */
type Sound = 'tap' | 'match' | 'blocked' | 'shuffle' | 'win' | 'pick' | 'pour' | 'card' | 'home'
let on = true
export const setEffects = (v: boolean) => { on = v }
function note(c: AudioContext, at: number, hz: number, len: number, vol: number, type: OscillatorType = 'sine') {
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at
  o.type = type; o.frequency.value = hz
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len)
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + .02)
}
/** 나무 패가 부딪치는 소리: 아주 짧은 잡음을 좁은 음높이로 거른다 */
function clack(c: AudioContext, at: number, hz: number, vol: number) {
  const n = Math.floor(c.sampleRate * .05), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 9)
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = 2.5; g.gain.value = vol
  s.connect(f).connect(g).connect(c.destination); s.start(c.currentTime + at)
}
/** 카드가 천 위를 미끄러지는 소리: 작게 시작해 부드럽게 사라지는 잡음 */
function swish(c: AudioContext) {
  const n = Math.floor(c.sampleRate * .16), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * Math.sqrt(i / n)) ** 2
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
  s.buffer = b; f.type = 'lowpass'; f.frequency.setValueAtTime(3600, c.currentTime); f.frequency.linearRampToValueAtTime(1200, c.currentTime + .16); g.gain.value = .13
  s.connect(f).connect(g).connect(c.destination); s.start()
}
/** 물 따르는 소리: 낮은 물소리 위에 점점 높아지는 방울 소리를 얹는다 */
function water(c: AudioContext) {
  const len = .42, n = Math.floor(c.sampleRate * len), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n)
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.4; g.gain.value = .16
  f.frequency.setValueAtTime(500, c.currentTime); f.frequency.linearRampToValueAtTime(1100, c.currentTime + len); s.connect(f).connect(g).connect(c.destination); s.start()
  for (let i = 0; i < 8; i++) note(c, .02 + i * .048 + Math.random() * .015, 380 + i * 55 + Math.random() * 120, .06, .07)
}
export function sfx(s: Sound) {
  // 누르는 순간의 진동은 touch.ts가 맡고, 여기서는 결과만 알린다
  if (s === 'match' || s === 'blocked' || s === 'win') buzz(s)
  const c = on ? audioContext() : undefined
  if (!c) return
  try {
    if (s === 'tap') clack(c, 0, 2200, .5)
    if (s === 'pick') { note(c, 0, 1960, .16, .07); note(c, .01, 2940, .1, .03) }
    if (s === 'card' || s === 'home') swish(c)
    if (s === 'home') { note(c, .13, 1047, .3, .06); note(c, .19, 1568, .35, .04) }
    if (s === 'pour') water(c)
    if (s === 'blocked') { clack(c, 0, 500, .5); note(c, 0, 150, .12, .12) }
    if (s === 'match') { clack(c, .12, 2600, .7); note(c, .14, 784, .35, .1); note(c, .22, 1175, .5, .1) }
    if (s === 'shuffle') for (let i = 0; i < 9; i++) clack(c, i * .055 + Math.random() * .02, 1500 + Math.random() * 1600, .35)
    if (s === 'win') [523, 659, 784, 1047, 1319].forEach((hz, i) => note(c, i * .11, hz, .7, .11, 'triangle'))
  } catch { /* 소리를 낼 수 없어도 게임은 이어진다 */ }
}
