import React, { useState } from "react"
import "../fonts.css"
import { C, FONT } from "../tokens.js"
import { sand } from "./armShared.jsx"

// Editor gara: fino a 12 stage, fino a 20 bersagli per stage (distanza + colpi). Lavora su una bozza e salva solo con SALVA.
const MAXS = 12, MAXT = 20
const inp = { height:40, borderRadius:8, border:"1px solid #3a4a3a", background:"#0a1208", color:C.white, font:"700 16px "+FONT, padding:"0 10px", minWidth:0, boxSizing:"border-box", outline:"none" }
const btn = (on, col)=>({ height:36, padding:"0 12px", borderRadius:8, cursor:"pointer", font:"700 12px "+FONT, letterSpacing:".06em", color:on?"#0a0a05":(col||C.gold), background:on?(col||C.gold):"transparent", border:`1px solid ${col||"#8f9328"}`, flexShrink:0 })

export default function StageEditor({ t, land, initial, toUnit, toM, unitLbl, onSave, onDelete, onClose }){
  const mkStage = i => ({ name:`Stage ${i+1}`, par:"90", rows:[{ dist:"", shots:"1" }] })
  const [name, setName] = useState(initial?.name || "Gara")
  const [st, setSt] = useState(()=> initial?.stages?.length
    ? initial.stages.map(s=>({ name:s.name, par:String(s.par||90), rows:(s.targets||[]).map(x=>({ dist:String(toUnit(x.dist)), shots:String(x.shots||1) })) }))
    : [mkStage(0)])
  const [cur, setCur] = useState(0)
  const [err, setErr] = useState("")
  const s = st[Math.min(cur, st.length-1)]
  const patch = (i, p) => setSt(a=>a.map((x,k)=>k===i?{...x,...p}:x))
  const patchRow = (i, j, p) => setSt(a=>a.map((x,k)=>k===i?{...x,rows:x.rows.map((r,q)=>q===j?{...r,...p}:r)}:x))
  const addRow = () => { if(s.rows.length>=MAXT) return; const l = s.rows[s.rows.length-1]; patch(cur, { rows:[...s.rows, { dist:l&&+l.dist>0?String(+l.dist+25):"", shots:l?l.shots:"1" }] }) }
  const delRow = j => { if(s.rows.length<2) return; patch(cur, { rows:s.rows.filter((_,q)=>q!==j) }) }
  const addStage = () => { if(st.length>=MAXS) return; setSt(a=>[...a, mkStage(a.length)]); setCur(st.length) }
  const delStage = () => { if(st.length<2) return; setSt(a=>a.filter((_,k)=>k!==cur)); setCur(c=>Math.max(0,Math.min(c,st.length-2))) }
  const num = v => parseFloat(String(v).replace(",","."))
  const save = () => {
    const out = []
    for(let i=0;i<st.length;i++){
      const x = st[i], par = Math.round(num(x.par))
      if(!(par>=5 && par<=900)){ setCur(i); return setErr(`${x.name||"Stage "+(i+1)}: tempo non valido (5–900 s)`) }
      const targets = []
      for(let j=0;j<x.rows.length;j++){
        const m = Math.round(toM(num(x.rows[j].dist))), sh = Math.round(num(x.rows[j].shots))
        if(!(m>=10 && m<=2000)){ setCur(i); return setErr(`${x.name||"Stage "+(i+1)}, T${j+1}: distanza non valida (10–2000 m)`) }
        if(!(sh>=1 && sh<=20)){ setCur(i); return setErr(`${x.name||"Stage "+(i+1)}, T${j+1}: colpi da 1 a 20`) }
        targets.push({ dist:m, shots:sh })
      }
      out.push({ name:(x.name||"").trim()||`Stage ${i+1}`, par, targets })
    }
    onSave({ name:(name||"").trim()||"Gara", stages:out }); onClose()
  }

  const list = (
    <div style={{display:"flex",flexDirection:land?"column":"row",gap:6,overflow:"auto",flexShrink:0,...(land?{width:190,maxHeight:"100%"}:{paddingBottom:4})}}>
      {st.map((x,i)=>(
        <button key={i} onClick={()=>setCur(i)} style={{...btn(i===cur), height:land?40:36, textAlign:"left", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", ...(land?{}:{minWidth:88})}}>
          {i+1} · {x.name||"—"} <span style={{opacity:.7,fontWeight:500}}>({x.rows.length})</span>
        </button>
      ))}
      <button onClick={addStage} disabled={st.length>=MAXS} style={{...btn(false), opacity:st.length>=MAXS?.4:1, whiteSpace:"nowrap"}}>+ STAGE {st.length}/{MAXS}</button>
    </div>
  )
  const totalShots = s.rows.reduce((a,r)=>a+(Math.round(num(r.shots))||0),0)
  const pane = (
    <div style={{flex:1,minWidth:0,minHeight:0,display:"flex",flexDirection:"column",gap:8}}>
      <div style={{display:"flex",gap:8,alignItems:"center"}}>
        <input value={s.name} onChange={e=>patch(cur,{name:e.target.value})} aria-label={t("Nome stage")} placeholder={t("Nome stage")} style={{...inp,flex:1}}/>
        <label style={{display:"flex",alignItems:"center",gap:4,color:C.label,font:"600 11px "+FONT}}>PAR
          <input inputMode="numeric" value={s.par} onChange={e=>patch(cur,{par:e.target.value.replace(/\D/g,"").slice(0,3)})} style={{...inp,width:64,textAlign:"center"}}/>s</label>
        <button onClick={delStage} disabled={st.length<2} aria-label={t("Elimina stage")} style={{...btn(false,"#ff5a3c"),opacity:st.length<2?.35:1}}>{t("ELIMINA")}</button>
      </div>
      <div style={{flex:1,minHeight:0,overflowY:"auto",display:"flex",flexDirection:"column",gap:6,paddingRight:2}}>
        {s.rows.map((r,j)=>(
          <div key={j} style={{display:"flex",gap:8,alignItems:"center",flexShrink:0}}>
            <span style={{width:34,font:`800 16px ${FONT}`,color:C.gold}}>T{j+1}</span>
            <input inputMode="decimal" value={r.dist} placeholder={unitLbl} aria-label={`T${j+1} ${t("distanza")}`} onChange={e=>patchRow(cur,j,{dist:e.target.value.replace(/[^0-9.,]/g,"").slice(0,5)})} style={{...inp,flex:1,textAlign:"center"}}/>
            <span style={{color:C.label,font:"600 12px "+FONT,width:18}}>{unitLbl}</span>
            <input inputMode="numeric" value={r.shots} aria-label={`T${j+1} ${t("colpi")}`} onChange={e=>patchRow(cur,j,{shots:e.target.value.replace(/\D/g,"").slice(0,2)})} style={{...inp,width:56,textAlign:"center"}}/>
            <span style={{color:C.label,font:"600 12px "+FONT,width:34}}>{t("colpi")}</span>
            <button onClick={()=>delRow(j)} disabled={s.rows.length<2} aria-label={t("Rimuovi bersaglio")} style={{...btn(false,"#ff5a3c"),width:40,padding:0,opacity:s.rows.length<2?.35:1}}>×</button>
          </div>
        ))}
      </div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
        <button onClick={addRow} disabled={s.rows.length>=MAXT} style={{...btn(false),opacity:s.rows.length>=MAXT?.4:1}}>+ {t("BERSAGLIO")} {s.rows.length}/{MAXT}</button>
        <span style={{color:sand,font:"600 12px "+FONT}}>{s.rows.length} {t("bersagli")} · {totalShots} {t("colpi")}</span>
      </div>
    </div>
  )
  return (
    <div style={{position:"fixed",inset:0,zIndex:60,display:"flex",flexDirection:"column",gap:8,background:C.screenBg,fontFamily:FONT,color:C.white,
      padding:`calc(env(safe-area-inset-top,0px) + ${land?8:12}px) calc(env(safe-area-inset-right,0px) + 12px) calc(env(safe-area-inset-bottom,0px) + 8px) calc(env(safe-area-inset-left,0px) + 12px)`}}>
      <div style={{display:"flex",gap:8,alignItems:"center",flexShrink:0}}>
        <input value={name} onChange={e=>setName(e.target.value)} aria-label={t("Nome gara")} placeholder={t("Nome gara")} style={{...inp,flex:1,font:"800 18px "+FONT}}/>
        {initial&&<button onClick={()=>{ if(confirm(t("Eliminare la gara e i suoi stage?"))){ onDelete(); onClose() } }} style={btn(false,"#ff5a3c")}>{t("ELIMINA GARA")}</button>}
        <button onClick={onClose} style={btn(false)}>{t("ANNULLA")}</button>
        <button onClick={save} style={btn(true)}>{t("SALVA")}</button>
      </div>
      {err&&<div style={{color:"#ff8a6c",font:"600 12px "+FONT,flexShrink:0}}>{err}</div>}
      <div style={{flex:1,minHeight:0,display:"flex",flexDirection:land?"row":"column",gap:10}}>{list}{pane}</div>
    </div>
  )
}
