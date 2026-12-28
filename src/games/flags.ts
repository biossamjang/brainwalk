import { int, type Rng } from '../engine/random'
export type Side = 'blue' | 'white'
export type Act = 'up' | 'down'
export type Flags = Record<Side, Act>
export interface Command { sides: Side[]; act: Act; not: boolean; text: string }
export interface FlagProblem { commands: Command[]; ms: number }
const NAME: Record<Side, string> = { blue: '청기', white: '백기' }
/** [내려, 하지 마, 두 깃발 동시, 구령 시간(초)] */
export const FLAG_LEVELS: [boolean, boolean, boolean, number][] = [
  [false, false, false, 6], [true, false, false, 6], [true, false, false, 5], [true, true, false, 5], [true, true, true, 4]]
export const START: Flags = { blue: 'down', white: 'down' }
const other = (a: Act): Act => (a === 'up' ? 'down' : 'up')
const text = (sides: Side[], act: Act, not: boolean) => {
  const who = sides.length === 2 ? '청기 백기 모두' : NAME[sides[0]!]
  return `${who} ${act === 'up' ? (not ? '올리지 마' : '올려') : not ? '내리지 마' : '내려'}`
}
/** 이미 그렇게 되어 있는 동작은 시키지 않는다. 1단계는 구령마다 깃발을 다시 내린다. */
export const afterCommand = (f: Flags, c: Command, resets: boolean): Flags => {
  if (resets) return START
  const n = { ...f }
  if (!c.not) for (const s of c.sides) n[s] = c.act
  return n
}
export function makeFlags(level: number, r: Rng): FlagProblem {
  const [down, not, both, sec] = FLAG_LEVELS[level - 1]!
  let f = START
  const commands: Command[] = []
  while (commands.length < 5) {
    const two = both && f.blue === f.white && r() < 0.35
    const sides: Side[] = two ? ['blue', 'white'] : [int(2, r) ? 'blue' : 'white']
    const act = down ? other(f[sides[0]!]) : 'up'
    const no = not && !two && r() < 0.35
    const c = { sides, act, not: no, text: text(sides, act, no) }
    if (commands.at(-1)?.text === c.text && r() < 0.7) continue
    commands.push(c)
    f = afterCommand(f, c, !down)
  }
  return { commands, ms: sec * 1000 }
}
export const needed = (c: Command): Side[] => (c.not ? [] : c.sides)
/** 구령에 대한 한 번의 누르기. keep은 ‘그대로 두기’ 또는 시간 종료. */
export function press(c: Command, done: Side[], a: { side: Side; act: Act } | 'keep'): 'right' | 'wrong' | 'more' {
  const need = needed(c)
  if (a === 'keep') return need.length === 0 ? 'right' : 'wrong'
  if (!need.includes(a.side) || a.act !== c.act) return 'wrong'
  return new Set([...done, a.side]).size === need.length ? 'right' : 'more'
}
export const isGoodFlags = (marks: boolean[]) => marks.filter(Boolean).length >= 4
