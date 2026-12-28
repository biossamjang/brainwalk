// npm run assets : docs/ASSET_SPEC.md의 시제품 이미지가 이름과 규격대로 있는지 검사한다
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { imageSize } from 'image-size'
import { createServer } from 'vite'
const vite = await createServer({ configFile: false, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
const { REQUIRED, REQUESTED } = await vite.ssrLoadModule('/src/services/assets.ts')
await vite.close()
const root = 'public/assets', bad = [], missing = []
let waiting = 0
for (const [path, w, h] of [...REQUIRED, ...REQUESTED]) {
  const f = `${root}/${path}`
  if (!existsSync(f)) { if (REQUESTED.some(r => r[0] === path)) waiting++; else missing.push(path); continue }
  try {
    const s = imageSize(readFileSync(f)), ext = path.split('.').pop()
    if (s.type !== ext) bad.push(`${path}: 실제 형식이 ${s.type}`)
    if (s.width !== w || s.height !== h) bad.push(`${path}: ${s.width}×${s.height} → ${w}×${h} 필요`)
  } catch { bad.push(`${path}: 이미지로 읽을 수 없음`) }
}
const known = new Set([...REQUIRED, ...REQUESTED].map(r => r[0]))
const extra = readdirSync(root, { recursive: true }).map(f => String(f).replaceAll('\\', '/')).filter(f => /\.\w+$/.test(f) && !known.has(f))
console.log(`이미지 ${REQUIRED.length - missing.length}/${REQUIRED.length}개, 요청한 이미지 ${REQUESTED.length - waiting}/${REQUESTED.length}개`)
for (const [t, l] of [['규격이 다른 파일', bad], ['명세에 없는 파일', extra], ['아직 없는 파일(앱은 글자로 대신 표시)', missing]]) if (l.length) console.log(`\n${t}\n- ${l.join('\n- ')}`)
process.exit(bad.length || extra.length ? 1 : 0)
