import { useState, useEffect } from "react"

// true se lo schermo è in orizzontale (aggiornato al cambio di orientamento)
export function useLandscape(){
  const get = ()=> typeof window!=="undefined" && window.matchMedia ? window.matchMedia("(orientation: landscape)").matches : false
  const [land, setLand] = useState(get)
  useEffect(()=>{
    if(typeof window==="undefined"||!window.matchMedia) return
    const mq = window.matchMedia("(orientation: landscape)")
    const on = ()=>setLand(mq.matches)
    on()
    mq.addEventListener?.("change", on)
    return ()=>mq.removeEventListener?.("change", on)
  },[])
  return land
}
