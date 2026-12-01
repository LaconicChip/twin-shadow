import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// GitHub Pages 部署在 /twin-shadow/ 子路径下；
// 本地开发时 base 仍为 '/'，不影响 npm run dev。
export default defineConfig(({ command }) => ({
  plugins: [vue()],
  base: command === 'build' && process.env.GITHUB_ACTIONS === 'true' ? '/twin-shadow/' : '/',
  server: { port: 5173, host: '127.0.0.1' },
}))
