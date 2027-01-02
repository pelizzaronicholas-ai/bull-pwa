import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { rmSync } from 'node:fs'
import { join } from 'node:path'

// Solo build WEB: niente che la renda installabile come app o copiabile sul dispositivo
// (nessun manifest, nessuna icona "aggiungi a Home" / modalita' standalone, nessun service worker).
// La build nativa (`--mode native`) non cambia.
const webLock = mode => ({
  name: 'web-lock',
  apply: 'build',
  transformIndexHtml(html){
    if(mode === 'native') return html
    return html
      .replace(/\s*<meta name="apple-mobile-web-app-[^>]*>/g, '')
      .replace(/\s*<link rel="apple-touch-icon"[^>]*>/g, '')
      .replace(/\s*<link rel="manifest"[^>]*>/g, '')
  },
  closeBundle(){
    if(mode === 'native') return
    for(const f of ['manifest.json', 'apple-touch-icon.png']){
      try{ rmSync(join('dist', f), { force: true }) }catch(e){}
    }
  },
})

// `--mode native` = build per l'app iOS (percorsi relativi, cartella separata)
export default defineConfig(({ mode }) => ({
  plugins: [react(), webLock(mode)],
  base: mode === 'native' ? './' : '/bull-pwa/',
  build: { outDir: mode === 'native' ? 'dist-native' : 'dist', assetsInlineLimit: 0 },
}))
