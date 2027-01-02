import React, { useState, useEffect, useRef } from "react"
import "../fonts.css"
import { C, FONT } from "../tokens.js"
import { Logo, IcChevR } from "../icons.jsx"
import { useLandscape } from "./useOrient.js"
import { ArmBar } from "./StageBull.jsx"
import { useSwipe, sand } from "./armShared.jsx"
import { ZOOM_STEPS, ZOOM_DEFAULT, clampZoom, radScale } from "./squadMath.js"

// SQUADRA (modalità braccio). Prima versione: nessun collegamento reale tra dispositivi, membri di DEMO.
// La posizione dell'utente viene condivisa solo se attiva l'interruttore (opt-in, di default spento).
const DEMO_MEMBERS = [ { name:"MAX", dist:320, bearing:40 }, { name:"LEO", dist:780, bearing:90 }, { name:"SARA", dist:1400, bearing:140 } ]
const CARD = ["N","NE","E","SE","S","SW","W","NW"]
const cardinal = b => CARD[Math.round((((b%360)+360)%360)/45)%8]
const fmtD = m => m>=1000 ? (m/1000).toFixed(1).replace(".",",")+" km" : Math.round(m)+" m"
function Radar({ members, k=1 }){
  const R = 120, rad = m=>radScale(m,k), P = (d,b)=>{ const r = rad(d)*R, a = b*Math.PI/180; return [Math.sin(a)*r, -Math.cos(a)*r] }
  const rings = [500,1000,2000].map(m=>m*k)
  return (
    <svg viewBox="-140 -140 280 280" style={{display:"block",width:"100%",height:"100%"}} aria-hidden="true">
      <defs><radialGradient id="sqG" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#1d2414"/><stop offset="1" stopColor="#0b0f0a"/></radialGradient></defs>
      <circle r={R+6} fill="url(#sqG)" stroke="#4c5844" strokeWidth="1.6"/>
      <circle r={R} fill="none" stroke="#2a3324"/>
      {/* curve di livello decorative */}
      {[[0.9,0.7,-20],[0.72,0.55,15],[0.5,0.4,-30]].map(([a,b,r],i)=><ellipse key={i} rx={R*a} ry={R*b} transform={`rotate(${r}) translate(8,-6)`} fill="none" stroke="rgba(176,170,108,.08)"/>)}
      {Array.from({length:72},(_,i)=>i*5).map(d=><line key={d} y1={-(R+6)} y2={-(R+(d%90===0?-4:d%30===0?-1:1.5))} stroke={d%90===0?"#b9c2b4":"#5b6854"} strokeWidth={d%90===0?1.6:1} transform={`rotate(${d})`}/>)}
      {rings.map(m=><circle key={m} r={rad(m)*R} fill="none" stroke="#3b4833" strokeDasharray="2 3"/>)}
      <line x1={-R} x2={R} y1="0" y2="0" stroke="#3b4833" strokeDasharray="3 4"/><line y1={-R} y2={R} x1="0" x2="0" stroke="#3b4833" strokeDasharray="3 4"/>
      <text x="-10" y={-R-10} fill={sand} style={{font:`600 11px ${FONT}`}}>N</text>
      {rings.map(m=>[fmtD(m),m]).map(([l,m])=><text key={l} x={-rad(m)*R+4} y="-4" fill="#aeb59a" style={{font:`500 9.5px ${FONT}`}}>{l}</text>)}
      {members.map(m=>{ const [x,y] = P(m.dist,m.bearing), hasH = m.hdg!=null
        return (<g key={m.name}>
          <line x1="0" y1="0" x2={x} y2={y} stroke="rgba(207,209,58,.45)" strokeDasharray="3 3"/>
          <circle cx={x} cy={y} r="9" fill="rgba(207,209,58,.18)"/>
          {hasH
            ? <g transform={`translate(${x} ${y}) rotate(${m.hdg})`}><path d="M0 -9 L6 7 L0 3.5 L-6 7 Z" fill="#d8e65a" stroke={C.gold} strokeWidth="1.3" strokeLinejoin="round" style={{filter:`drop-shadow(0 0 4px ${C.gold})`}}/></g>
            : <circle cx={x} cy={y} r="4.2" fill="#d8e65a" stroke={C.gold} strokeWidth="1.4" style={{filter:`drop-shadow(0 0 4px ${C.gold})`}}/>}
          <text x={x+10} y={y-3} fill={sand} style={{font:`700 11px ${FONT}`}}>{m.name}</text>
          <text x={x+10} y={y+9} fill={C.gold} style={{font:`600 9.5px ${FONT}`}}>{fmtD(m.dist)}</text>
        </g>) })}
      <circle r="13" fill="rgba(207,209,58,.16)" style={{filter:`drop-shadow(0 0 8px ${C.gold})`}}/><circle r="6.5" fill="#e6f06a" stroke={C.gold} strokeWidth="2"/>
      <text y="24" textAnchor="middle" fill={C.gold} style={{font:`700 11px ${FONT}`,letterSpacing:".04em"}}>YOU</text>
    </svg>
  )
}

