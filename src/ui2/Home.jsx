import React from "react"
import "./fonts.css"
import { C, FONT } from "./tokens.js"
import { Logo, IcGear, IcUser, IcWind, IcClock, IcChevR, IcPlay, IcStop } from "./icons.jsx"
import TabBar from "./TabBar.jsx"
import { card, goldGlow } from "./Page.jsx"

const CHIPS = [50,100,150,200,300]
const lab = {font:"600 11px "+FONT,letterSpacing:".12em",color:C.label,textTransform:"uppercase"}

function Compass({angle}){
  const a = Number.isFinite(angle)?angle:0
  const ticks = Array.from({length:36},(_,i)=>i*10)
  return (
    <svg width="150" height="150" viewBox="-66 -66 132 132" aria-hidden="true">
      <circle r="62" fill="#070d09" stroke={C.border} strokeWidth="1.5"/>
      <circle r="44" fill="none" stroke="#162319" strokeWidth="1"/>
      {ticks.map(d=>(
        <line key={d} x1="0" y1="-62" x2="0" y2={d%90===0?-54:-58} stroke={d%90===0?"#6f7d6f":"#34433a"} strokeWidth="1.2" transform={`rotate(${d})`}/>
      ))}
      <text y="-40" textAnchor="middle" fill={C.white} style={{font:"700 11px "+FONT}}>N</text>
      <g transform={`rotate(${a-90})`}>
        <line x1="-48" y1="0" x2="48" y2="0" stroke={C.gold} strokeWidth="2"/>
        <path d="M48 0l-9 -5v10z" fill={C.gold}/>
      </g>
      <circle r="6" fill={C.gold}/><circle r="2.2" fill="#0a0f0a"/>
    </svg>
  )
}

function windWord(angle, t){
  const a = ((angle%360)+360)%360
  if(a>=22.5&&a<157.5) return t("Da destra")
  if(a>=202.5&&a<337.5) return t("Da sinistra")
  return a<22.5||a>=337.5 ? t("Frontale") : t("Di coda")
}

