import React from "react"
import { C, FONT } from "./tokens.js"
import { card, goldGlow, lab, Head } from "./Page.jsx"
import { IcPlay } from "./icons.jsx"

// Icone bersaglio (tipo opzionale sul bersaglio: circle | square | figure | steel)
const Tgt=({type,size=56})=>{
  const s={fill:"none",stroke:"#cfd8cf",strokeWidth:1.6}
  return (
    <svg width={size} height={size} viewBox="0 0 60 60" aria-hidden="true">
      {type==="figure"? <g {...s}><circle cx="30" cy="14" r="7"/><path d="M16 52c0-14 6-22 14-22s14 8 14 22z"/></g>
      : type==="square"? <g {...s}><rect x="8" y="8" width="44" height="44"/><rect x="19" y="19" width="22" height="22"/><circle cx="30" cy="30" r="3" fill="#cfd8cf"/></g>
      : type==="steel"? <g {...s}><circle cx="30" cy="30" r="20"/><circle cx="30" cy="30" r="3" fill="#cfd8cf"/></g>
      : <g {...s}><circle cx="30" cy="30" r="25"/><circle cx="30" cy="30" r="17"/><circle cx="30" cy="30" r="9"/><circle cx="30" cy="30" r="2.5" fill="#cfd8cf"/></g>}
    </svg>
  )
}
const TYPE_LABEL={circle:"Circolare",square:"Quadrato",figure:"Figurina",steel:"Steel"}
const Flag=()=><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>
const Check=()=><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#9cce5c" strokeWidth="2.2"><circle cx="12" cy="12" r="10"/><path d="M7 12.5l3.5 3.5 6-7" strokeLinecap="round" strokeLinejoin="round"/></svg>

