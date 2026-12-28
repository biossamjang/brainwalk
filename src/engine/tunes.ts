/** 직접 쓴 배경음악 세 곡. 음원 파일 없이 악보만 두고 services/music.ts가 연주한다. */
export type TuneName = 'walk' | 'think' | 'play'
/** at·len은 초, midi는 음높이. hit은 박자를 맞추는 작은 타악기 */
export interface Note { at: number; len: number; midi: number; part: 'melody' | 'chord' | 'bass' | 'hit'; vol: number }
interface Tune { bpm: number; chords: string; melody: string[]; hits: boolean }

const TUNES: Record<TuneName, Tune> = {
  // 홈과 여행 지도: 걷는 빠르기
  walk: { bpm: 92, hits: false, chords: 'G Em C D G Em C D C G Am Em C G D G', melody: [
    'D5:1 B4:.5 D5:.5 E5:1 D5:1', 'B4:1.5 A4:.5 G4:2', 'E4:1 G4:1 A4:1 G4:1', 'A4:3 -:1',
    'D5:1 B4:.5 D5:.5 G5:1 E5:1', 'D5:1.5 B4:.5 G4:2', 'A4:1 G4:1 E4:1 G4:1', 'A4:1 B4:1 A4:2',
    'E5:1.5 D5:.5 E5:1 G5:1', 'D5:2 B4:1 -:1', 'A4:1.5 B4:.5 C5:1 E5:1', 'B4:3 -:1',
    'E5:1 D5:1 G4:1 A4:1', 'B4:1 D5:1 B4:2', 'A4:1.5 B4:.5 D5:1 A4:1', 'G4:3 -:1'] },
  // 외우고 생각하는 게임: 느리고 음이 적다
  think: { bpm: 72, hits: false, chords: 'F C Dm Bb F C Bb C Dm Am Bb F Bb F C F', melody: [
    'A4:2 C5:2', 'G4:3 -:1', 'F4:1 G4:1 A4:2', 'D5:3 -:1', 'C5:2 A4:2', 'G4:3 -:1', 'D5:1.5 C5:.5 D5:2', 'C5:3 -:1',
    'D5:2 F5:2', 'E5:2 C5:2', 'D5:1 C5:1 Bb4:2', 'A4:3 -:1', 'D5:2 Bb4:2', 'C5:2 A4:2', 'G4:2 A4:1 G4:1', 'F4:3 -:1'] },
  // 청기백기: 밝고 빠르게
  play: { bpm: 112, hits: true, chords: 'D D G A D Bm G A G D Em A G A D D', melody: [
    'F#5:.5 A5:.5 F#5:.5 E5:.5 D5:1 A4:1', 'D5:.5 E5:.5 F#5:1 E5:1 D5:1', 'B4:.5 D5:.5 B4:.5 A4:.5 B4:1 D5:1', 'E5:2 A4:1 -:1',
    'F#5:.5 A5:.5 F#5:.5 E5:.5 D5:1 A4:1', 'D5:.5 E5:.5 F#5:1 D5:1 B4:1', 'B4:1 D5:1 E5:.5 D5:.5 B4:1', 'A4:2 -:2',
    'B4:1 B4:.5 D5:.5 E5:1 D5:1', 'F#5:1 E5:.5 F#5:.5 A5:2', 'G5:.5 F#5:.5 E5:1 B4:1 E5:1', 'C#5:1 E5:1 A4:2',
    'B4:.5 D5:.5 E5:1 D5:1 B4:1', 'A4:.5 B4:.5 C#5:1 E5:2', 'F#5:.5 A5:.5 F#5:.5 E5:.5 D5:2', 'A4:1 D5:1 -:2'] },
}
export const TUNE_NAMES = Object.keys(TUNES) as TuneName[]
const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const pitch = (n: string) => STEP[n[0]!]! + (n.includes('#') ? 1 : n.slice(1).includes('b') ? -1 : 0)
const midi = (n: string) => pitch(n) + 12 * (Number(n.at(-1)) + 1)
/** 한 바퀴의 길이(초). 어느 곡이나 4박자 16마디다. */
export const tuneSeconds = (name: TuneName) => (64 * 60) / TUNES[name].bpm
export function tuneNotes(name: TuneName): Note[] {
  const { bpm, chords, melody, hits } = TUNES[name], beat = 60 / bpm, out: Note[] = []
  chords.split(' ').forEach((c, bar) => {
    const t = bar * 4, root = pitch(c), minor = c.endsWith('m')
    // 화음은 가운데 음역(48~59)에 모아 음이 크게 뛰지 않게 한다
    const tones = [0, minor ? 3 : 4, 7].map(x => 48 + ((root + x) % 12)).sort((a, b) => a - b)
    const add = (b: number, len: number, m: number, part: Note['part'], vol: number) => out.push({ at: (t + b) * beat, len: len * beat, midi: m, part, vol })
    let b = 0
    for (const w of melody[bar]!.split(' ')) { const [n, l] = w.split(':') as [string, string]; if (n !== '-') add(b, Number(l), midi(n), 'melody', b % 2 ? .8 : 1); b += Number(l) }
    // 휴대폰 스피커에서 들리도록 너무 낮은 음은 한 옥타브 올린다
    const low = (x: number) => (x % 12 < 7 ? 48 : 36) + (x % 12)
    add(0, 2, low(root), 'bass', 1); add(2, 2, low(root + 7), 'bass', .7)
    if (name === 'think') [0, 1, 2, 1].forEach((x, i) => add(i, 1.6, tones[x]! + 12, 'chord', .8))
    else [0, 1, 2, 1, 0, 1, 2, 1].forEach((x, i) => add(i / 2, .9, tones[x]! + 12, 'chord', i % 2 ? .6 : .9))
    if (hits) [1, 2.5, 3].forEach(x => add(x, .1, x === 2.5 ? 84 : 79, 'hit', x === 2.5 ? .5 : 1))
  })
  return out
}

