import React, { useState } from "react"
import "../fonts.css"
import { C, FONT } from "../tokens.js"
import { Logo, IcChevR, IcPlay, IcStop, IcWind } from "../icons.jsx"
import TabBar from "../TabBar.jsx"
import { card, goldGlow } from "../Page.jsx"
import { useLandscape } from "./useOrient.js"

// HOME nuova (mockup 1/1/2027), verticale e orizzontale. Stessi dati di ui2/Home.jsx: cambia solo la presentazione.
const lab = {font:"600 11px "+FONT,letterSpacing:".12em",color:C.label,textTransform:"uppercase"}
const sand = "#e9e7d8"

function IcRifle(){
  return (
    <svg width="34" height="16" viewBox="0 0 34 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 6h20l2-2h6v3h3v2h-9l-2 5h-3l1-5H8l-3 3H2z"/>
    </svg>
  )
}

// Quadrante vento: Nord in alto e fisso, freccia all'angolo del vento
function Dial({angle, size}){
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

function windWord(angle, t){
  const a = ((angle%360)+360)%360
  if(a>=22.5&&a<157.5) return t("Da destra")
  if(a>=202.5&&a<337.5) return t("Da sinistra")
  return a<22.5||a>=337.5 ? t("Frontale") : t("Di coda")
}

// Pannello distanza: tastierino, passi −10 −5 −1 +1 +5 +10, comando vocale
function DistPanel({h, onClose}){
  const { t, distShown, distUnit, onDist, onStepDist } = h
  const [draft, setDraft] = useState("")
  const commit = ()=>{ if(draft!=="") onDist(+draft); setDraft("") }
  const steps = [-10,-5,-1,1,5,10]
  return (
    <div onClick={onClose} style={{position:"absolute",inset:0,zIndex:30,background:"rgba(2,6,3,.72)",display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div onClick={e=>e.stopPropagation()} style={{...card,...goldGlow,width:"100%",maxWidth:420,padding:"14px 14px 12px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
          <span style={lab}>{t("Distanza")}</span>
          <button onClick={onClose} aria-label={t("Chiudi")} style={{background:"none",border:"none",color:C.white,font:"600 20px "+FONT,cursor:"pointer",padding:"0 4px"}}>×</button>
        </div>
        <label style={{display:"flex",alignItems:"baseline",justifyContent:"center",gap:8,borderBottom:`1px solid ${C.border}`,paddingBottom:8,marginBottom:10}}>
          <input type="text" inputMode="numeric" pattern="[0-9]*" aria-label={t("Distanza in metri")}
            value={draft} placeholder={String(distShown)}
            onChange={e=>setDraft(e.target.value.replace(/\D/g,"").slice(0,4))}
            onKeyDown={e=>{if(e.key==="Enter"){commit();onClose()}}}
            onBlur={commit}
            style={{width:150,border:0,background:"transparent",outline:0,textAlign:"right",font:"800 46px "+FONT,color:C.white,padding:0}}/>
          <span style={{font:"700 20px "+FONT,color:C.gold}}>{distUnit}</span>
        </label>
        <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:6,marginBottom:10}}>
          {steps.map(d=>(
            <button key={d} aria-label={`${d>0?"+":""}${d} ${distUnit}`} onClick={()=>{setDraft("");onStepDist(d)}}
              style={{height:44,borderRadius:10,border:"1px solid #3a4a3a",background:"#0a120c",color:C.white,font:"700 15px "+FONT,cursor:"pointer"}}>{d>0?"+":"−"}{Math.abs(d)}</button>
          ))}
        </div>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
          <span style={{font:"500 12px "+FONT,color:C.label}}>{t("A voce")}: «Bull, distanza 200»</span>
          <button onClick={()=>{commit();h.onOpen("solver");onClose()}} style={{background:"none",border:`1px solid ${C.goldBtn}`,borderRadius:10,color:C.gold,font:"700 12px "+FONT,letterSpacing:".06em",padding:"7px 10px",cursor:"pointer"}}>{t("SOLVER")}</button>
        </div>
      </div>
    </div>
  )
}

export default function HomeBull({h}){
  const { t, fmtN, unit, sol, distShown, distUnit, profileName, caliber, bcModel, bcVal,
    wind, windAngle, windLabelUnit, onOpen, goTab, timerShown, timerRunning, onTimer,
    onToggleTimer, stageLabel, homeCard, onDist, rifleName, bulletLine } = h
  const land = useLandscape()
  const [distOpen, setDistOpen] = useState(false)
  const conv = unit==="MOA"?1:1/3.4377
  const drop = sol? sol.dropMoa*conv : null
  const windC = sol? sol.windMoa*conv : null
  const up = drop==null || drop>=0
  const bar = drop==null?0:Math.min(1,Math.abs(drop)/(unit==="MOA"?40:12))
  const uLbl = unit==="MOA"?"MOA":"MRAD"
  const subName = profileName.startsWith(caliber)&&profileName.length>caliber.length ? profileName.slice(caliber.length).trim() : profileName
  const big = land ? 50 : 56

  const profile = (
    <div onClick={()=>goTab("profiles")} style={{...card,flex:1,position:"relative",padding:land?"8px 12px 8px 14px":"10px 14px 10px 16px",cursor:"pointer",overflow:"hidden",display:"flex",flexDirection:"column",justifyContent:"space-between",minWidth:0}}>
      <div>
        <div style={lab}>{t("Profilo attivo")}</div>
        <div style={{font:`800 ${land?34:38}px ${FONT}`,lineHeight:1.05,color:C.gold,whiteSpace:"nowrap"}}>{caliber}</div>
        <div style={{font:"500 12px "+FONT,color:"#b9c2b4",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{bulletLine||subName}</div>
        <span style={{display:"inline-block",marginTop:6,border:`1px solid ${C.goldBtn}`,borderRadius:8,padding:"2px 8px",font:"700 11px "+FONT,color:C.gold,whiteSpace:"nowrap"}}>BC {bcModel} {fmtN(bcVal,3)}</span>
      </div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,color:C.white,font:"600 13px "+FONT}}>
        <span style={{display:"flex",alignItems:"center",gap:8,minWidth:0}}><IcRifle/><span style={{whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",color:rifleName?C.white:C.label}}>{rifleName||t("Fucile non impostato")}</span></span>
        <IcChevR/>
      </div>
    </div>
  )

  const solution = (
    <div style={{...card,flex:1,padding:land?"8px 10px":"10px 12px",display:"flex",flexDirection:"column",minWidth:0}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
        <span style={lab}>{t("Soluzione")}</span>
        <button onClick={()=>setDistOpen(true)} aria-label={t("Modifica distanza")} style={{background:"none",border:"none",borderBottom:`2px solid ${C.gold}`,color:C.white,font:"700 17px "+FONT,cursor:"pointer",padding:"0 2px"}}>{distShown}<span style={{fontSize:12,marginLeft:3,color:"#cfd8cf"}}>{distUnit}</span></button>
      </div>
      <div style={{flex:1,display:"grid",gridTemplateColumns:"1.15fr 1fr",gap:8,alignItems:"center"}}>
        <div onClick={()=>onOpen("solver")} style={{cursor:"pointer"}}>
          <div style={lab}>{t("Alzo")}</div>
          <div style={{font:`800 ${big}px ${FONT}`,lineHeight:1,color:C.gold,letterSpacing:"-.01em"}}>{drop==null?"—":fmtN(Math.abs(drop),2)}</div>
          <div style={{font:"800 18px "+FONT,color:C.gold}}>{drop!=null&&!up?"↓ ":""}{uLbl}</div>
          <div style={{height:4,borderRadius:2,background:"#2a2a10",marginTop:8,overflow:"hidden"}}><div style={{width:`${bar*100}%`,height:"100%",background:`linear-gradient(90deg,${C.goldBtn},${C.gold})`}}/></div>
        </div>
        <div>
          <div style={lab}>{t("Deriva")}</div>
          <div style={{font:`800 ${big}px ${FONT}`,lineHeight:1,color:sand,letterSpacing:"-.01em"}}>{windC==null?"—":fmtN(Math.abs(windC),1)}</div>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
            <span style={{font:"800 18px "+FONT,color:sand}}>{uLbl}</span>
            {land&&<button onClick={()=>onOpen("wind")} aria-label={t("Vento")} style={{background:"none",border:"none",cursor:"pointer",padding:0,color:C.gold,font:"600 12px "+FONT,display:"flex",alignItems:"center",gap:4}}>{windC!=null&&windC<0?"↖":"↗"} {windC==null?"—":fmtN(Math.abs(windC),1)} <IcChevR/></button>}
          </div>
          <div style={{height:4,borderRadius:2,background:"#1a221b",marginTop:8,overflow:"hidden"}}><div style={{width:`${windC==null?0:Math.min(1,Math.abs(windC)/(unit==="MOA"?20:6))*100}%`,height:"100%",background:"linear-gradient(90deg,#8d978d,#f6f4e9)"}}/></div>
        </div>
      </div>
    </div>
  )

  const windCard = (
    <div onClick={()=>onOpen("wind")} style={{...card,flex:1,padding:"8px 10px",cursor:"pointer",display:"flex",flexDirection:land?"column":"row",alignItems:"center",justifyContent:"space-between",gap:6,minWidth:0}}>
      <div style={{alignSelf:"stretch"}}>
        <div style={{...lab,display:"flex",alignItems:"center",gap:6}}><IcWind/>{t("Vento")}</div>
        <div style={{marginTop:2}}><span style={{font:"800 "+(land?30:40)+"px "+FONT,lineHeight:1}}>{fmtN(wind,1)}</span><span style={{font:"700 15px "+FONT,color:C.gold,marginLeft:4}}>{windLabelUnit}</span></div>
        <div style={{font:"600 12px "+FONT,color:"#cfd8cf"}}>{windWord(windAngle,t)} →</div>
      </div>
      <div style={{flex:land?1:"none",minHeight:0,width:land?"100%":128,height:land?"auto":128,containerType:"size",display:"flex",alignItems:"center",justifyContent:"center"}}><div style={{width:"min(100cqw,100cqh)",height:"min(100cqw,100cqh)"}}><Dial angle={windAngle}/></div></div>
    </div>
  )

  const timer = (
    <div style={{...card,padding:"8px 10px",display:"flex",alignItems:"center",gap:10,minWidth:0}}>
      <button onClick={onToggleTimer} aria-label={timerRunning?"Stop":"Start"} style={{width:38,height:38,borderRadius:"50%",border:`1px solid ${C.goldBtn}`,background:"#1d1d0a",color:C.gold,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",flexShrink:0}}>{timerRunning?<IcStop/>:<IcPlay/>}</button>
      <div onClick={onTimer} style={{cursor:"pointer",minWidth:0}}>
        <div style={lab}>{t("Timer")}</div>
        <div style={{font:"800 "+(land?30:34)+"px "+FONT,lineHeight:1,color:C.gold}}>{timerShown}</div>
        <div style={{font:"600 11px "+FONT,color:C.label,letterSpacing:".08em",textTransform:"uppercase"}}>{t("Stage")} · {stageLabel}</div>
      </div>
    </div>
  )

  const rangeCard = (
    <div style={{...card,padding:"8px 10px",minWidth:0}}>
      <div style={lab}>{t("Range card personalizzata")}</div>
      <div style={{display:"grid",gridTemplateColumns:`repeat(${homeCard.length||5},1fr)`,gap:6,marginTop:6}}>
        {homeCard.map(r=>(
          <button key={r.dist} onClick={()=>onDist(r.dist)} style={{height:land?44:52,borderRadius:10,cursor:"pointer",border:r.on?`1.5px solid ${C.gold}`:"1px solid #22362a",background:r.on?"rgba(207,209,58,.12)":"#0a120c",
            color:r.on?C.gold:sand,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:1,font:"600 12px "+FONT}}>
            <span style={{color:r.on?C.white:C.label}}>{r.dist} {distUnit}</span>
            <span style={{font:"700 "+(land?17:19)+"px "+FONT,color:r.on?C.gold:C.gold}}>{r.val}</span>
          </button>
        ))}
      </div>
    </div>
  )

  const head = (
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}><Logo h={land?24:28}/></div>
  )

  return (
    <div style={{position:"relative",height:"100%",minHeight:"100%",display:"flex",flexDirection:"column",fontFamily:FONT,color:C.white,
      background:`radial-gradient(120% 60% at 50% 0%,#0b1a10 0%,${C.screenBg} 40%,${C.screenBg2} 100%)`}}>
      {land ? (
        <div style={{flex:1,minHeight:0,display:"grid",gap:8,padding:"calc(env(safe-area-inset-top,0px) + 6px) calc(env(safe-area-inset-right,0px) + 10px) 6px calc(env(safe-area-inset-left,0px) + 10px)",
          gridTemplateColumns:"0.9fr 1.55fr 1fr",gridTemplateRows:"auto 1fr auto",alignItems:"stretch",gridTemplateAreas:'"logo sol wind" "prof sol wind" "timer range range"'}}>
          <div style={{gridArea:"logo"}}>{head}</div>
          <div style={{gridArea:"prof",display:"flex",flexDirection:"column"}}>{profile}</div>
          <div style={{gridArea:"sol",display:"flex",flexDirection:"column"}}>{solution}</div>
          <div style={{gridArea:"wind",display:"flex",flexDirection:"column"}}>{windCard}</div>
          <div style={{gridArea:"timer"}}>{timer}</div>
          <div style={{gridArea:"range"}}>{rangeCard}</div>
        </div>
      ) : (
        <div style={{flex:1,minHeight:0,overflowY:"auto",WebkitOverflowScrolling:"touch",display:"flex",flexDirection:"column",gap:8,padding:"calc(env(safe-area-inset-top,0px) + 8px) 12px 8px"}}>
          {head}
          {profile}
          {solution}
          {windCard}
          {timer}
          {rangeCard}
        </div>
      )}
      <div className={land?"armnav-land":undefined}><TabBar active="home" goTab={goTab} hasSession={false} t={t}/></div>
      {distOpen&&<DistPanel h={h} onClose={()=>setDistOpen(false)}/>}
    </div>
  )
}
