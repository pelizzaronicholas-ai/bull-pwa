import React, { useRef, useEffect, useState, useLayoutEffect } from "react"
import "../fonts.css"
import { C, FONT } from "../tokens.js"
import { Logo, IcChevR, IcWind } from "../icons.jsx"
import { card, goldGlow } from "../Page.jsx"
import { useLandscape } from "./useOrient.js"
import { Dial, windWord, useSwipe, sand } from "./armShared.jsx"
import StageEditor from "./StageEditor.jsx"

// STAGE nuova (mockup 1/1/2027), verticale e orizzontale. Stessi dati di Home/Stage: cambia solo la presentazione.
const navB = {height:28,minWidth:28,borderRadius:8,border:"1px solid #8f9328",background:"transparent",color:"#cfd13a",font:"700 13px Inter,sans-serif",cursor:"pointer",padding:0}
const lab = {font:"600 11px "+FONT,letterSpacing:".12em",color:C.label,textTransform:"uppercase"}

const PAGES = [["stage","STAGE"],["vento","VENTO"],["mappa","MAPPA"],["squadra","SQUADRA"]]

function IcStageStand(){
  return (
    <svg width="26" height="22" viewBox="0 0 26 22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 21V9l3-3h14l3 3v12"/><path d="M8 6V3h10v3"/><path d="M8 21v-7h10v7"/><path d="M1 21h24"/>
    </svg>
  )
}

