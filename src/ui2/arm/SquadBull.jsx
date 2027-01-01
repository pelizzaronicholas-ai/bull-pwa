import React, { useState, useEffect } from "react"
import "../fonts.css"
import { C, FONT } from "../tokens.js"
import { Logo, IcChevR } from "../icons.jsx"
import { useLandscape } from "./useOrient.js"
import { ArmBar } from "./StageBull.jsx"
import { useSwipe, sand } from "./armShared.jsx"

// SQUADRA (modalità braccio). Prima versione: nessun collegamento reale tra dispositivi, membri di DEMO.
// La posizione dell'utente viene condivisa solo se attiva l'interruttore (opt-in, di default spento).
const DEMO_MEMBERS = [ { name:"MAX", dist:320, bearing:40 }, { name:"LEO", dist:780, bearing:90 }, { name:"SARA", dist:1400, bearing:140 } ]
const CARD = ["N","NE","E","SE","S","SW","W","NW"]
const cardinal = b => CARD[Math.round((((b%360)+360)%360)/45)%8]
const fmtD = m => m>=1000 ? (m/1000).toFixed(1).replace(".",",")+" km" : Math.round(m)+" m"
// distanza -> frazione del raggio: anelli 500 m / 1 km / 2 km a 0.33 / 0.62 / 1
const rad = m => m<=500 ? m/500*0.33 : m<=1000 ? 0.33+(m-500)/500*0.29 : Math.min(1, 0.62+(m-1000)/1000*0.38)

function Radar({ members }){
  const R = 120, P = (d,b)=>{ const r = rad(d)*R, a = b*Math.PI/180; return [Math.sin(a)*r, -Math.cos(a)*r] }
  return (
    <svg viewBox="-140 -140 280 280" style={{display:"block",width:"100%",height:"100%"}} aria-hidden="true">
      <defs><radialGradient id="sqG" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#1d2414"/><stop offset="1" stopColor="#0b0f0a"/></radialGradient></defs>
      <circle r={R+6} fill="url(#sqG)" stroke="#4c5844" strokeWidth="1.6"/>
      <circle r={R} fill="none" stroke="#2a3324"/>
      {/* curve di livello decorative */}
      {[[0.9,0.7,-20],[0.72,0.55,15],[0.5,0.4,-30]].map(([a,b,r],i)=><ellipse key={i} rx={R*a} ry={R*b} transform={`rotate(${r}) translate(8,-6)`} fill="none" stroke="rgba(176,170,108,.08)"/>)}
      {Array.from({length:72},(_,i)=>i*5).map(d=><line key={d} y1={-(R+6)} y2={-(R+(d%90===0?-4:d%30===0?-1:1.5))} stroke={d%90===0?"#b9c2b4":"#5b6854"} strokeWidth={d%90===0?1.6:1} transform={`rotate(${d})`}/>)}
      {[500,1000,2000].map(m=><circle key={m} r={rad(m)*R} fill="none" stroke="#3b4833" strokeDasharray="2 3"/>)}
      <line x1={-R} x2={R} y1="0" y2="0" stroke="#3b4833" strokeDasharray="3 4"/><line y1={-R} y2={R} x1="0" x2="0" stroke="#3b4833" strokeDasharray="3 4"/>
      <text x="-10" y={-R-10} fill={sand} style={{font:`600 11px ${FONT}`}}>N</text>
      {[["500 m",500],["1 km",1000],["2 km",2000]].map(([l,m])=><text key={l} x={-rad(m)*R+4} y="-4" fill="#aeb59a" style={{font:`500 9.5px ${FONT}`}}>{l}</text>)}
      {members.map(m=>{ const [x,y] = P(m.dist,m.bearing), right = x>-20
        return (<g key={m.name}>
          <line x1="0" y1="0" x2={x} y2={y} stroke="rgba(207,209,58,.45)" strokeDasharray="3 3"/>
          <circle cx={x} cy={y} r="8" fill="rgba(207,209,58,.18)"/><circle cx={x} cy={y} r="4.2" fill="#d8e65a" stroke={C.gold} strokeWidth="1.4" style={{filter:`drop-shadow(0 0 4px ${C.gold})`}}/>
          <text x={x+8} y={y-3} fill={sand} style={{font:`700 11px ${FONT}`}}>{m.name}</text>
          <text x={x+8} y={y+9} fill={C.gold} style={{font:`600 9.5px ${FONT}`}}>{fmtD(m.dist)}</text>
        </g>) })}
      <circle r="13" fill="rgba(207,209,58,.16)" style={{filter:`drop-shadow(0 0 8px ${C.gold})`}}/><circle r="6.5" fill="#e6f06a" stroke={C.gold} strokeWidth="2"/>
      <text y="24" textAnchor="middle" fill={C.gold} style={{font:`700 11px ${FONT}`,letterSpacing:".04em"}}>YOU</text>
    </svg>
  )
}

