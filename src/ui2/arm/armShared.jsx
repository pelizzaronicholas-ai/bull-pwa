import React, { useRef } from "react"
import { C, FONT } from "../tokens.js"

export const sand = "#e9e7d8"

export function IcRifle(){
  return (
    <svg width="34" height="16" viewBox="0 0 34 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 6h20l2-2h6v3h3v2h-9l-2 5h-3l1-5H8l-3 3H2z"/>
    </svg>
  )
}

// Quadrante vento: Nord in alto e fisso, freccia all'angolo del vento
export function Dial({angle, size}){
  const a = Number.isFinite(angle)?angle:0
  const ticks = Array.from({length:72},(_,i)=>i*5)
  return (
    <svg width={size||"100%"} height={size||"100%"} viewBox="-70 -70 140 140" aria-hidden="true" style={{display:"block",maxWidth:"100%",maxHeight:"100%"}}>
      <circle r="66" fill="#070d09" stroke="#2a3a2c" strokeWidth="1.6"/>
      <circle r="47" fill="none" stroke="#1a281c" strokeWidth="1"/>
      <circle r="28" fill="none" stroke="#162319" strokeWidth="1"/>
      {ticks.map(d=>{
        const major = d%90===0, mid = d%30===0
        return <line key={d} x1="0" y1="-66" x2="0" y2={major?-57:mid?-60:-62.5} stroke={major?"#b9c2b4":mid?"#6f7d6f":"#3a4a3c"} strokeWidth={major?1.8:1} transform={`rotate(${d})`}/>
      })}
      <text y="-40" textAnchor="middle" fill={sand} style={{font:"700 12px "+FONT}}>N</text>
      <text y="47" textAnchor="middle" fill={sand} style={{font:"700 12px "+FONT}}>S</text>
      <line x1="-58" y1="0" x2="58" y2="0" stroke={C.gold} strokeWidth="1.2" strokeDasharray="4 3" opacity=".8"/>
      <g transform={`rotate(${a-90})`} style={{filter:`drop-shadow(0 0 5px ${C.gold})`}}>
        <line x1="0" y1="0" x2="44" y2="0" stroke={C.gold} strokeWidth="3"/>
        <path d="M56 0l-14 -6v12z" fill={C.gold}/>
      </g>
      <circle r="7" fill={C.gold} style={{filter:`drop-shadow(0 0 6px ${C.gold})`}}/><circle r="2.4" fill="#0a0f0a"/>
      <text x="60" y="-8" textAnchor="end" fill={C.gold} style={{font:"700 11px "+FONT}}>{Math.round(a)}°</text>
    </svg>
  )
}

export function windWord(angle, t){
  const a = ((angle%360)+360)%360
  if(a>=22.5&&a<157.5) return t("Da destra")
  if(a>=202.5&&a<337.5) return t("Da sinistra")
  return a<22.5||a>=337.5 ? t("Frontale") : t("Di coda")
}


// Swipe orizzontale: onLeft = dito verso sinistra (pagina successiva), onRight = verso destra.
// Parte solo se il gesto e' prevalentemente orizzontale e non inizia su campi di testo o su elementi con data-noswipe.
export function useSwipe(onLeft, onRight){
  const st = useRef(null)
  return {
    onTouchStart:e=>{
      const tg = e.target
      if(tg.closest && tg.closest("input,textarea,[data-noswipe]")) { st.current=null; return }
      const p = e.touches[0]; st.current = {x:p.clientX,y:p.clientY}
    },
    onTouchEnd:e=>{
      const s = st.current; st.current=null
      if(!s) return
      const p = e.changedTouches[0]; const dx=p.clientX-s.x, dy=p.clientY-s.y
      if(Math.abs(dx)<60 || Math.abs(dy)>Math.abs(dx)*0.6) return
      if(dx<0) onLeft&&onLeft(); else onRight&&onRight()
    },
  }
}