function Ring({pct,children}){
  const R=24,Cc=2*Math.PI*R
  return (
    <div style={{position:"relative",width:62,height:62}}>
      <svg width="62" height="62" viewBox="0 0 62 62"><circle cx="31" cy="31" r={R} fill="none" stroke="#2a2310" strokeWidth="5"/>
        <circle cx="31" cy="31" r={R} fill="none" stroke={C.gold} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${Cc*pct} ${Cc}`} transform="rotate(-90 31 31)"/></svg>
    </div>
  )
}

export default function Stage({h}){
  const { t, stages, onSel, stage, done, activeIdx, par, parLeft, state, onAction, onStop, onList, totalShots, shotsLeft, curShots, cant } = h
  const ts = stage?.targets||[]
  const mmss = s=>`${String(Math.floor(s/60)).padStart(2,"0")}:${String(Math.max(0,Math.floor(s%60))).padStart(2,"0")}`
  const w0 = activeIdx>=3 ? activeIdx-2 : 0   // finestra miniature: segue il bersaglio attivo
  const pct = par? Math.max(0,Math.min(1,(parLeft??par)/par)):1
  return (
    <div style={{fontFamily:FONT,color:C.white,margin:"0 -12px"}}>
      <div style={{padding:"0 16px"}}>
        <Head title={t("Stage / Range")} right={<span style={{color:C.gold}}><Flag/></span>}/>
        <div style={{display:"flex",gap:8,overflowX:"auto",paddingBottom:10,marginBottom:2}}>
          {(stages||[]).map(x=>(<button key={x.id} onClick={()=>onSel(x.id)} style={{flexShrink:0,height:34,padding:"0 14px",borderRadius:17,cursor:"pointer",font:"600 13px "+FONT,
            border:`1px solid ${stage&&stage.id===x.id?C.gold:C.border}`,background:stage&&stage.id===x.id?"#2a2310":"transparent",color:stage&&stage.id===x.id?C.gold:C.white}}>{x.name.split("—")[0].trim()}</button>))}
        </div>
        <div style={{...card,...goldGlow,padding:"14px 16px",display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12,background:"radial-gradient(120% 160% at 0% 0%,#2a2410 0%,#15130a 50%,#0b0f09 100%)"}}>
          <div style={{minWidth:0}}>
            <div style={{font:"800 26px "+FONT,color:C.gold,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{stage?stage.name.split("—")[0].trim().toUpperCase():"—"}</div>
            <div style={{font:"500 14px "+FONT,color:"#cfd8cf",marginTop:2}}>{stage?(stage.name.split("—")[1]||stage.desc||"").trim():t("Nessuno stage")}{ts[0]?.pos?` • ${ts[0].pos}`:""}</div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <div style={{textAlign:"right"}}><div style={{...lab,fontSize:10}}>{t("TEMPO")}</div><div style={{font:"700 26px "+FONT}}>{mmss(parLeft??par??0)}</div></div>
            <Ring pct={pct}/>
          </div>
        </div>
        <div style={{...lab,margin:"0 4px 8px"}}>{t("Bersagli")}</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginBottom:12}}>
          {ts.slice(w0,w0+3).map((x,k)=>{ const i=w0+k; return (
            <div key={i} style={{...card,padding:"10px 6px",textAlign:"center",...(i===activeIdx?goldGlow:{})}}>
              <div style={{font:"600 11px "+FONT,color:C.label,textAlign:"left",paddingLeft:6}}>{i+1}</div>
              <Tgt type={x.type}/>
              <div style={{font:"700 15px "+FONT,marginTop:4}}>{x.dist} m</div>
              <div style={{font:"500 12px "+FONT,color:C.label}}>{i===activeIdx?`${shotsLeft} ${t("rimasti")}`:x.dia?`Ø ${x.dia} cm`:`${x.shots} ${x.shots===1?t("colpo"):t("colpi")}`}</div>
            </div>
          )})}
        </div>
        <div style={{...card,padding:"4px 14px",marginBottom:12}}>
          {ts.map((x,i)=>(
            <div key={i} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 0",color:i===activeIdx?C.gold:undefined,borderBottom:i<ts.length-1?`1px solid ${C.border}`:"none"}}>
              <span style={{width:16,font:"700 18px "+FONT,color:C.label}}>{i+1}</span>
              <Tgt type={x.type} size={30}/>
              <div style={{flex:1,minWidth:0}}><div style={{font:"600 16px "+FONT}}>{t(TYPE_LABEL[x.type||"circle"])}</div><div style={{font:"500 12px "+FONT,color:C.label}}>{x.pos||""}</div></div>
              <div style={{textAlign:"right"}}><div style={{font:"600 16px "+FONT}}>{x.dist} m</div><div style={{font:"500 12px "+FONT,color:C.label}}>{x.shots} {x.shots===1?t("colpo"):t("colpi")}</div></div>
              <span style={{width:24,textAlign:"center",color:C.label}}>{done>i?<Check/>:"—"}</span>
            </div>
          ))}
          {!ts.length&&<div style={{padding:"18px 0",color:C.label,font:"500 14px "+FONT}}>{t("Scegli o crea uno stage qui sotto.")}</div>}
        </div>
        <div style={{display:"flex",gap:10}}>
          <button onClick={onAction} disabled={!stage} style={{flex:1,height:54,borderRadius:14,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:10,
            background:C.glassGold,border:"1px solid rgba(255,255,255,.28)",color:"#0a0a05",font:"800 19px "+FONT,letterSpacing:".08em",boxShadow:C.glassShadow,opacity:stage?1:.4}}>
            <IcPlay/>{state==="active"?t("COLPO"):state==="pending"?t("PARTI"):t("CARICA STAGE")}
          </button>
          {state!=="idle"&&<button onClick={onStop} aria-label={t("Interrompi stage")} style={{width:54,height:54,borderRadius:14,cursor:"pointer",border:"1px solid #7a2a24",background:"#2a0f0d",color:"#e5443a",display:"flex",alignItems:"center",justifyContent:"center"}}>
            <svg width="20" height="20" viewBox="0 0 20 20"><rect x="3" y="3" width="14" height="14" rx="2" fill="currentColor"/></svg></button>}
        </div>
        <div style={{textAlign:"center",font:"500 13px "+FONT,color:C.label,margin:"8px 0 14px"}}>{t("Colpi totali")} {totalShots} • {t("Tempo max")} {mmss(par||0)}</div>
        <div style={{...lab,margin:"6px 4px 10px"}}>{t("Gestione stage")}</div>
      </div>
    </div>
  )
}
