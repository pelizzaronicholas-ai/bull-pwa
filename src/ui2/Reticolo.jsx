import React, { useEffect, useRef, useState } from "react"
import { C, FONT } from "./tokens.js"
import { card, lab, Head } from "./Page.jsx"
import TabBar from "./TabBar.jsx"

// Reticolo con ripresa live della camera (sfondo fisso se il permesso manca) e punto di mira da alzo/deriva.
export default function Reticolo({h}){
  const { t, fmtN, unit, sol, caliber, cant } = h
  const vref = useRef(null)
  const [cam,setCam] = useState("pending")
  const [zoom,setZoom] = useState(4)
  const [lum,setLum] = useState(0.7)
  useEffect(()=>{
    let stream=null, dead=false
    const go = async()=>{
      try{
        stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:false})
        if(dead){stream.getTracks().forEach(x=>x.stop());return}
        if(vref.current){vref.current.srcObject=stream; await vref.current.play().catch(()=>{})}
        setCam("on")
      }catch(e){ setCam("off") }
    }
    go()
    return ()=>{dead=true; stream&&stream.getTracks().forEach(x=>x.stop())}
  },[])
  const conv = unit==="MOA"?1:1/3.4377
  const drop = sol? sol.dropMoa*conv : null
  const wind = sol? sol.windMoa*conv : null
  const uLbl = unit==="MOA"?"MOA":"MRAD"
  const span = unit==="MOA"?20:6                 // fondo scala griglia (unità per metà schermo)
  const px = (v)=> Math.max(-1,Math.min(1,v/span))*45  // % dal centro
  const dx = wind==null?0:px(wind), dy = drop==null?0:px(drop)
  const ticks=[-2,-1,-0.5,0.5,1,2]
  return (
    <div style={{fontFamily:FONT,color:C.white,height:"100%",display:"flex",flexDirection:"column",background:`radial-gradient(120% 60% at 50% 0%,#0b1a10 0%,${C.screenBg} 40%,${C.screenBg2} 100%)`}}>
      <div style={{flex:1,overflowY:"auto",padding:"calc(env(safe-area-inset-top,0px) + 10px) 16px 14px"}}>
        <Head title={t("Reticolo")}/>
        <div style={{...card,position:"relative",height:330,overflow:"hidden",marginBottom:12,background:"#07100a"}}>
          <video ref={vref} playsInline muted autoPlay style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover",transform:`scale(${1+(zoom-4)*0.18})`,opacity:cam==="on"?lum:0,transition:"opacity .3s"}}/>
          {cam!=="on"&&<div style={{position:"absolute",inset:0,background:"radial-gradient(circle at 50% 40%,#1b2a1a,#07100a)"}}/>}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{position:"absolute",inset:0,width:"100%",height:"100%"}}>
            <line x1="50" y1="0" x2="50" y2="100" stroke="#e9e7d0" strokeWidth=".5" opacity=".9"/>
            <line x1="0" y1="50" x2="100" y2="50" stroke="#e9e7d0" strokeWidth=".5" opacity=".9"/>
            {ticks.map(v=>{const o=Math.abs(v)/2*45;return (<g key={v}>
              <line x1={50+Math.sign(v)*o} x2={50+Math.sign(v)*o} y1="48.5" y2="51.5" stroke="#e9e7d0" strokeWidth=".4"/>
              <line y1={50+Math.sign(v)*o} y2={50+Math.sign(v)*o} x1="48.5" x2="51.5" stroke="#e9e7d0" strokeWidth=".4"/></g>)})}
            <line x1="50" y1="50" x2={50+dx} y2={50+dy} stroke={C.gold} strokeWidth=".35" strokeDasharray="1.5 1.5" opacity=".8"/>
            <circle cx={50+dx} cy={50+dy} r="2.2" fill="none" stroke={C.gold} strokeWidth=".6"/><circle cx={50+dx} cy={50+dy} r=".9" fill={C.gold}/>
          </svg>
          <div style={{position:"absolute",top:10,left:"50%",transform:"translateX(-50%)",border:`1px solid ${C.border}`,background:"rgba(8,16,11,.8)",borderRadius:12,padding:"3px 12px",font:"600 13px "+FONT}}>{uLbl==="MRAD"?"MIL":"MOA"} <b>{fmtN(span/10,1)}</b></div>
          <div style={{position:"absolute",left:`${50+dx+3}%`,top:`${Math.max(4,Math.min(60,50+dy-18))}%`,border:`1px solid ${C.gold}`,background:"rgba(20,16,4,.82)",borderRadius:10,padding:"6px 10px",font:"600 12px "+FONT,maxWidth:"60%"}}>
            <div style={{color:C.gold,letterSpacing:".06em"}}>{t("PUNTO DI MIRA")}</div>
            <div>{t("ALZO")} {drop==null?"—":fmtN(drop,2)} • {t("DERIVA")} {wind==null?"—":fmtN(Math.abs(wind),1)}</div>
          </div>
          <div style={{position:"absolute",left:10,bottom:10,border:`1px solid ${C.border}`,background:"rgba(8,16,11,.8)",borderRadius:12,padding:"4px 12px",font:"600 13px "+FONT}}>{t("ZERO")} +</div>
          <div style={{position:"absolute",right:10,bottom:10,border:`1px solid ${C.border}`,background:"rgba(8,16,11,.8)",borderRadius:12,padding:"4px 12px",font:"600 13px "+FONT}}>{caliber}</div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:12}}>
          <div style={{...card,borderColor:"#6f7221",padding:"10px 12px",textAlign:"center"}}><div style={lab}>{t("Alzo")}</div><div style={{font:"800 32px "+FONT,color:C.gold}}>{drop==null?"—":fmtN(Math.abs(drop),2)}</div><div style={{font:"700 14px "+FONT,color:C.gold}}>{uLbl}</div></div>
          <div style={{...card,padding:"10px 12px",textAlign:"center"}}><div style={lab}>{t("Deriva")}</div><div style={{font:"800 32px "+FONT}}>{wind==null?"—":fmtN(Math.abs(wind),1)}</div><div style={{font:"700 14px "+FONT}}>{uLbl}</div></div>
          <div style={{...card,padding:"10px 12px",textAlign:"center",...(cant==null?{}:{borderColor:"#3d6a2a",background:"linear-gradient(160deg,#122a14,#0c1510)"})}}>
            <div style={lab}>CANT</div>
            <div style={{font:"800 32px "+FONT,color:cant==null?C.grey:C.neon}}>{cant==null?"n.d.":fmtN(cant,1)+"°"}</div>
            <div style={{font:"500 11px "+FONT,color:C.label}}>{cant==null?t("senza sorgente"):""}</div></div>
        </div>
        <div style={{...card,padding:"10px 14px",marginBottom:10,display:"flex",alignItems:"center",gap:10}}>
          <span style={{...lab,color:C.white}}>{t("Zoom")}</span>
          <div style={{flex:1,display:"flex",gap:8,justifyContent:"flex-end"}}>
            {[4,6,8,12].map(z=>(<button key={z} onClick={()=>setZoom(z)} style={{minWidth:48,height:34,borderRadius:10,cursor:"pointer",font:"600 15px "+FONT,
              border:`1px solid ${zoom===z?C.gold:C.border}`,background:zoom===z?"#2a2310":"transparent",color:zoom===z?C.gold:C.white}}>x{z}</button>))}
          </div>
        </div>
        <div style={{...card,padding:"6px 14px",display:"flex",alignItems:"center",gap:14}}>
          <span style={{...lab,color:C.white}}>{t("Luminosità")}</span>
          <input type="range" className="ui2-range" min="20" max="100" value={Math.round(lum*100)} onChange={e=>setLum(+e.target.value/100)} style={{flex:1}}/>
        </div>
      </div>
      <div style={{padding:"0 16px 10px"}}><button onClick={h.onLegacy} style={{width:"100%",height:40,borderRadius:12,border:`1px solid ${C.border}`,background:"transparent",color:C.label,font:"600 13px "+FONT,cursor:"pointer"}}>{t("Tracciati e registro colpi")}</button></div>
      <TabBar active="reticle" goTab={h.goTab} hasSession={h.hasSession} t={t}/>
    </div>
  )
}
