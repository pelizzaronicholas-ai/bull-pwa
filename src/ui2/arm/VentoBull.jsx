import React, { useRef } from "react"
import "../fonts.css"
import { C, FONT } from "../tokens.js"
import { Logo, IcWind } from "../icons.jsx"
import { card } from "../Page.jsx"
import { useLandscape } from "./useOrient.js"
import { useSwipe, windWord } from "./armShared.jsx"
import { ArmBar } from "./StageBull.jsx"

// VENTO nuova (mockup 1/1/2027), verticale e orizzontale. Stessi dati del vento dell'app: cambia solo la presentazione.
const lab = {font:"600 11px "+FONT,letterSpacing:".12em",color:C.label,textTransform:"uppercase"}

// Bussola grande: Nord fisso in alto; tocco o trascinamento = direzione manuale (passo 5°)
function BigCompass({angle, onAngle, bearing}){
  const a = Number.isFinite(angle)?angle:0
  const ref = useRef(null)
  const drag = useRef(false)
  const setFrom = e=>{
    const r = ref.current.getBoundingClientRect()
    const dx = e.clientX-(r.left+r.width/2), dy = e.clientY-(r.top+r.height/2)
    if(Math.hypot(dx,dy) < r.width*0.05) return
    let d = Math.atan2(dx,-dy)*180/Math.PI
    d = Math.round(((d%360)+360)%360/5)*5%360
    onAngle(d)
  }
  const ticks = Array.from({length:180},(_,i)=>i*2)
  // l'etichetta dei gradi si sposta di lato se la bandierina della direzione di tiro è vicina
  const diff = bearing!=null ? ((a-bearing+540)%360)-180 : 999
  const la = Math.abs(diff)<24 ? a+(diff>=0?1:-1)*(24-Math.abs(diff)+8) : a
  const rad = (la-90)*Math.PI/180
  const lx = Math.cos(rad)*104, ly = Math.sin(rad)*104
  const right = Math.cos(rad) >= 0
  return (
    <svg ref={ref} data-noswipe="1" viewBox="-130 -130 260 260" role="img" aria-label="Direzione vento"
      onPointerDown={e=>{drag.current=true;e.currentTarget.setPointerCapture?.(e.pointerId);setFrom(e)}}
      onPointerMove={e=>{if(drag.current)setFrom(e)}}
      onPointerUp={()=>{drag.current=false}} onPointerCancel={()=>{drag.current=false}}
      style={{width:"100%",height:"100%",display:"block",touchAction:"none",cursor:"pointer"}}>
      <circle r="96" fill="#060b08" stroke="#26362a" strokeWidth="1.4"/>
      <circle r="74" fill="none" stroke="#17241a" strokeWidth="1"/>
      <circle r="52" fill="none" stroke="#17241a" strokeWidth="1"/>
      <circle r="30" fill="none" stroke="#17241a" strokeWidth="1"/>
      <line x1="0" y1="-92" x2="0" y2="92" stroke="#17241a" strokeWidth="1"/>
      {ticks.map(d=>{
        const big = d%90===0, mid = d%30===0, ten = d%10===0
        return <line key={d} x1="0" y1="-96" x2="0" y2={big?-83:mid?-87:ten?-90:-93} stroke={big?"#d6d8c8":mid?"#8a968a":ten?"#586558":"#34423a"} strokeWidth={big?2.2:mid?1.6:1} transform={`rotate(${d})`}/>
      })}
      <line x1="-96" y1="0" x2="-83" y2="0" stroke={C.gold} strokeWidth="2.6"/>
      <text y="-62" textAnchor="middle" fill="#ece9d8" style={{font:"600 17px "+FONT}}>N</text>
      <text y="70" textAnchor="middle" fill="#ece9d8" style={{font:"600 17px "+FONT}}>S</text>
      <text x="-104" y="6" textAnchor="end" fill="#ece9d8" style={{font:"600 15px "+FONT}}>W</text>
      <line x1="-80" y1="0" x2="80" y2="0" stroke={C.gold} strokeWidth="1" strokeDasharray="3 3" opacity=".75"/>
      {bearing!=null&&<g transform={`rotate(${bearing})`}>
        <line x1="0" y1="-96" x2="0" y2="-112" stroke="#ff4d3d" strokeWidth="2"/>
        <path d="M0 -112 L15 -106 L0 -100 Z" fill="#ff4d3d"/>
      </g>}
      <g transform={`rotate(${a-90})`} style={{filter:`drop-shadow(0 0 6px ${C.gold})`}}>
        <path d="M0 -2.2 L66 -3.4 L86 0 L66 3.4 L0 2.2 Z" fill={C.gold}/>
      </g>
      <circle r="12" fill="none" stroke={C.gold} strokeWidth="2.4" style={{filter:`drop-shadow(0 0 7px ${C.gold})`}}/>
      <circle r="6.5" fill={C.gold}/>
      <text x={lx} y={ly+5} textAnchor={right?"start":"end"} fill="#ece9d8" style={{font:"600 15px "+FONT}}>{Math.round(a)}°</text>
    </svg>
  )
}

