import React from "react"
import { C, FONT } from "./tokens.js"
import { IcHome, IcReticle, IcLayers, IcSliders, IcVideo } from "./icons.jsx"

export default function TabBar({active, goTab, hasSession, t}){
  const items = [
    ["home",IcHome,"Home"],["reticle",IcReticle,t("Reticolo")],["profiles",IcLayers,t("Profili")],["setup",IcSliders,"Setup"],
    ...(hasSession?[["session",IcVideo,t("Sessione")]]:[]),
  ]
  return (
    <nav style={{flexShrink:0,display:"flex",background:"linear-gradient(180deg,rgba(22,32,24,.92),rgba(6,10,7,.96))",backdropFilter:"blur(14px)",WebkitBackdropFilter:"blur(14px)",borderTop:"1px solid rgba(233,191,86,.22)",boxShadow:"0 -6px 20px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.06)",paddingBottom:"env(safe-area-inset-bottom,0px)"}}>
      {items.map(([k,Ic,l])=>{
        const on = k===active
        return (
          <button key={k} onClick={()=>goTab(k)} style={{flex:1,background:"none",border:"none",cursor:"pointer",padding:"9px 2px 8px",display:"flex",flexDirection:"column",alignItems:"center",gap:3,
            color:on?C.gold:C.tabOff,font:"600 12px "+FONT,filter:on?"drop-shadow(0 0 6px rgba(233,191,86,.45))":"none"}}>
            <Ic/><span>{l}</span>
          </button>
        )
      })}
    </nav>
  )
}
