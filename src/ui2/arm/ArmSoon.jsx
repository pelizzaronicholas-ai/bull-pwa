import React from "react"
import { C, FONT } from "../tokens.js"
import { Logo } from "../icons.jsx"
import { useLandscape } from "./useOrient.js"
import { ArmBar } from "./StageBull.jsx"
import { useSwipe } from "./armShared.jsx"

// Segnaposto provvisorio delle pagine del gruppo STAGE non ancora costruite (VENTO, MAPPA, SQUADRA)
const ORDER = ["stage","vento","mappa","squadra"]
export default function ArmSoon({h}){
  const { page, goPage, t } = h
  const land = useLandscape()
  const i = ORDER.indexOf(page)
  const sw = useSwipe(()=>{ if(i<ORDER.length-1) goPage(ORDER[i+1]) }, ()=>goPage(ORDER[i-1]||"home"))
  return (
    <div {...sw} style={{height:"100%",display:"flex",flexDirection:"column",fontFamily:FONT,color:C.white,background:C.screenBg}}>
      <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:10}}>
        <Logo h={28}/>
        <div style={{font:"700 18px "+FONT,letterSpacing:".16em",color:C.gold,textTransform:"uppercase"}}>{page}</div>
        <div style={{font:"500 13px "+FONT,color:C.label}}>{t("Pagina in costruzione")}</div>
      </div>
      <ArmBar active={page} go={goPage} land={land}/>
    </div>
  )
}