const PART = { melody: [.3, 1.5, [1, .28, .1]], chord: [.1, .9, [1, .15]], bass: [.24, 1.2, [1, .2]], hit: [.05, .1, [1, .2]] } as const
/** 줄을 뜯는 듯한 한 음. 배음은 더 빨리 사라진다. */
function tone(n: Note, rate: number): Float32Array {
  const [level, ring, parts] = PART[n.part], size = Math.ceil((Math.max(n.len, .1) + ring) * rate), out = new Float32Array(size)
  const hz = 440 * 2 ** ((n.midi - 69) / 12), rise = .012 * rate, tail = .05 * rate
  parts.forEach((v, i) => {
    // 이전 두 값으로 다음 사인값을 구한다. 음마다 Math.sin을 부르는 것보다 훨씬 빠르다.
    const w = (2 * Math.PI * hz * (i + 1)) / rate, k = 2 * Math.cos(w), fall = Math.exp(-4.5 * (i + 1) / ((n.len + ring) * rate))
    let a = -Math.sin(w), b = 0, env = level * v
    for (let t = 0; t < size; t++) {
      out[t]! += b * env * (t < rise ? t / rise : 1) * (size - t < tail ? (size - t) / tail : 1)
      const c = k * b - a; a = b; b = c; env *= fall
    }
  })
  return out
}
/** 한 바퀴를 소리로 만든다. 끝을 넘는 여운은 앞머리에 더해서 되풀이해도 이음매가 없다. */
export async function mix(name: TuneName, rate = 22050, rest = () => new Promise<void>(r => setTimeout(r))): Promise<Float32Array<ArrayBuffer>> {
  const total = Math.round(tuneSeconds(name) * rate), out = new Float32Array(total), made = new Map<string, Float32Array>()
  let i = 0
  for (const n of tuneNotes(name)) {
    const key = `${n.part}${n.midi}:${n.len.toFixed(3)}`, s = made.get(key) ?? tone(n, rate)
    made.set(key, s)
    for (let t = 0, at = Math.round(n.at * rate) % total; t < s.length; t++) { out[at]! += s[t]! * n.vol; if (++at === total) at = 0 }
    if (++i % 12 === 0) await rest() // 화면이 멈추지 않게 틈을 준다
  }
  let peak = 0
  for (const x of out) peak = Math.max(peak, Math.abs(x))
  for (let t = 0; t < total; t++) out[t]! *= .8 / peak
  return out
}
