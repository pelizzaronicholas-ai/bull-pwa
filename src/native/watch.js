// Collegamento dati iPhone <-> Apple Watch (WatchConnectivity) tramite il plugin nativo locale "VegaWatch".
// Su web o senza plugin: tutte le funzioni sono no-op e watchAvailable() è false (nessun effetto sulla PWA).
import { Capacitor, registerPlugin } from "@capacitor/core"

let P = null
const plug = () => {
  if (P) return P
  if (!Capacitor.isNativePlatform()) return null
  try { P = registerPlugin("VegaWatch") } catch { P = null }
  return P
}
export const watchAvailable = () => !!plug()

// cbs: {onCant(gradi), onCommand(cmd), onStatus({paired,installed,reachable})}
export async function startWatch(cbs = {}) {
  const p = plug(); if (!p) return () => {}
  const hs = []
  try {
    hs.push(await p.addListener("cant", e => { if (e && isFinite(e.c)) cbs.onCant?.(+e.c) }))
    hs.push(await p.addListener("command", e => { if (e && e.cmd) cbs.onCommand?.(String(e.cmd)) }))
    hs.push(await p.addListener("status", e => cbs.onStatus?.(e || {})))
    const st = await p.start(); cbs.onStatus?.(st || {})
  } catch { /* plugin non registrato: resta no-op */ }
  return () => { hs.forEach(h => { try { h.remove() } catch {} }) }
}

// state: oggetto WState (campi opzionali, vedi WatchModel.swift)
export function sendWatchState(state) {
  const p = plug(); if (!p) return
  try { p.send({ state: JSON.stringify(state) }).catch(() => {}) } catch {}
}

// IMU interna del telefono via CoreMotion (nativo). Ritorna true se attiva; su web/senza plugin false (si usa deviceorientation).
export async function startPhoneMotion(onCant) {
  const p = plug(); if (!p) return false
  try {
    await p.addListener("phoneCant", e => { if (e && isFinite(e.c)) onCant(+e.c) })
    const r = await p.startPhoneMotion()
    return !!(r && r.available)
  } catch { return false }
}
