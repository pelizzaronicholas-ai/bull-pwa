import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// `--mode native` = build per l'app iOS (percorsi relativi, cartella separata)
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'native' ? './' : '/bull-pwa/',
  build: { outDir: mode === 'native' ? 'dist-native' : 'dist', assetsInlineLimit: 0 },
}))
