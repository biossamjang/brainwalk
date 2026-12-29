// npm run deals : 솔리테어 카드 배치를 미리 풀어 보고 난이도별로 골라 src/games/data/deals.ts를 다시 쓴다(약 7분)
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'
const vite = await createServer({ configFile: false, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
const { seeded } = await vite.ssrLoadModule('/src/engine/random.ts')
const { SOLO, dealOut, deckOf, solveCards, soloTarget, tryCards } = await vite.ssrLoadModule('/src/games/solitaire.ts')
await vite.close()
const EACH = 40, COUNT = Number(process.env.COUNT ?? 7000), OUT = process.env.OUT ?? 'src/games/data/deals.ts'
const r = seeded(7), pool = { 1: [], 3: [] }
for (const draw of [1, 3]) for (let s = 1; s <= COUNT; s++) {
  const seed = s + (draw === 3 ? 10000 : 0), t = dealOut(deckOf(seed)); if (!solveCards(t, draw)) continue
  let k = 0; for (let i = 0; i < 60; i++) if (tryCards(t, draw, r)) k++
  if (k) pool[draw].push([seed, k / 60])
}
const lines = SOLO.map(({ draw }, i) => {
  const want = soloTarget(i + 1), best = [...pool[draw]].sort((a, b) => Math.abs(a[1] - want) - Math.abs(b[1] - want)).slice(0, EACH)
  pool[draw] = pool[draw].filter(d => !best.includes(d))
  console.log(`${i + 1}판 목표 ${want.toFixed(2)} 실제 ${(best.reduce((n, d) => n + d[1], 0) / best.length).toFixed(2)}`)
  return `  [${best.map(d => d[0]).join(', ')}],`
})
writeFileSync(OUT, `/** 솔리테어 판마다 낼 카드 배치의 번호. 모두 끝까지 풀 수 있다. scripts/deals.mjs가 만들었으니 직접 고치지 않는다. */\nexport const DEALS: number[][] = [\n${lines.join('\n')}\n]\n`)
