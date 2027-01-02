// Versione web = prova: niente viene salvato. Le impostazioni vivono solo in memoria e a ogni apertura la web app riparte pulita.
// Vale solo fuori dall'app nativa (l'app iPhone/Android continua a salvare come prima).
// ATTENZIONE: il localStorage reale NON si svuota mai (l'origine github.io è condivisa con altre PWA, es. Timbrature): si sostituisce soltanto per questa pagina.
import { Capacitor } from "@capacitor/core"

export function createMemoryStorage(){
  const m = new Map()
  return {
    getItem: k => (m.has(String(k)) ? m.get(String(k)) : null),
    setItem: (k, v) => { m.set(String(k), String(v)) },
    removeItem: k => { m.delete(String(k)) },
    clear: () => { m.clear() },
    key: i => (Array.from(m.keys())[i] ?? null),
    get length(){ return m.size },
  }
}

// database IndexedDB della web app: zone mappa offline e clip della Sessione
export const DEMO_DBS = ["bull-map", "vega_session_v1", "vega_session_probe"]

function wipeIdb(){
  try{
    if(typeof indexedDB==="undefined") return Promise.resolve()
    return Promise.all(DEMO_DBS.map(n => new Promise(res => {
      try{ const r = indexedDB.deleteDatabase(n); r.onsuccess = r.onerror = r.onblocked = () => res() }catch(e){ res() }
    })))
  }catch(e){ return Promise.resolve() }
}

export async function installWebDemo(){
  let native = false
  try{ native = Capacitor.isNativePlatform() }catch(e){}
  if(native || typeof window==="undefined") return false
  const mem = createMemoryStorage()
  try{ Object.defineProperty(window, "localStorage", { value: mem, configurable: true }) }catch(e){}
  if(window.localStorage!==mem){
    // ripiego: instrada i metodi di Storage verso la memoria
    const P = Storage.prototype, real = window.localStorage
    const pick = (t, f) => (t===real ? mem[f] : null)
    for(const f of ["getItem","setItem","removeItem","clear","key"]){
      const orig = P[f]
      P[f] = function(...a){ const g = pick(this, f); return g ? g(...a) : orig.apply(this, a) }
    }
  }
  await Promise.race([wipeIdb(), new Promise(r => setTimeout(r, 1500))])
  // alla chiusura: cancella ciò che la sessione ha scritto in IndexedDB (zone mappa, clip)
  window.addEventListener("pagehide", () => { wipeIdb() })
  return true
}