function IcSignal(){
  return <svg width="20" height="16" viewBox="0 0 24 20" fill="none" stroke={C.gold} strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 8a11 11 0 0116 0M7 12a7 7 0 0110 0M10 16a3 3 0 014 0"/><circle cx="12" cy="19" r=".8" fill={C.gold}/></svg>
}

export default function VentoBull({h}){
  const { t, fmtN, wind, windAngle, windLabelUnit, connected, auto, deviceName, onAngle, onAuto, onOpenWind, goPage, refAbs, bearing, onRef, onBearing } = h
  const land = useLandscape()
  const sw = useSwipe(()=>goPage("mappa"), ()=>goPage("stage"))
  const ang = Math.round((((refAbs?windAngle+bearing:windAngle)%360)+360)%360)

  const windCard = (
    <div onClick={onOpenWind} style={{...card,borderRadius:10,padding:land?"8px 12px 8px":"10px 14px 10px",cursor:"pointer"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span style={{...lab,display:"flex",alignItems:"center",gap:6}}><IcWind/>{t("Vento")}</span>
        <span style={{...lab,color:"#6f7d6f"}}>{t("Vento")}</span>
      </div>
      <div style={{marginTop:land?0:2}}><span style={{font:`800 ${land?46:50}px ${FONT}`,lineHeight:1.05,color:C.gold}}>{fmtN(wind,1)}</span><span style={{font:"700 18px "+FONT,color:C.gold,marginLeft:6}}>{windLabelUnit}</span></div>
      <div style={{font:"600 14px "+FONT,color:"#cfd8cf"}}>{windWord(windAngle,t).replace(/^Da (\w)/i,(m,c)=>"da "+c.toUpperCase()).replace(/^Di (\w)/i,(m,c)=>"di "+c.toUpperCase())} <span style={{color:C.gold}}>→</span></div>
    </div>
  )
  const row = (l,v)=>(
    <div style={{...card,borderRadius:8,padding:land?"7px 12px":"9px 14px",display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
      <span style={{...lab,color:"#8a968a"}}>{l}</span>
      <span style={{font:"700 22px "+FONT,color:C.white}}>{v}</span>
    </div>
  )
  const autoBlock = (
    <div style={{padding:"2px 2px"}}>
      <button onClick={auto||!connected?undefined:onAuto} aria-label={auto?"AUTO":t("Torna in automatico")}
        style={{display:"inline-flex",alignItems:"center",gap:8,background:"rgba(207,209,58,.08)",border:`1.5px solid ${C.gold}`,borderRadius:22,padding:"4px 14px 4px 10px",color:C.gold,font:"700 20px "+FONT,cursor:auto||!connected?"default":"pointer",boxShadow:"0 0 12px rgba(207,209,58,.25)"}}>
        <span style={{width:8,height:8,borderRadius:"50%",background:auto?C.gold:"transparent",border:`2px solid ${C.gold}`}}/>{auto?"AUTO":t("MANUALE")}
      </button>
      <div style={{display:"flex",alignItems:"center",gap:8,marginTop:6}}>
        {connected&&<IcSignal/>}
        <div>
          <div style={{font:"600 14px "+FONT,color:"#cfd8cf"}}>{connected?<>Windmeter <span style={{color:C.gold}}>{t("collegato")}</span></>:t("Nessun windmeter collegato")}</div>
          <div style={{font:"500 11px "+FONT,color:C.label}}>{auto?t("tocca il quadrante per correzione manuale"):connected?t("tocca AUTO per tornare al windmeter"):t("tocca il quadrante per impostare la direzione")}</div>
        </div>
      </div>
    </div>
  )
  const pill = (on,label,f,dis)=>(
    <button onClick={f} disabled={dis} style={{flex:1,font:"700 12px "+FONT,letterSpacing:".08em",padding:land?"2px 4px":"7px 4px",borderRadius:8,cursor:dis?"default":"pointer",border:`1px solid ${on?C.gold:"#2a3a2c"}`,color:on?"#0a0f0a":dis?"#5a665a":C.gold,background:on?C.gold:"transparent"}}>{label}</button>
  )
  const stepBtn = (lbl,d)=><button onClick={()=>onBearing(bearing+d)} style={{width:land?38:44,font:"700 13px "+FONT,padding:land?"1px 0":"6px 0",borderRadius:7,border:"1px solid #2a3a2c",color:C.gold,background:"transparent",cursor:"pointer"}}>{lbl}</button>
  const refBlock = onRef ? (
    <div style={{display:"flex",flexDirection:"column",gap:land?3:6}}>
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        <span style={{...lab,color:"#8a968a",whiteSpace:"nowrap"}}>{t("Riferimento")}</span>
        <div style={{display:"flex",gap:6,flex:1}}>{pill(!refAbs,t("RELATIVO"),()=>onRef(false),false)}{pill(!!refAbs,t("ASSOLUTO"),()=>onRef(true),auto)}</div>
      </div>
      {refAbs&&<div style={{display:"flex",alignItems:"center",gap:8}}>
        <span style={{...lab,color:"#ff6b5a",whiteSpace:"nowrap"}}>{t("Direzione tiro")}</span>
        <span style={{font:"700 18px "+FONT,color:C.white,minWidth:46}}>{String(Math.round(bearing)).padStart(3,"0")}°</span>
        <div style={{display:"flex",gap:5}}>{stepBtn("−10",-10)}{stepBtn("−1",-1)}{stepBtn("+1",1)}{stepBtn("+10",10)}</div>
      </div>}
    </div>
  ) : null
  const info = (
    <div style={{display:"flex",flexDirection:"column",gap:land?6:8,minWidth:0}}>
      {windCard}
      {row(t("Direzione"), `${ang}°`)}
      {autoBlock}
      {refBlock}
    </div>
  )
  const compass = <div style={{width:"100%",height:"100%",containerType:"size",display:"flex",alignItems:"center",justifyContent:"center"}}><div style={{width:"min(100cqw,100cqh)",height:"min(100cqw,100cqh)"}}><BigCompass angle={refAbs?windAngle+bearing:windAngle} onAngle={onAngle} bearing={refAbs?bearing:null}/></div></div>
  const bg = `radial-gradient(120% 60% at 50% 0%,#0b1a10 0%,${C.screenBg} 40%,${C.screenBg2} 100%)`
  return (
    <div {...sw} style={{position:"relative",height:"100%",minHeight:"100%",display:"flex",flexDirection:"column",fontFamily:FONT,color:C.white,background:bg}}>
      {land ? (
        <div style={{flex:1,minHeight:0,display:"grid",gap:10,gridTemplateColumns:"1fr 1.05fr",padding:"calc(env(safe-area-inset-top,0px) + 6px) calc(env(safe-area-inset-right,0px) + 10px) 6px calc(env(safe-area-inset-left,0px) + 10px)"}}>
          <div style={{display:"flex",flexDirection:"column",gap:8,minHeight:0,minWidth:0}}><div><Logo h={24}/></div>{info}</div>
          <div style={{minHeight:0,minWidth:0}}>{compass}</div>
        </div>
      ) : (
        <div style={{flex:1,minHeight:0,overflowY:"auto",WebkitOverflowScrolling:"touch",display:"flex",flexDirection:"column",gap:8,padding:"calc(env(safe-area-inset-top,0px) + 8px) 12px 8px"}}>
          <Logo h={28}/>
          {info}
          <div style={{flex:1,minHeight:260}}>{compass}</div>
        </div>
      )}
      <ArmBar active="vento" go={goPage} land={land}/>
    </div>
  )
}
