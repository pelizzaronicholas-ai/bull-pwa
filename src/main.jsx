import React from 'react'
import ReactDOM from 'react-dom/client'
import { installNative } from './native/install.js'
import { installWebDemo } from './native/webDemo.js'

// Gli adattatori nativi vanno installati PRIMA di caricare App
async function boot(){
  // se un plugin non risponde, l'app parte comunque dopo 5 secondi
  const timeout = new Promise(r=>setTimeout(r, 5000))
  try{ await Promise.race([installNative(), timeout]) }catch(e){ console.error("native setup failed", e) }
  // versione web = prova, senza salvataggi (non fa nulla nell'app nativa)
  try{ await installWebDemo() }catch(e){ console.error("web demo setup failed", e) }
  const { default: App } = await import('./App.jsx')
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  )
}
boot()