// Barra del gruppo STAGE: STAGE · VENTO · MAPPA · SQUADRA con i pallini di posizione
const icn = {fill:"none",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round",strokeLinejoin:"round"}
const BAR_ICON = {
  stage:()=><IcStageStand/>,
  vento:()=><svg width="26" height="22" viewBox="0 0 26 22" {...icn} aria-hidden="true"><path d="M2 8h13a3 3 0 1 0-3-3"/><path d="M2 13h18a3 3 0 1 1-3 3"/><path d="M2 18h9"/></svg>,
  mappa:()=><svg width="26" height="22" viewBox="0 0 26 22" {...icn} aria-hidden="true"><path d="M2 5l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M8 3v14M14 5v14"/><circle cx="19" cy="9" r="2.2"/></svg>,
  squadra:()=><svg width="26" height="22" viewBox="0 0 26 22" {...icn} aria-hidden="true"><circle cx="13" cy="7" r="3"/><circle cx="5.5" cy="9" r="2.3"/><circle cx="20.5" cy="9" r="2.3"/><path d="M7 19c0-3.5 2.7-6 6-6s6 2.5 6 6zM1.5 18c0-2.5 1.7-4.4 4-4.6M24.5 18c0-2.5-1.7-4.4-4-4.6"/></svg>,
}
export function ArmBar({active, go, land, icons=true}){
  const idx = Math.max(0, PAGES.findIndex(p=>p[0]===active))
  const dots = (
    <div style={{display:"flex",alignItems:"center",gap:land?6:5}} aria-hidden="true">
      {PAGES.map((p,i)=>(
        <span key={p[0]} style={{width:i===idx?9:6,height:i===idx?9:6,borderRadius:"50%",background:i===idx?C.gold:"#3a4a3a",boxShadow:i===idx?`0 0 8px ${C.gold}`:"none"}}/>
      ))}
    </div>
  )
  return (
    <nav style={{flexShrink:0,position:"relative",display:"flex",flexDirection:"column",background:"linear-gradient(180deg,rgba(22,32,24,.92),rgba(6,10,7,.96))",
      borderTop:"1px solid rgba(207,209,58,.22)",boxShadow:"0 -6px 20px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.06)",
      padding:`${land?3:8}px calc(env(safe-area-inset-right,0px) + 8px) calc(env(safe-area-inset-bottom,0px) + ${land?3:6}px) calc(env(safe-area-inset-left,0px) + 8px)`}}>
      <div style={{display:"flex",alignItems:"center",position:"relative"}}>
        {PAGES.map(([k,l],i)=>{
          const on = k===active
          return (
            <React.Fragment key={k}>
              {i===2&&<div style={{flexShrink:0,padding:"0 6px"}}>{dots}</div>}
              <button onClick={()=>go(k)} style={{flex:1,background:"none",border:"none",cursor:"pointer",padding:icons?(land?"3px 2px 4px":"7px 2px 6px"):(land?"4px 2px 5px":"10px 2px 8px"),position:"relative",display:icons?"flex":undefined,flexDirection:"column",alignItems:"center",gap:icons?2:undefined,
                color:on?C.gold:C.tabOff,font:`600 ${land?13:12}px ${FONT}`,letterSpacing:land?".1em":".06em",filter:on?"drop-shadow(0 0 6px rgba(207,209,58,.45))":"none"}}>
                {icons&&BAR_ICON[k]()}
                {l}
                {on&&<span style={{position:"absolute",left:"18%",right:"18%",bottom:land?1:3,height:2,borderRadius:1,background:C.gold,boxShadow:`0 0 8px ${C.gold}`}}/>}
              </button>
            </React.Fragment>
          )
        })}
      </div>
    </nav>
  )
}

// righe bersaglio: T1 150 m, selezionato evidenziato, pallini colpi
function TargetRow({tg, on, land, onClick, many, rowH}){
  return (
    <button onClick={onClick} style={{flex:many?"0 0 auto":1,height:many&&rowH?rowH:undefined,minHeight:many?(rowH||50):0,display:"flex",alignItems:"center",gap:land?12:14,padding:land?"0 12px 0 8px":"0 14px 0 10px",cursor:"pointer",textAlign:"left",
      borderRadius:12,border:on?`1px solid #8f9328`:"1px solid transparent",
      background:on?"linear-gradient(90deg,rgba(207,209,58,.2),rgba(207,209,58,.08))":"transparent",
      boxShadow:on?"0 0 14px rgba(207,209,58,.22), inset 0 0 18px rgba(207,209,58,.08)":"none",color:C.white}}>
      <span style={{width:land?36:34,height:land?36:34,borderRadius:8,flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",
        border:on?`1.5px solid ${C.gold}`:"1.5px solid #3a4438",color:on?C.gold:C.label,background:on?"rgba(207,209,58,.1)":"rgba(255,255,255,.03)",font:`700 ${land?16:15}px ${FONT}`}}>{tg.label}</span>
      <span style={{font:`700 ${land?28:24}px ${FONT}`,letterSpacing:"-.01em",flex:1,whiteSpace:"nowrap",color:on?C.white:"#d9d9c8"}}>{tg.dist}<span style={{font:`600 ${land?17:15}px ${FONT}`,marginLeft:5,color:"#cfd8cf"}}>{tg.unit}</span></span>
      {on&&(
        <span style={{display:"flex",alignItems:"center",gap:7}} aria-label={`${tg.shots||1} colpi`}>
          {Array.from({length:Math.min(4,tg.shots||1)},(_,i)=><span key={i} style={{width:6,height:6,borderRadius:"50%",background:C.gold}}/>)}
          <span style={{width:13,height:13,borderRadius:"50%",border:`2px solid ${C.gold}`,boxShadow:`0 0 8px ${C.gold}`,background:"rgba(207,209,58,.25)"}}/>
        </span>
      )}
    </button>
  )
}

export default function StageBull({h}){
  const { t, fmtN, unit, targets, selIdx, onSelect, stageName, drop, windC, wind, windAngle, windLabelUnit,
    caliber, rifleName, bulletLine, bcModel, bcVal, onOpen, goPage, garaInfo, garaLocked, onGaraStep, garaDraft, onSaveGara, onDeleteGara, toUnit, toM, unitLbl } = h
  const land = useLandscape()
  const [ed, setEd] = useState(false)
  const sw = useSwipe(()=>goPage("vento"), ()=>goPage("home"))
  const uLbl = unit==="MOA"?"MOA":"MRAD"
  const up = drop==null || drop>=0
  const bar = drop==null?0:Math.min(1,Math.abs(drop)/(unit==="MOA"?40:12))
  const wbar = windC==null?0:Math.min(1,Math.abs(windC)/(unit==="MOA"?20:6))
  const big = land ? 58 : 60
  const listRef = useRef(null)
  // in orizzontale le righe restano della dimensione di sempre: 5 visibili, le altre si scorrono con lo slide verso il basso
  const [lh, setLh] = useState(0)
  useLayoutEffect(()=>{ const el = listRef.current; if(!el) return; const m = ()=>setLh(el.clientHeight); m()
    const ro = typeof ResizeObserver!=="undefined" ? new ResizeObserver(m) : null; ro&&ro.observe(el); return ()=>ro&&ro.disconnect() },[land, targets.length>5])
  const rowH = lh ? Math.max(34, Math.floor((lh-4*4-8)/5)) : 0
  useEffect(()=>{ // la riga selezionata resta visibile se ci sono piu' di tre bersagli
    const el = listRef.current?.children[selIdx]
    el?.scrollIntoView?.({block:"nearest"})
  },[selIdx, targets.length])

  const stageCard = (
    <div style={{...card,flex:land?1:"none",padding:land?"8px 8px":"8px 10px 8px",display:"flex",flexDirection:"column",minHeight:0,minWidth:0}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:6,paddingBottom:4}}>
      <button onClick={()=>onOpen("stage")} aria-label={t("Gestisci stage")} style={{background:"none",border:"none",padding:"0 4px",display:"flex",alignItems:"center",gap:8,cursor:"pointer",color:C.gold}}>
        <IcStageStand/><span style={{...lab,color:"#cfd8cf",letterSpacing:".1em"}}>{t("Stage")}</span>
      </button>
        <div data-noswipe="1" style={{display:"flex",alignItems:"center",gap:4,flexShrink:0}}>
          {garaInfo&&<>
            <button onClick={()=>onGaraStep(-1)} disabled={garaLocked} aria-label={t("Stage precedente")} style={navB}>‹</button>
            <span style={{font:"700 12px "+FONT,color:C.white,minWidth:34,textAlign:"center"}}>{garaInfo.idx+1}/{garaInfo.n}</span>
            <button onClick={()=>onGaraStep(1)} disabled={garaLocked} aria-label={t("Stage successivo")} style={navB}>›</button>
          </>}
          <button onClick={()=>setEd(true)} style={{...navB,width:"auto",padding:"0 10px",letterSpacing:".06em"}}>{garaInfo?t("GARA"):t("CREA GARA")}</button>
        </div>
      </div>
      <div ref={listRef} style={{flex:land?1:"0 0 150px",minHeight:0,display:"flex",flexDirection:"column",gap:land?4:2,overflowY:"auto",height:land?undefined:150}} data-noswipe={(land?targets.length>5:targets.length>3)?"1":undefined}>
        {targets.length===0
          ? <div style={{font:"500 13px "+FONT,color:C.label,padding:"10px 6px"}}>{t("Nessuno stage")}</div>
          : targets.map((tg,i)=>(<TargetRow key={i} tg={tg} on={i===selIdx} land={land} many={land?targets.length>5:targets.length>3} rowH={land?rowH:0} onClick={()=>onSelect(i)}/>))}
      </div>
    </div>
  )

  const alzo = (
    <div onClick={()=>onOpen("solver")} style={{...card,flex:1,padding:land?"8px 12px 10px":"10px 14px 12px",display:"flex",flexDirection:"column",minWidth:0,cursor:"pointer"}}>
      <div style={lab}>{t("Alzo")}</div>
      <div style={{flex:1,display:"flex",flexDirection:"column",justifyContent:"center",minHeight:0}}>
        <div style={{font:`800 ${big}px ${FONT}`,lineHeight:1,color:C.gold,letterSpacing:"-.01em"}}>{drop==null?"—":fmtN(Math.abs(drop),2)}</div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
          <span style={{font:"800 22px "+FONT,color:C.gold}}>{drop!=null&&!up?"↓ ":""}{uLbl}</span>
          {land&&<span style={{color:C.gold,font:"600 12px "+FONT}}>▲ {drop==null?"—":fmtN(Math.abs(drop),2)}</span>}
        </div>
      </div>
      <div style={{position:"relative",height:4,borderRadius:2,background:"#2a2a10",marginTop:6,overflow:"visible"}}>
        <div style={{width:`${bar*100}%`,height:"100%",borderRadius:2,background:`linear-gradient(90deg,${C.goldBtn},${C.gold})`}}/>
        {!land&&<span style={{position:"absolute",top:-4,left:`${bar*100}%`,width:2,height:12,background:C.gold,opacity:.9}}/>}
      </div>
    </div>
  )

  const deriva = (
    <div onClick={()=>onOpen("wind")} style={{...card,flex:1,padding:land?"8px 12px 10px":"10px 14px 12px",display:"flex",flexDirection:"column",minWidth:0,cursor:"pointer"}}>
      <div style={lab}>{t("Deriva")}</div>
      <div style={{flex:1,display:"flex",flexDirection:"column",justifyContent:"center",minHeight:0}}>
        <div style={{font:`800 ${big}px ${FONT}`,lineHeight:1,color:sand,letterSpacing:"-.01em"}}>{windC==null?"—":fmtN(Math.abs(windC),1)}</div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
          <span style={{font:"800 22px "+FONT,color:sand}}>{uLbl}</span>
          {land&&<span style={{color:C.gold,font:"600 12px "+FONT,display:"flex",alignItems:"center",gap:4}}>{windC!=null&&windC<0?"↖":"↗"} {windC==null?"—":fmtN(Math.abs(windC),1)} <IcChevR/></span>}
        </div>
      </div>
      <div style={{height:4,borderRadius:2,background:"#1a221b",marginTop:6,overflow:"hidden"}}><div style={{width:`${wbar*100}%`,height:"100%",background:"linear-gradient(90deg,#8d978d,#f6f4e9)"}}/></div>
    </div>
  )

  const windHead = (
    <div style={{alignSelf:"stretch"}}>
      <div style={{...lab,display:"flex",alignItems:"center",gap:6}}><IcWind/>{t("Vento")}</div>
      <div style={{marginTop:land?4:2}}><span style={{font:"800 "+(land?38:36)+"px "+FONT,lineHeight:1}}>{fmtN(wind,1)}</span><span style={{font:"700 16px "+FONT,color:C.gold,marginLeft:5}}>{windLabelUnit}</span></div>
      <div style={{font:"600 13px "+FONT,color:"#cfd8cf",marginTop:land?2:4}}>{windWord(windAngle,t)} <span style={{color:C.gold}}>→</span></div>
    </div>
  )

  const windLand = (
    <div onClick={()=>goPage("vento")} style={{...card,flex:1,padding:"10px 12px",cursor:"pointer",display:"flex",flexDirection:"column",gap:6,minWidth:0}}>
      {windHead}
      <div style={{height:1,background:"rgba(207,209,58,.35)"}}/>
      <div style={{flex:1,minHeight:0,width:"100%",containerType:"size",display:"flex",alignItems:"center",justifyContent:"center"}}><div style={{width:"min(100cqw,100cqh)",height:"min(100cqw,100cqh)"}}><Dial angle={windAngle}/></div></div>
    </div>
  )

  const windPortWind = (
    <div onClick={()=>goPage("vento")} style={{...card,flex:1,padding:"10px 12px",cursor:"pointer",minWidth:0}}>{windHead}</div>
  )
  const windPortDial = (
    <div onClick={()=>goPage("vento")} style={{...card,flex:1,padding:8,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",minWidth:0}}><div style={{width:116,height:116}}><Dial angle={windAngle}/></div></div>
  )

  const profileLand = (
    <div onClick={()=>onOpen("profiles")} style={{...card,padding:"8px 10px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,cursor:"pointer",minWidth:0}}>
      <div style={{minWidth:0}}>
        <div style={{font:"800 18px "+FONT,color:C.gold,lineHeight:1.1}}>{caliber}</div>
        <div style={{font:"500 10px "+FONT,color:"#b9c2b4",lineHeight:1.25}}>{bulletLine}</div>
      </div>
      <span style={{border:`1px solid ${C.goldBtn}`,borderRadius:8,padding:"2px 6px",font:"700 10px "+FONT,color:C.gold,whiteSpace:"nowrap",flexShrink:0}}>BC {bcModel} {fmtN(bcVal,3)}</span>
    </div>
  )
  const profilePort = (
    <div onClick={()=>onOpen("profiles")} style={{...card,padding:"9px 14px",display:"flex",alignItems:"center",gap:10,cursor:"pointer",minWidth:0}}>
      <span style={{width:9,height:9,borderRadius:"50%",background:C.gold,boxShadow:`0 0 8px ${C.gold}`,flexShrink:0}}/>
      <span style={{font:"700 16px "+FONT,color:C.gold}}>{caliber}</span>
      <span style={{color:C.label}}>·</span>
      <span style={{font:"600 16px "+FONT,color:C.white,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{rifleName||t("Fucile non impostato")}</span>
    </div>
  )

  const bg = `radial-gradient(120% 60% at 50% 0%,#0b1a10 0%,${C.screenBg} 40%,${C.screenBg2} 100%)`
  const safeTop = "calc(env(safe-area-inset-top,0px) + "
  return (
    <div {...sw} style={{position:"relative",height:"100%",minHeight:"100%",display:"flex",flexDirection:"column",fontFamily:FONT,color:C.white,background:bg}}>
      {land ? (
        <div style={{flex:1,minHeight:0,display:"grid",gap:8,gridTemplateColumns:"1.15fr 1.2fr 1fr",padding:`${safeTop}6px) calc(env(safe-area-inset-right,0px) + 10px) 6px calc(env(safe-area-inset-left,0px) + 10px)`}}>
          <div style={{display:"flex",flexDirection:"column",gap:8,minHeight:0,minWidth:0}}>
            <div><Logo h={24}/></div>
            {stageCard}
            {profileLand}
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:8,minHeight:0,minWidth:0}}>{alzo}{deriva}</div>
          <div style={{display:"flex",flexDirection:"column",minHeight:0,minWidth:0}}>{windLand}</div>
        </div>
      ) : (
        <div style={{flex:1,minHeight:0,overflowY:"auto",WebkitOverflowScrolling:"touch",display:"flex",flexDirection:"column",gap:8,padding:`${safeTop}8px) 12px 8px`}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <Logo h={28}/>
            <span style={{font:"600 15px "+FONT,letterSpacing:".2em",color:C.white,borderBottom:`2px solid ${C.gold}`,paddingBottom:3,textTransform:"uppercase"}}>{t("Stage")}</span>
          </div>
          {stageCard}
          {alzo}
          {deriva}
          <div style={{display:"flex",gap:8}}>{windPortWind}{windPortDial}</div>
          {profilePort}
        </div>
      )}
      <ArmBar active="stage" go={goPage} land={land}/>
      {ed&&<StageEditor t={t} land={land} initial={garaDraft} toUnit={toUnit} toM={toM} unitLbl={unitLbl} onSave={onSaveGara} onDelete={onDeleteGara} onClose={()=>setEd(false)}/>}
    </div>
  )
}
