import React from "react"
import { C, FONT } from "./tokens.js"
import { card, lab, Seg, Toggle } from "./Page.jsx"
import { Logo, IcChevR } from "./icons.jsx"

const DevRow=({t,title,sub,on,onClick})=>(
  <div style={{display:"flex",alignItems:"center",gap:12,padding:"12px 0"}}>
    <i style={{width:10,height:10,borderRadius:5,flexShrink:0,background:on?"#cfd13a":"#6b756b",boxShadow:on?"0 0 8px #cfd13a":"none"}}/>
    <div style={{flex:1,minWidth:0}}><div style={{font:"700 13px "+FONT,letterSpacing:".06em",textTransform:"uppercase"}}>{title}</div>
      <div style={{font:"500 13px "+FONT,color:C.label,marginTop:3}}>{sub}</div></div>
    <button onClick={onClick} style={{font:"700 12px "+FONT,letterSpacing:".08em",padding:"9px 14px",borderRadius:9,cursor:"pointer",border:"1px solid #cfd13a",color:on?"#cfd13a":"#0a0f0a",background:on?"transparent":"#cfd13a"}}>{on?t("SCOLLEGA"):t("CONNETTI")}</button>
  </div>
)
const Row=({icon,title,sub,onClick})=>(
  <div onClick={onClick} style={{display:"flex",alignItems:"center",gap:14,padding:"13px 14px",cursor:onClick?"pointer":"default",borderBottom:`1px solid ${C.border}`}}>
    <span style={{width:26,color:C.gold,display:"flex",justifyContent:"center"}}>{icon}</span>
    <div style={{flex:1,minWidth:0}}>
      <div style={{font:"700 13px "+FONT,letterSpacing:".06em",textTransform:"uppercase"}}>{title}</div>
      <div style={{font:"500 14px "+FONT,color:"#cfd8cf",marginTop:2}}>{sub}</div>
    </div>
    {onClick&&<IcChevR/>}
  </div>
)
const I=(d)=><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{d}</svg>

// Parte alta della pagina Setup (come nel mockup). Le altre sezioni dell'app restano sotto, nello stesso tema.
export default function Setup({h}){
  const { t, fmtN, unit, setUnit, units, setUnits, keepAwake, setKeepAwake, bright, setBright, temp, alt, visorOn, onVisor, version, onEnv, armCap, armMode, setArmMode, calypsoOn, calypsoName, onCalypso, visorBat } = h
  return (
    <div style={{fontFamily:FONT,color:C.white,margin:"0 -12px"}}>
      <div style={{padding:"0 16px"}}>
        <div style={{display:"flex",alignItems:"center",marginBottom:12}}><Logo/></div>
        <div style={{display:"flex",alignItems:"center",gap:10,font:"700 15px "+FONT,letterSpacing:".1em",textTransform:"uppercase",marginBottom:12}}>
          <span style={{color:C.gold}}>{I(<><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></>)}</span>{t("Setup tiratore")}
        </div>
        <div style={{...card,padding:"12px 14px",marginBottom:10}}>
          <div style={{...lab,marginBottom:8,color:C.white,font:"700 12px "+FONT,letterSpacing:".08em"}}>{t("UNITÀ DI MISURA")}</div>
          <Seg options={[["MRAD","MIL"],["MOA","MOA"]]} value={unit} onChange={setUnit}/>
        </div>
        <div style={{...card,padding:"12px 14px",marginBottom:10}}>
          <div style={{...lab,marginBottom:8,color:C.white,font:"700 12px "+FONT,letterSpacing:".08em"}}>{t("UNITÀ VELOCITÀ")}</div>
          <Seg options={[["metric","m/s"],["imp","fps"]]} value={units} onChange={setUnits}/>
        </div>
        <div style={{...card,padding:"12px 14px",marginBottom:10}}>
          <div style={{...lab,marginBottom:8,color:C.white,font:"700 12px "+FONT,letterSpacing:".08em"}}>{t("UNITÀ DISTANZA")}</div>
          <Seg options={[["metric","m"],["imp","yd"]]} value={units} onChange={setUnits}/>
        </div>
        <div style={{...card,padding:"14px",marginBottom:10,display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}>
          <div><div style={{font:"700 13px "+FONT,letterSpacing:".06em",textTransform:"uppercase"}}>{t("Schermo sempre acceso")}</div>
            <div style={{font:"500 13px "+FONT,color:C.label,marginTop:3}}>{t("Mantiene il display attivo durante la sessione")}</div></div>
          <Toggle on={keepAwake} onChange={setKeepAwake}/>
        </div>
        {armCap&&<div style={{...card,padding:"14px",marginBottom:10,display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}>
          <div><div style={{font:"700 13px "+FONT,letterSpacing:".06em",textTransform:"uppercase"}}>{t("Modalità braccio")}</div>
            <div style={{font:"500 13px "+FONT,color:C.label,marginTop:3}}>{t("Schermo in orizzontale con STAGE, VENTO, MAPPA, SQUADRA")}</div></div>
          <Toggle on={!!armMode} onChange={setArmMode}/>
        </div>}
        <div style={{...card,padding:"12px 14px",marginBottom:10,display:"flex",alignItems:"center",gap:14}}>
          <span style={{color:C.gold}}>{I(<><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></>)}</span>
          <span style={{font:"700 13px "+FONT,letterSpacing:".06em",textTransform:"uppercase"}}>{t("Luminosità")}</span>
          <input type="range" min="30" max="100" value={Math.round(bright*100)} onChange={e=>setBright(+e.target.value/100)} className="ui2-range" style={{flex:1}}/>
        </div>
        <div style={{...lab,margin:"6px 4px 8px"}}>{t("DISPOSITIVI")}</div>
        <div style={{...card,padding:"4px 14px",marginBottom:10}}>
          <DevRow t={t} title={t("Calypso · anemometro")} on={!!calypsoOn} sub={calypsoOn?(calypsoName||"Calypso"):t("Non connesso")} onClick={onCalypso}/>
          <div style={{height:1,background:"rgba(255,255,255,.07)"}}/>
          <DevRow t={t} title={t("Visore Vision")} on={!!visorOn} sub={visorOn?`${t("Connesso")}${visorBat!=null?" · "+t("batteria")+" "+visorBat+"%":""}`:t("Non connesso")} onClick={onVisor}/>
        </div>
        <div style={{...card,marginBottom:10,overflow:"hidden"}}>
          <Row icon={I(<><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></>)} title={t("Condizioni ambientali")} sub={`${fmtN(temp,1)} °C • ${alt} m`} onClick={onEnv}/>
          <Row icon={I(<><path d="M12 3l9 5-9 13L3 8z"/></>)} title={t("Calibrazione sensore")} sub={visorOn?t("Visore collegato"):t("Sensore inclinazione: collega il Visore")} onClick={onVisor}/>
          <Row icon={I(<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>)} title={t("Aggiornamenti")} sub={`B.U.L.L. Ballistic v${version}`}/>
        </div>
        <div style={{font:"700 12px "+FONT,letterSpacing:".12em",color:C.label,textTransform:"uppercase",margin:"18px 2px 10px"}}>{t("Altre impostazioni")}</div>
      </div>
    </div>
  )
}
