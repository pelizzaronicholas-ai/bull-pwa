import React, { useState } from "react"
import { C, FONT } from "./tokens.js"
import { card, goldGlow, lab, Head } from "./Page.jsx"
import TabBar from "./TabBar.jsx"
import { IcChevR } from "./icons.jsx"

const Plus=()=><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>
const Check=()=><svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke={C.gold} strokeWidth="2"><circle cx="17" cy="17" r="15"/><path d="M10 17.5l5 5 9-10" strokeLinecap="round" strokeLinejoin="round"/></svg>

const abtn=(c)=>({flex:1,height:40,borderRadius:12,border:`1px solid ${c}`,background:"transparent",color:c,font:"600 14px "+FONT,cursor:"pointer"})

export default function Profili({h}){
  const { t, fmtN, profiles, activeId, bcOf, onUse, onEdit, onNew, onDup, onDel, canNew, goTab, hasSession } = h
  const [q,setQ] = useState("")
  const [confirm,setConfirm] = useState(null)
  const ql = q.trim().toLowerCase()
  const list = profiles.filter(p=>!ql||`${p.name} ${p.caliber} ${p.ammoKey}`.toLowerCase().includes(ql))
  return (
    <div style={{height:"100%",display:"flex",flexDirection:"column",fontFamily:FONT,color:C.white,background:`radial-gradient(120% 60% at 50% 0%,#0b1a10 0%,${C.screenBg} 40%,${C.screenBg2} 100%)`}}>
      <div style={{flex:1,overflowY:"auto",WebkitOverflowScrolling:"touch",padding:"calc(env(safe-area-inset-top,0px) + 10px) 16px 14px"}}>
        <Head title={t("Profili")} right={canNew?<button aria-label={t("Nuovo profilo")} onClick={onNew} style={{width:40,height:40,borderRadius:"50%",border:`1.5px solid ${C.gold}`,background:"none",color:C.gold,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}><Plus/></button>:null}/>
        <div style={{...card,borderRadius:14,display:"flex",alignItems:"center",gap:10,padding:"0 14px",height:46,marginBottom:12}}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={C.label} strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
          <input value={q} onChange={e=>setQ(e.target.value)} placeholder={t("Cerca profilo...")} style={{flex:1,background:"none",border:"none",outline:"none",color:C.white,font:"500 16px "+FONT}}/>
        </div>
        {list.map(p=>{
          const act = p.id===activeId
          const parts = (p.caliber||"").split(" ")
          const bc = bcOf(p)
          return (
            <div key={p.id} onClick={()=>onUse(p)} style={{...card,marginBottom:12,padding:"14px 16px",cursor:"pointer",position:"relative",
              ...(act?{...goldGlow,borderColor:C.gold,borderWidth:1.5}:{})}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div style={{minWidth:0}}>
                  <div style={{lineHeight:1.1}}><span style={{font:"800 30px "+FONT}}>{parts[0]}</span>{parts.length>1&&<span style={{font:"700 20px "+FONT,marginLeft:8,color:"#d8dccf"}}>{parts.slice(1).join(" ")}</span>}</div>
                  <div style={{font:"500 14px "+FONT,color:"#cfd8cf",marginTop:6,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{p.name||"—"}</div>
                  <div style={{font:"500 13px "+FONT,color:C.label,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{p.ammoKey}</div>
                </div>
                {act?<Check/>:<span style={{color:C.white,padding:6}}><IcChevR/></span>}
              </div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginTop:8}}>
                <div>{act&&<span style={{display:"inline-flex",alignItems:"center",gap:6,font:"700 12px "+FONT,color:C.gold,letterSpacing:".08em"}}><i style={{width:8,height:8,borderRadius:"50%",background:C.gold}}/>{t("ATTIVO")}</span>}</div>
                <div style={{textAlign:"right"}}>
                  <div style={{font:"800 20px "+FONT}}>{p.zeroM} <span style={{font:"700 15px "+FONT}}>m</span></div>
                  <div style={{font:"500 13px "+FONT,color:C.label}}>BC <b style={{color:C.white}}>{bc==null?"—":fmtN(bc,3)}</b></div>
                </div>
              </div>

              <div onClick={e=>e.stopPropagation()} style={{display:"flex",gap:8,marginTop:12,paddingTop:12,borderTop:`1px solid ${C.border}`}}>
                <button onClick={()=>onEdit(p)} style={abtn(C.gold)}>{t("Modifica")}</button>
                <button onClick={()=>onDup(p)} disabled={!canNew} style={{...abtn(C.white),opacity:canNew?1:.4}}>{t("Duplica")}</button>
                {confirm===p.id
                  ? <button onClick={()=>{onDel(p);setConfirm(null)}} style={{...abtn("#0a0a05"),background:C.rec,borderColor:C.rec}}>{t("Conferma")}</button>
                  : <button onClick={()=>setConfirm(p.id)} style={abtn(C.rec)}>{t("Elimina")}</button>}
              </div>
            </div>
          )
        })}
        {canNew&&<button onClick={onNew} style={{width:"100%",height:54,borderRadius:16,border:`1.5px dashed #6a5a24`,background:"transparent",color:C.gold,font:"600 17px "+FONT,cursor:"pointer"}}>+ {t("Nuovo profilo")}</button>}
      </div>
      <TabBar active="profiles" goTab={goTab} hasSession={hasSession} t={t}/>
    </div>
  )
}
