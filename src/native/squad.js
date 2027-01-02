// Squadra: collegamento diretto tra telefoni (Multipeer di iOS, plugin nativo locale "VegaSquad"). Senza plugin: non disponibile.
import { Capacitor, registerPlugin } from "@capacitor/core"

let P = null
export const plug = () => {
  if (globalThis.__bullSquadPlugin) return globalThis.__bullSquadPlugin   // prove
  if (P) return P
  if (!Capacitor.isNativePlatform()) return null
  try { P = registerPlugin("VegaSquad") } catch { P = null }
  return P
}
export const squadAvailable = () => !!plug()
