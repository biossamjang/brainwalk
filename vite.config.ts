import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

import pkg from './package.json' with { type: 'json' }

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  // 상대 경로라서 GitHub Pages의 /brainwalk/ 아래에서도, 다른 주소에서도 그대로 동작한다
  base: './',
  // 이름에 해시가 붙는 코드 파일은 app/에, 이름이 고정된 그림은 assets/에 둔다
  build: { assetsDir: 'app' },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt', // 게임 도중에 새 버전으로 바뀌지 않게 홈에서만 묻는다
      manifest: {
        name: '하루 두뇌산책', short_name: '두뇌산책', lang: 'ko', display: 'standalone',
        description: '하루 10분, 생각하며 떠나는 여행',
        background_color: '#fffdf5', theme_color: '#28754f', start_url: './', scope: './',
        icons: [192, 512].map(n => ({ src: `assets/icons/app_${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
      },
      // 실제로 있는 파일만 목록에 들어가므로 만들지 않은 이미지는 자동으로 빠진다
      includeManifestIcons: false, // 아래 목록에 이미 들어 있다. 두 번 넣으면 설치가 실패한다
      workbox: {
        globPatterns: ['**/*.{js,css,html,webp,png,svg}'],
        // 그림은 파일명이 같아도 내용이 바뀌면 새로 받게 한다
        dontCacheBustURLsMatching: /^app\//,
      },
    }),
  ],
})