export default function Home({h}){
  const { t, fmtN, unit, sol, dist, distShown, onDist, onStepDist, profileName, caliber, bcModel, bcVal,
    wind, windAngle, windLabelUnit, onOpen, goTab, timerShown, timerPct, timerRunning, onTimer,
    onToggleTimer, stageLabel, tof, vel, velUnit, ene, eneUnit, distUnit, hasSession } = h
  const conv = unit==="MOA"?1:1/3.4377
  const alt = unit==="MOA"?1/3.4377:1
  const drop = sol? sol.dropMoa*conv : null
  const windC = sol? sol.windMoa*conv : null
  const dropAlt = sol? sol.dropMoa*alt : null
  const up = drop==null || drop>=0
  const bar = drop==null?0:Math.min(1,Math.abs(drop)/(unit==="MOA"?40:12))
  const wbar = windC==null?0:Math.min(1,Math.abs(windC)/(unit==="MOA"?20:6))
  const uLbl = unit==="MOA"?"MOA":"MRAD"
  const subName = profileName.startsWith(caliber)&&profileName.length>caliber.length ? profileName.slice(caliber.length).trim() : profileName
  const uAlt = unit==="MOA"?"MRAD":"MOA"
  return (
    <div style={{minHeight:"100%",display:"flex",flexDirection:"column",fontFamily:FONT,color:C.white,
      background:`radial-gradient(120% 60% at 50% 0%,#0b1a10 0%,${C.screenBg} 40%,${C.screenBg2} 100%)`}}>
      <div style={{flex:1,overflowY:"auto",WebkitOverflowScrolling:"touch",padding:"calc(env(safe-area-inset-top,0px) + 10px) 16px 12px"}}>
        {/* header */}
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
          <Logo/>
          <div style={{display:"flex",gap:14,alignItems:"center",color:C.white}}>
            <button aria-label="Setup" onClick={()=>goTab("setup")} style={{background:"none",border:"none",color:"inherit",padding:6,cursor:"pointer"}}><IcGear/></button>
            <button aria-label="Setup tiratore" onClick={()=>goTab("setup")} style={{width:36,height:36,borderRadius:"50%",border:`1.5px solid ${C.white}`,background:"none",color:"inherit",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}><IcUser/></button>
          </div>
        </div>

        {/* profilo */}
        <div onClick={()=>goTab("profiles")} style={{...card,position:"relative",padding:"8px 16px 8px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10,cursor:"pointer",overflow:"hidden"}}>
          <span style={{position:"absolute",left:0,top:0,bottom:0,width:5,background:`linear-gradient(${C.gold},${C.goldBtn})`}}/>
          <div style={{minWidth:0}}>
            <div style={lab}>{t("Profilo")}</div>
            <div style={{font:"800 34px "+FONT,letterSpacing:".01em",lineHeight:1.05,color:C.white,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{caliber}</div>
            <div style={{font:"500 14px "+FONT,color:"#b9c2b4",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{subName}</div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:12,flexShrink:0}}>
            <div style={{border:`1px solid ${C.goldBtn}`,borderRadius:12,padding:"6px 12px",textAlign:"center",font:"700 13px "+FONT,color:C.gold,lineHeight:1.25}}>
              BC {bcModel}<br/>{fmtN(bcVal,3)}
            </div>
            <span style={{color:C.white}}><IcChevR/></span>
          </div>
        </div>

        {/* distanza */}
        <div style={{...card,padding:"10px 16px 12px",marginBottom:10}}>
          <div style={lab}>{t("Distanza")}</div>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",margin:"0 0 8px"}}>
            <button aria-label="−" onClick={()=>onStepDist(-5)} style={{width:46,height:46,borderRadius:"50%",border:`1.5px solid #3a4a3a`,background:"none",color:C.white,font:"400 28px "+FONT,cursor:"pointer"}}>−</button>
            <button onClick={()=>onOpen("solver")} aria-label={t("Modifica distanza")} style={{background:"none",border:"none",color:C.white,cursor:"pointer",display:"flex",alignItems:"baseline",gap:6}}>
              <span style={{font:"800 70px "+FONT,lineHeight:1,letterSpacing:"-.02em"}}>{distShown}</span>
              <span style={{font:"700 26px "+FONT,color:C.gold}}>{distUnit}</span>
            </button>
            <button aria-label="+" onClick={()=>onStepDist(5)} style={{width:44,height:44,borderRadius:"50%",border:`1.5px solid #3a4a3a`,background:"none",color:C.white,font:"400 26px "+FONT,cursor:"pointer"}}>+</button>
          </div>
          <div style={{display:"flex",background:"#09100b",border:`1px solid ${C.border}`,borderRadius:14,padding:3}}>
            {CHIPS.map(d=>(
              <button key={d} onClick={()=>onDist(d)} style={{flex:1,height:34,border:"none",borderRadius:11,cursor:"pointer",font:"600 15px "+FONT,
                background:distShown===d?C.glassGold:"transparent",boxShadow:distShown===d?"inset 0 1px 0 rgba(255,255,255,.4)":"none",color:distShown===d?"#0a0a05":C.white}}>{d}</button>
            ))}
          </div>
        </div>

        {/* alzo / deriva */}
        <div style={{display:"grid",gridTemplateColumns:"1.12fr 1fr",gap:10,marginBottom:10}}>
          <div onClick={()=>onOpen("solver")} style={{...card,...goldGlow,padding:"10px 14px 10px",cursor:"pointer"}}>
            <div style={lab}>{t("Alzo")}</div>
            <div style={{font:"800 58px "+FONT,lineHeight:1,color:C.gold,letterSpacing:"-.01em"}}>{drop==null?"—":fmtN(Math.abs(drop),2)}</div>
            <div style={{font:"800 19px "+FONT,color:C.gold,display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
              <span>{drop!=null&&!up?"↓ ":""}{uLbl}</span>
              <span style={{font:"600 12px "+FONT}}>{up?"▲":"▼"} {dropAlt==null?"":fmtN(Math.abs(dropAlt),1)} {uAlt}</span>
            </div>
            <div style={{height:5,borderRadius:3,background:"#2a2310",marginTop:10,overflow:"hidden"}}><div style={{width:`${bar*100}%`,height:"100%",background:`linear-gradient(90deg,${C.goldBtn},${C.gold})`}}/></div>
          </div>
          <div style={{...card,padding:"10px 14px 10px"}}>
            <div style={lab}>{t("Deriva")}</div>
            <div style={{font:"800 58px "+FONT,lineHeight:1,color:C.white,letterSpacing:"-.01em"}}>{windC==null?"—":fmtN(Math.abs(windC),1)}</div>
            <div style={{font:"800 19px "+FONT,color:C.white,display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
              <span>{uLbl}</span>
              <span style={{font:"600 12px "+FONT,color:"#b9c2b4"}}>{windC==null||Math.abs(windC)<0.005?"":(windC>0?"→ "+t("DX"):"← "+t("SX"))}</span>
            </div>
            <div style={{height:5,borderRadius:3,background:"#1a221b",marginTop:10,overflow:"hidden"}}><div style={{width:`${wbar*100}%`,height:"100%",background:"linear-gradient(90deg,#8d978d,#f6f4e9)"}}/></div>
          </div>
        </div>

        {/* vento */}
        <div onClick={()=>onOpen("wind")} style={{...card,padding:"8px 14px 8px 16px",marginBottom:10,display:"flex",alignItems:"center",justifyContent:"space-between",cursor:"pointer"}}>
          <div>
            <div style={{...lab,display:"flex",alignItems:"center",gap:8}}><IcWind/>{t("Vento")}</div>
            <div style={{marginTop:6}}><span style={{font:"800 54px "+FONT,lineHeight:1}}>{fmtN(wind,1)}</span><span style={{font:"700 24px "+FONT,color:C.gold,marginLeft:6}}>{windLabelUnit}</span></div>
          </div>
          <div style={{position:"relative",textAlign:"center",borderLeft:"1px solid #1d2c20",paddingLeft:10}}>
            <Compass angle={windAngle}/>
            <div style={{position:"absolute",right:-4,top:52,font:"700 12px "+FONT,color:C.gold}}>{Math.round(windAngle)}°</div>
            <div style={{font:"600 12px "+FONT,color:"#b9c2b4",marginTop:-6}}>{windWord(windAngle,t)}</div>
          </div>
        </div>

        {/* TOF / velocità / energia */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:10}}>
          {[[t("TOF"),tof,"s"],[t("Velocità"),vel,velUnit],[t("Energia"),ene,eneUnit]].map(([l,v,u])=>(
            <div key={l} style={{...card,padding:"8px 12px"}}>
              <div style={lab}>{l}</div>
              <div style={{font:"700 27px "+FONT,marginTop:2}}>{v}</div>
              <div style={{font:"500 12px "+FONT,color:C.label}}>{u}</div>
            </div>
          ))}
        </div>

        {/* timer stage */}
        <div style={{...card,padding:"10px 12px",display:"flex",alignItems:"center",gap:12,marginBottom:6}}>
          <button onClick={()=>onOpen("stage")} aria-label="Stage" style={{flexShrink:0,width:56,height:52,borderRadius:12,border:`1px solid ${C.goldBtn}`,background:"linear-gradient(160deg,#2a2310,#15130a)",color:C.gold,cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:2,boxShadow:"inset 0 1px 0 rgba(255,255,255,.12)"}}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg><span style={{font:"700 10px "+FONT,letterSpacing:".12em"}}>STAGE</span></button>
          <div onClick={onTimer} style={{flex:1,minWidth:0,cursor:"pointer"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
              <span style={{font:"600 13px "+FONT,color:"#cfd8cf"}}>{t("Timer stage")}</span>
              <span style={{font:"700 22px "+FONT}}>{timerShown}</span>
              <span style={{font:"600 11px "+FONT,color:C.label,letterSpacing:".06em",textTransform:"uppercase"}}>{stageLabel}</span>
            </div>
            <div style={{height:5,borderRadius:3,background:"#16201a",marginTop:6,overflow:"hidden"}}><div style={{width:`${timerPct*100}%`,height:"100%",background:`linear-gradient(90deg,${C.limeDark},${C.neon})`,transition:"width .9s linear"}}/></div>
          </div>
          <button onClick={onToggleTimer} aria-label={timerRunning?"Stop":"Start"} style={{width:42,height:42,borderRadius:12,border:`1px solid ${C.goldBtn}`,background:"#2a2310",color:C.gold,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",flexShrink:0}}>{timerRunning?<IcStop/>:<IcPlay/>}</button>
        </div>
      </div>
      <TabBar active="home" goTab={goTab} hasSession={hasSession} t={t}/>
    </div>
  )
}
