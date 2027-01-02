import { useEffect, useRef, useCallback } from "react"
import { lerpAngle } from "./squadMath.js"

// Bussola del telefono (0 = nord) in un ref: nessun re-render a ogni evento del sensore.
// Funziona anche da fermo (magnetometro). Su iOS serve un tocco dell'utente per il permesso: enable() va chiamata da un gesto.
export default function useCompass(active){
  const ref = useRef(null)
  const lastAt = useRef(0)
  const onOri = useCallback(e=>{
    let h = null
    if(typeof e.webkitCompassHeading==="number") h = e.webkitCompassHeading
    else if(e.absolute && typeof e.alpha==="number") h = (360 - e.alpha) % 360
    if(h==null || isNaN(h)) return
    const ang = (typeof window!=="undefined" && window.screen && screen.orientation && typeof screen.orientation.angle==="number") ? screen.orientation.angle : (((window.orientation||0)+360)%360)
    ref.current = lerpAngle(ref.current, (h + ang) % 360, 0.35)
    lastAt.current = Date.now()
  }, [])
  useEffect(()=>{
    if(!active || typeof window==="undefined") return
    window.addEventListener("deviceorientationabsolute", onOri, true)
    window.addEventListener("deviceorientation", onOri, true)
    return ()=>{ window.removeEventListener("deviceorientationabsolute", onOri, true); window.removeEventListener("deviceorientation", onOri, true); ref.current = null }
  }, [active, onOri])
  const enable = useCallback(async ()=>{
    try{ const D = window.DeviceOrientationEvent; if(D && typeof D.requestPermission==="function") return (await D.requestPermission())==="granted" }catch(e){ return false }
    return true
  }, [])
  // valore solo se il sensore ha parlato da poco (altrimenti null: niente direzione inventata)
  const get = useCallback(()=> (ref.current!=null && Date.now()-lastAt.current<2500) ? ref.current : null, [])
  return { get, enable }
}
