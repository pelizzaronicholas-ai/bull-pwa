import React from "react"
import { C, FONT } from "./tokens.js"
import { Logo } from "./icons.jsx"

export const card = {background:`radial-gradient(120% 140% at 0% 0%,#14241a 0%,#0c1510 45%,#08100b 100%)`,border:`1px solid #22362a`,borderRadius:16,boxShadow:"0 10px 24px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.06), inset 0 0 22px rgba(60,110,50,.07)"}
export const goldGlow = {borderColor:"#8f9328",boxShadow:"0 0 18px rgba(207,209,58,.28), 0 10px 24px rgba(0,0,0,.55), inset 0 1px 0 rgba(246,244,233,.12), inset 0 0 26px rgba(207,209,58,.07)"}
export const lab = {font:"600 11px "+FONT,letterSpacing:".12em",color:C.label,textTransform:"uppercase"}

// Intestazione di pagina: logo + titolo, azione opzionale a destra
export function Head({title, right, icon}){
  return (
    <div style={{marginBottom:12}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:title?12:0}}>
        <Logo/>
        {right}
      </div>
      {title&&<div style={{display:"flex",alignItems:"center",gap:10,font:"700 15px "+FONT,letterSpacing:".1em",textTransform:"uppercase",color:C.white}}>{icon}{title}</div>}
    </div>
  )
}

// Segmento a due o più voci (oro sul selezionato)
export function Seg({options, value, onChange}){
  return (
    <div style={{display:"flex",background:"#09100b",border:`1px solid ${C.border}`,borderRadius:14,padding:3}}>
      {options.map(([v,l])=>(
        <button key={v} onClick={()=>onChange(v)} style={{flex:1,height:38,border:"none",borderRadius:11,cursor:"pointer",font:"600 15px "+FONT,
          background:value===v?C.glassGold:"transparent",boxShadow:value===v?"inset 0 1px 0 rgba(255,255,255,.4)":"none",color:value===v?"#0a0a05":C.white}}>{l}</button>
      ))}
    </div>
  )
}

export function Toggle({on, onChange}){
  return (
    <button aria-pressed={on} onClick={()=>onChange(!on)} style={{width:52,height:32,borderRadius:16,border:"none",cursor:"pointer",position:"relative",flexShrink:0,
      background:on?"#4cb847":"#26302a",transition:"background .2s"}}>
      <span style={{position:"absolute",top:3,left:on?23:3,width:26,height:26,borderRadius:"50%",background:"#f6f4e9",transition:"left .2s"}}/>
    </button>
  )
}