// Radar con zoom: pulsanti +/- e pinch a due dita (a passi: ogni ~1.35x di pizzico = un passo)
function ZoomRadar({ members }){
  const [zi, setZi] = useState(ZOOM_DEFAULT)
  const pin = useRef(null)
  const dist = t => Math.hypot(t[0].clientX-t[1].clientX, t[0].clientY-t[1].clientY)
  const onTS = e=>{ if(e.touches.length===2) pin.current = { d:dist(e.touches), z:zi } }
  const onTM = e=>{ const p = pin.current; if(!p || e.touches.length!==2) return
    const step = Math.round(Math.log(dist(e.touches)/p.d)/Math.log(1.35))   // allargare le dita = zoom avanti (anelli piu' piccoli)
    const n = clampZoom(p.z - step); if(n!==zi) setZi(n) }
  const onTE = e=>{ if(e.touches.length<2) pin.current = null }
  const zb = {position:"absolute",width:34,height:34,borderRadius:9,border:`1px solid ${C.gold}`,background:"rgba(10,15,10,.82)",color:C.gold,font:`700 20px ${FONT}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",padding:0}
  return (
    <div data-noswipe="1" onTouchStart={onTS} onTouchMove={onTM} onTouchEnd={onTE} onTouchCancel={onTE} style={{position:"relative",width:"100%",height:"100%",touchAction:"none"}}>
      <Radar members={members} k={ZOOM_STEPS[zi]}/>
      <button onClick={()=>setZi(z=>clampZoom(z-1))} disabled={zi<=0} aria-label="Zoom avanti" style={{...zb,right:2,bottom:40,opacity:zi<=0?.35:1}}>+</button>
      <button onClick={()=>setZi(z=>clampZoom(z+1))} disabled={zi>=ZOOM_STEPS.length-1} aria-label="Zoom indietro" style={{...zb,right:2,bottom:2,opacity:zi>=ZOOM_STEPS.length-1?.35:1}}>−</button>
    </div>
  )
}

const bt = (on)=>({font:`700 11px ${FONT}`,letterSpacing:".06em",textTransform:"uppercase",color:on?"#0a0f0a":C.gold,background:on?C.gold:"transparent",border:`1px solid ${C.gold}`,borderRadius:7,padding:"6px 10px",cursor:"pointer",flexShrink:0})
function Row({ m, land, onRemove, extra }){
  const st = m.link==="connected" ? (m.dist!=null ? null : "connesso") : m.link==="connecting" ? "collegamento…" : "non vicino"
  return (
    <div style={{flex:"0 0 auto",minHeight:land?46:50,display:"flex",alignItems:"center",gap:10,padding:"0 10px",borderRadius:11,border:"1px solid rgba(207,209,58,.14)",background:"linear-gradient(180deg,rgba(18,26,18,.9),rgba(10,15,10,.95))"}}>
      <span style={{width:land?32:34,height:land?32:34,borderRadius:"50%",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",border:`1.6px solid ${m.link==="connected"?C.gold:"#4a5545"}`,color:m.link==="connected"?C.gold:"#7c8a74",font:`700 ${land?15:16}px ${FONT}`}}>{(m.name[0]||"?").toUpperCase()}</span>
      <span style={{flex:1,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",font:`700 ${land?19:20}px ${FONT}`,color:sand}}>{m.name}
        {m.dist!=null
          ? <><span style={{color:"#8f9a80",fontWeight:500}}> · </span><span style={{font:`500 ${land?17:18}px ${FONT}`,color:"#d9d9c8"}}>{fmtD(m.dist)}</span><span style={{color:"#8f9a80",fontWeight:500}}> · </span><span style={{color:C.gold}}>{cardinal(m.bearing)}</span></>
          : st&&<span style={{font:`500 12px ${FONT}`,color:"#8f9a80"}}> · {st}</span>}</span>
      {extra}
      {onRemove&&<button onClick={onRemove} aria-label="Rimuovi" style={{...bt(false),color:"#8f9a80",borderColor:"#3a4438",padding:"6px 9px"}}>×</button>}
    </div>
  )
}

export default function SquadBull({ h }){
  const { goPage, t, squad, share, onShare, onCompass } = h
  const land = useLandscape()
  const demo = !squad.available
  const sw = useSwipe(null, ()=>goPage("mappa"))
  const askedC = useRef(false)   // il permesso bussola (iOS) si chiede al primo tocco sulla pagina
  const [draft, setDraft] = useState(squad.name||"")
  const [dcode, setDcode] = useState(squad.code||"")
  const [addFor, setAddFor] = useState(null)   // nome del vicino per cui si sta inserendo il codice
  const [acode, setAcode] = useState("")
  const [aerr, setAerr] = useState("")
  const [showDiag, setShowDiag] = useState(false)   // toccando "membri": ultime righe del collegamento (solo per prove)
  const canSet = !demo && draft.trim() && dcode.length===4 && (draft.trim()!==squad.name || dcode!==squad.code)
  const members = demo ? DEMO_MEMBERS.map(m=>({...m,link:"connected"})) : squad.members
  const radarMembers = members.filter(m=>m.dist!=null)

  const title = (
    <div style={{textAlign:land?"center":"right"}}>
      <div style={{display:"inline-block",position:"relative",padding:"0 6px 5px"}}>
        <div style={{font:`600 ${land?20:22}px ${FONT}`,letterSpacing:".08em",color:sand}}>SQUADRA</div>
        <div style={{position:"absolute",left:0,right:0,bottom:0,height:2,background:C.gold,borderRadius:1,filter:`drop-shadow(0 0 5px ${C.gold})`}}/>
      </div>
    </div>
  )
  const nameBox = (
    <div style={{display:"flex",gap:8,alignItems:"center",flexShrink:0}}>
      <input value={draft} onChange={e=>setDraft(e.target.value.slice(0,24))} placeholder={t("Nome (es. MAX)")} aria-label={t("Il tuo nome")} disabled={demo}
        style={{flex:1,minWidth:0,height:38,borderRadius:9,border:"1px solid #3a4a3a",background:"#0a1208",color:C.white,font:`700 16px ${FONT}`,padding:"0 10px",outline:"none"}}/>
      <input value={dcode} onChange={e=>setDcode(e.target.value.replace(/\D/g,"").slice(0,4))} inputMode="numeric" placeholder="0000" aria-label={t("Codice 4 cifre")} disabled={demo}
        style={{width:64,height:38,borderRadius:9,border:"1px solid #3a4a3a",background:"#0a1208",color:C.white,font:`700 16px ${FONT}`,padding:"0 6px",textAlign:"center",outline:"none",letterSpacing:".2em"}}/>
      <button onClick={()=>squad.setIdentity(draft, dcode)} disabled={!canSet} style={{...bt(true),height:38,opacity:canSet?1:.4}}>{squad.name?t("Cambia"):t("Attiva")}</button>
    </div>
  )
  const tryAdd = async ()=>{ const ok = await squad.addPeer(addFor, acode); if(ok){ setAddFor(null); setAcode(""); setAerr("") } else setAerr(t("Non trovato: riprova")) }
  const list = (
    <div style={{display:"flex",flexDirection:"column",gap:land?6:8,flex:1,minHeight:0}}>
      {nameBox}
      <div data-noswipe="1" style={{flex:1,minHeight:0,overflowY:"auto",display:"flex",flexDirection:"column",gap:land?6:8}}>
        {demo&&<div style={{font:`500 12px ${FONT}`,color:"#8f9a80"}}>{t("DEMO: il collegamento tra telefoni funziona solo nell'app iPhone.")}</div>}
        {!demo&&!squad.name&&<div style={{font:`500 12px ${FONT}`,color:"#8f9a80"}}>{t("Scegli nome e codice di 4 cifre: chi vuole aggiungerti deve conoscere il codice.")}</div>}
        {squad.invites.map(inv=>(
          <div key={inv.name} style={{flex:"0 0 auto",minHeight:50,display:"flex",alignItems:"center",gap:8,padding:"0 10px",borderRadius:11,border:`1px solid ${C.gold}`,background:"rgba(207,209,58,.08)"}}>
            <span style={{flex:1,minWidth:0,font:`700 17px ${FONT}`,color:sand,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{inv.name}<span style={{font:`500 12px ${FONT}`,color:"#aab5a4"}}> {t("vuole aggiungerti")}</span></span>
            <button onClick={()=>squad.accept(inv)} style={bt(true)}>{t("Accetta")}</button>
            <button onClick={()=>squad.reject(inv)} style={bt(false)}>{t("Rifiuta")}</button>
          </div>))}
        {members.map(m=><Row key={m.name} m={m} land={land} onRemove={demo?null:()=>squad.remove(m.name)}/>)}
        {!demo&&squad.peers.filter(n=>!squad.invites.some(i=>i.name===n)).map(n=>(
          <div key={n} style={{flex:"0 0 auto",minHeight:46,display:"flex",alignItems:"center",gap:8,padding:"0 10px",borderRadius:11,border:"1px dashed #3a4a3a",flexWrap:"wrap"}}>
            <span style={{flex:1,minWidth:0,font:`600 17px ${FONT}`,color:"#d9d9c8",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{n}<span style={{font:`500 12px ${FONT}`,color:"#8f9a80"}}> · {t("vicino")}</span></span>
            {addFor===n
              ? <>
                  <input value={acode} onChange={e=>setAcode(e.target.value.replace(/\D/g,"").slice(0,4))} inputMode="numeric" placeholder={t("codice")} autoFocus aria-label={t("Codice di")+" "+n}
                    style={{width:70,height:34,borderRadius:8,border:`1px solid ${C.gold}`,background:"#0a1208",color:C.white,font:`700 16px ${FONT}`,textAlign:"center",outline:"none"}}/>
                  <button onClick={tryAdd} disabled={acode.length!==4} style={{...bt(true),opacity:acode.length===4?1:.4}}>OK</button>
                  <button onClick={()=>{ setAddFor(null); setAcode(""); setAerr("") }} style={bt(false)}>×</button>
                  {aerr&&<span style={{flexBasis:"100%",font:`500 11px ${FONT}`,color:"#ff8a6c",paddingBottom:4}}>{aerr}</span>}
                </>
              : <button onClick={()=>{ setAddFor(n); setAcode(""); setAerr("") }} style={bt(false)}>{t("Aggiungi")}</button>}
          </div>))}
      </div>
      {showDiag&&<div data-noswipe="1" style={{flexShrink:0,font:`500 10px ${FONT}`,color:"#8f9a80",lineHeight:1.35}}>{(squad.diag||[]).length?squad.diag.map((l,i)=><div key={i}>{l}</div>):"nessun evento"}</div>}
      <div style={{display:"flex",alignItems:"center",gap:8,padding:"8px 12px",borderRadius:11,border:"1px solid rgba(207,209,58,.14)",background:"rgba(12,18,12,.9)",flexShrink:0}}>
        <span style={{width:8,height:8,borderRadius:"50%",background:members.some(m=>m.link==="connected")?C.gold:"#4a5545",flexShrink:0}}/>
        <span onClick={()=>setShowDiag(v=>!v)} style={{font:`600 13px ${FONT}`,letterSpacing:".06em",color:C.gold,flex:1}}>{members.filter(m=>m.link==="connected").length}/{members.length} {t("membri")}{demo&&<span style={{font:`500 10px ${FONT}`,color:"#8f9a80"}}> · DEMO</span>}</span>
        <button onClick={()=>onShare(!share)} aria-pressed={share} style={bt(share)}>{share?t("Posizione condivisa"):t("Condividi posizione")}</button>
      </div>
    </div>
  )

  return (
    <div {...sw} onClick={()=>{ if(onCompass && !askedC.current){ askedC.current = true; try{ onCompass() }catch(e){} } }} style={{height:"100%",display:"flex",flexDirection:"column",fontFamily:FONT,color:C.white,background:C.screenBg,touchAction:"pan-y"}}>
      <div style={{flex:1,minHeight:0,display:"flex",flexDirection:"column",gap:land?4:8,padding:`calc(env(safe-area-inset-top,0px) + ${land?8:12}px) calc(env(safe-area-inset-right,0px) + ${land?14:14}px) 6px calc(env(safe-area-inset-left,0px) + ${land?14:14}px)`}}>
        {land ? (
          <div style={{flex:1,minHeight:0,display:"grid",gridTemplateColumns:"1fr 1.1fr",gap:16}}>
            <div style={{display:"flex",flexDirection:"column",minHeight:0,gap:4}}><div style={{flexShrink:0}}><Logo h={26}/></div><div style={{flex:1,minHeight:0}}><ZoomRadar members={radarMembers}/></div></div>
            <div style={{display:"flex",flexDirection:"column",minHeight:0,gap:8}}>{title}{list}</div>
          </div>
        ) : (<>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0}}><Logo h={26}/>{title}</div>
          <div style={{flex:"1.25 1 0",minHeight:0}}><ZoomRadar members={radarMembers}/></div>
          <div style={{flex:"1 1 0",minHeight:0,display:"flex",flexDirection:"column"}}>{list}</div>
        </>)}
      </div>
      <ArmBar active="squadra" go={goPage} land={land}/>
    </div>
  )
}