function Row({ m, land }){
  return (
    <div style={{flex:1,minHeight:0,display:"flex",alignItems:"center",gap:12,padding:"0 12px 0 10px",borderRadius:11,border:"1px solid rgba(207,209,58,.14)",background:"linear-gradient(180deg,rgba(18,26,18,.9),rgba(10,15,10,.95))"}}>
      <span style={{width:land?34:36,height:land?34:36,borderRadius:"50%",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",border:`1.6px solid ${C.gold}`,color:C.gold,font:`700 ${land?16:17}px ${FONT}`,boxShadow:"0 0 8px rgba(207,209,58,.25)"}}>{m.name[0]}</span>
      <span style={{flex:1,minWidth:0,whiteSpace:"nowrap",font:`700 ${land?22:23}px ${FONT}`,color:sand,letterSpacing:"-.01em"}}>{m.name}<span style={{color:"#8f9a80",fontWeight:500}}> · </span><span style={{font:`500 ${land?20:21}px ${FONT}`,color:"#d9d9c8"}}>{fmtD(m.dist)}</span><span style={{color:"#8f9a80",fontWeight:500}}> · </span><span style={{color:C.gold}}>{cardinal(m.bearing)}</span></span>
      <span style={{color:"#8f9a80",display:"flex"}}><IcChevR/></span>
    </div>
  )
}

export default function SquadBull({ h }){
  const { goPage, t } = h
  const land = useLandscape()
  const sw = useSwipe(null, ()=>goPage("mappa"))
  const [share, setShare] = useState(()=>{ try{ return localStorage.getItem("bull_squad_share")==="1" }catch(e){ return false } })
  useEffect(()=>{ try{ localStorage.setItem("bull_squad_share", share?"1":"0") }catch(e){} }, [share])
  const members = DEMO_MEMBERS

  const title = (
    <div style={{textAlign:land?"center":"right"}}>
      <div style={{display:"inline-block",position:"relative",padding:"0 6px 5px"}}>
        <div style={{font:`600 ${land?20:22}px ${FONT}`,letterSpacing:".08em",color:sand}}>SQUADRA</div>
        <div style={{position:"absolute",left:0,right:0,bottom:0,height:2,background:C.gold,borderRadius:1,filter:`drop-shadow(0 0 5px ${C.gold})`}}/>
      </div>
    </div>
  )
  const list = (
    <div style={{display:"flex",flexDirection:"column",gap:land?6:8,flex:1,minHeight:0}}>
      <div style={{flex:1,minHeight:0,display:"flex",flexDirection:"column",gap:land?6:8}}>{members.map(m=><Row key={m.name} m={m} land={land}/>)}</div>
      <div style={{display:"flex",justifyContent:"flex-end",alignItems:"center",gap:6,font:`600 10px ${FONT}`,letterSpacing:".08em",color:"#aab5a4",textTransform:"uppercase"}}>{members.length} {t("membri")}<span style={{width:6,height:6,borderRadius:"50%",background:C.gold,boxShadow:`0 0 6px ${C.gold}`}}/></div>
      <div style={{display:"flex",alignItems:"center",gap:8,padding:"8px 12px",borderRadius:11,border:"1px solid rgba(207,209,58,.14)",background:"rgba(12,18,12,.9)"}}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke={C.gold} strokeWidth="1.6" aria-hidden="true"><circle cx="10" cy="10" r="8.2"/><path d="M6 10.4l2.8 2.8L14 7.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
        <span style={{font:`600 14px ${FONT}`,letterSpacing:".06em",color:C.gold,flex:1}}>SYNC OK <span style={{font:`500 10px ${FONT}`,color:"#8f9a80",letterSpacing:".08em"}}>· DEMO</span></span>
        <button onClick={()=>setShare(s=>!s)} aria-pressed={share} style={{font:`600 10px ${FONT}`,letterSpacing:".06em",textTransform:"uppercase",color:share?"#0a0f0a":C.gold,background:share?C.gold:"transparent",border:`1px solid ${C.gold}`,borderRadius:7,padding:"5px 9px",cursor:"pointer",whiteSpace:"nowrap"}}>{share?t("Posizione condivisa"):t("Condividi posizione")}</button>
      </div>
    </div>
  )

  return (
    <div {...sw} style={{height:"100%",display:"flex",flexDirection:"column",fontFamily:FONT,color:C.white,background:C.screenBg,touchAction:"pan-y"}}>
      <div style={{flex:1,minHeight:0,display:"flex",flexDirection:"column",gap:land?4:8,padding:`calc(env(safe-area-inset-top,0px) + ${land?8:12}px) calc(env(safe-area-inset-right,0px) + ${land?14:14}px) 6px calc(env(safe-area-inset-left,0px) + ${land?14:14}px)`}}>
        {land ? (
          <div style={{flex:1,minHeight:0,display:"grid",gridTemplateColumns:"1fr 1.1fr",gap:16}}>
            <div style={{display:"flex",flexDirection:"column",minHeight:0,gap:4}}><div style={{flexShrink:0}}><Logo h={26}/></div><div style={{flex:1,minHeight:0}}><Radar members={members}/></div></div>
            <div style={{display:"flex",flexDirection:"column",minHeight:0,gap:8}}>{title}{list}</div>
          </div>
        ) : (<>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0}}><Logo h={26}/>{title}</div>
          <div style={{flex:"1.25 1 0",minHeight:0}}><Radar members={members}/></div>
          <div style={{flex:"1 1 0",minHeight:0,display:"flex",flexDirection:"column"}}>{list}</div>
        </>)}
      </div>
      <ArmBar active="squadra" go={goPage} land={land}/>
    </div>
  )
}
