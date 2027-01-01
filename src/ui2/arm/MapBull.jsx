import React, { useState, useEffect, useRef, useMemo, lazy, Suspense } from "react"
import "../fonts.css"
import { C, FONT } from "../tokens.js"
import { Logo } from "../icons.jsx"
import { useLandscape } from "./useOrient.js"
import { ArmBar } from "./StageBull.jsx"
import { useSwipe, sand } from "./armShared.jsx"
import { haversine, sampleRoute, fmtCoord } from "./map/geo.js"
import { DEMO_POINTS, DEMO_CENTER, demoElev } from "./map/demo.js"
import { loadZone, saveZoneFile, clearZone, registerFile, tileStoreSource } from "./map/zones.js"
import ZoneSheet from "./map/ZoneSheet.jsx"
import { PmTerrain } from "./map/terrain.js"
import Profile from "./map/Profile.jsx"
import { PMTiles, FileSource } from "pmtiles"
const MapView = lazy(()=>import("./map/MapView.jsx"))

// MAPPA (modalità braccio): mappa offline con YOU / WP / T, profilo altimetrico e statistiche del percorso.
// I punti WP1..WP5 e T1..T5 li posiziona l'utente con pressione lunga sulla mappa.
const WPS = ["wp1","wp2","wp3","wp4","wp5"], TGS = ["t1","t2","t3","t4","t5"], PT = [...WPS,...TGS]
const PTL = Object.fromEntries(PT.map(k=>[k,k.toUpperCase()]))
const card = { background:"linear-gradient(180deg,rgba(16,24,17,.96),rgba(9,14,10,.98))", border:"1px solid rgba(207,209,58,.16)", borderRadius:14 }

function IcBars(){ return <svg width="16" height="14" viewBox="0 0 16 14" fill={C.gold} aria-hidden="true"><rect x="1" y="7" width="3" height="6" rx=".5"/><rect x="6.5" y="2" width="3" height="11" rx=".5"/><rect x="12" y="5" width="3" height="8" rx=".5"/></svg> }
const ico = { fill:"none", stroke:"currentColor", strokeWidth:1.6, strokeLinecap:"round", strokeLinejoin:"round" }
function IcMount(){ return <svg width="24" height="18" viewBox="0 0 24 18" {...ico} aria-hidden="true"><path d="M1 16 8 4l4 7 3-4 8 9z"/><path d="M6 8l2 2 2-2"/></svg> }
function IcRoute(){ return <svg width="20" height="20" viewBox="0 0 20 20" {...ico} aria-hidden="true"><circle cx="4" cy="16" r="2"/><circle cx="16" cy="4" r="2"/><path d="M6 15c7 0 1-7 8-9"/></svg> }
function IcUp(){ return <svg width="16" height="18" viewBox="0 0 16 18" {...ico} strokeWidth="2.2" aria-hidden="true"><path d="M8 17V2M2 8l6-6 6 6"/></svg> }

// Direzione del telefono (0 = nord): bussola di iOS (webkitCompassHeading), corretta per l'orientamento dello schermo
function useHeading(){
  const [hd, setHd] = useState(null)
  const [needTap, setNeedTap] = useState(false)
  const cur = useRef(null)
  const start = async (fromTap) => {
    try{
      const D = window.DeviceOrientationEvent
      if(D && typeof D.requestPermission==="function"){
        if(!fromTap){ setNeedTap(true); return false }
        const r = await D.requestPermission(); if(r!=="granted") return false
        setNeedTap(false)
      }
    }catch(e){ return false }
    return true
  }
  useEffect(()=>{
    const onOri = e => {
      let h = null
      if(typeof e.webkitCompassHeading==="number") h = e.webkitCompassHeading
      else if(e.absolute && typeof e.alpha==="number") h = (360 - e.alpha) % 360
      if(h==null || isNaN(h)) return
      const ang = (window.screen && screen.orientation && typeof screen.orientation.angle==="number") ? screen.orientation.angle : ((window.orientation||0)+360)%360
      const t = (h + ang) % 360
      // filtro passa-basso sull'angolo (percorso più corto)
      const p = cur.current
      const n = p==null ? t : (p + ((((t-p)%360)+540)%360-180)*0.25 + 360) % 360
      cur.current = n; setHd(n)
    }
    window.addEventListener("deviceorientationabsolute", onOri, true)
    window.addEventListener("deviceorientation", onOri, true)
    start(false)
    return ()=>{ window.removeEventListener("deviceorientationabsolute", onOri, true); window.removeEventListener("deviceorientation", onOri, true) }
  }, [])
  return { hd, needTap, enable: ()=>start(true) }
}

function Compass({ size, heading }){
  const rot = heading==null ? 0 : -heading
  return (
    <svg width={size} height={size} viewBox="-50 -50 100 100" aria-hidden="true" style={{display:"block"}}>
      <circle r="46" fill="rgba(6,10,7,.85)" stroke="#5b6a52" strokeWidth="2"/>
      <g style={{transform:`rotate(${rot}deg)`,transformOrigin:"0 0",transition:"transform .12s linear"}}>
        <circle r="38" fill="none" stroke="#2a3a2c"/>
        {Array.from({length:36},(_,i)=><line key={i} y1="-46" y2={i%9===0?-39:-42} stroke="#7c8a74" strokeWidth={i%9===0?2:1} transform={`rotate(${i*10})`}/>)}
        {[["N",0,-28],["E",28,1],["S",0,32],["W",-28,1]].map(([l,x,y])=><text key={l} x={x} y={y} textAnchor="middle" fill={sand} style={{font:`700 ${l==="N"?13:10}px ${FONT}`}}>{l}</text>)}
        <path d="M0 -24 5 0H-5z" fill={C.gold} style={{filter:`drop-shadow(0 0 4px ${C.gold})`}}/><path d="M0 24 5 0H-5z" fill="#6b756b"/>
      </g>
      <circle r="2.5" fill="#101510" stroke="#aab"/>
      <path d="M0 -50 4.5 -43H-4.5z" fill={C.white} opacity=".9"/>
    </svg>
  )
}

function niceScale(mpp){ // metri per pixel -> lunghezza "tonda" (m) e larghezza px (<= 130)
  const tgt = mpp*130, e = 10**Math.floor(Math.log10(tgt)), f = tgt/e
  const L = (f>=5?5:f>=2.5?2.5:f>=2?2:1)*e
  return { L:Math.round(L), px:L/mpp }
}

function Title({ coord, land }){
  return (
    <div style={{textAlign:land?"center":"right",flexShrink:0}}>
      <div style={{font:`800 ${land?34:38}px ${FONT}`,letterSpacing:".02em",color:sand,lineHeight:1,textShadow:"0 1px 0 rgba(0,0,0,.5)"}}>MAPPA</div>
      <div style={{display:"inline-block",marginTop:4,paddingBottom:3,borderBottom:`2px solid ${C.gold}`,boxShadow:`0 2px 8px -2px ${C.gold}`,font:`600 ${land?13:14}px ${FONT}`,letterSpacing:".04em",color:C.gold}}>{coord}</div>
    </div>
  )
}

export default function MapBull({ h }){
  const { goPage, gps, points, onPoints, t, mates } = h
  const land = useLandscape()
  const sw = useSwipe(()=>goPage("squadra"), ()=>goPage("vento"))
  const [zone, setZone] = useState(null)   // null = in caricamento, {} = nessuna zona
  const [terrain, setTerrain] = useState(null)
  const [scale, setScale] = useState(null)
  const [menu, setMenu] = useState(null)
  const [elev, setElev] = useState(null)
  const file = useRef(null)
  const [mapObj, setMapObj] = useState(null)
  const [sheet, setSheet] = useState(false)
  const [cleared, setCleared] = useState(false)
  const { hd, needTap, enable } = useHeading()

  useEffect(()=>{ loadZone().then(z=>setZone(z)) }, [])
  const real = !!(zone && (zone.basemap || zone.tiles))
  useEffect(()=>{
    setTerrain(null)
    if(zone && zone.tiles && zone.tiles.hasTerrain) setTerrain(new PmTerrain(tileStoreSource("terrain"), { minZoom:0, maxZoom:zone.tiles.terrainMaxZoom }))
    else if(zone && zone.terrain){ (async()=>{ const pm = registerFile(zone.terrain.file); setTerrain(new PmTerrain(pm, await pm.getHeader())) })() }
  }, [zone && zone.terrain && zone.terrain.name, zone && zone.tiles && zone.tiles.when])
  // centro iniziale della mappa reale: zona scaricata / file importato / GPS
  // con più zone: quella più vicina al GPS, altrimenti l'ultima scaricata
  const nearest = zone && zone.tiles && gps ? zone.tiles.zones.reduce((a,z)=>(haversine(gps,z.center)<haversine(gps,a.center)?z:a)) : null
  const zc = zone && zone.tiles ? (nearest ? [nearest.center.lon,nearest.center.lat] : [zone.tiles.center.lon, zone.tiles.center.lat])
    : zone && zone.basemap && zone.basemap.bounds ? [(zone.basemap.bounds[0]+zone.basemap.bounds[2])/2,(zone.basemap.bounds[1]+zone.basemap.bounds[3])/2]
    : gps ? [gps.lon,gps.lat] : null

  const demo = !real
  const you = gps || (demo ? DEMO_POINTS.you : null)
  const pts = useMemo(()=>{
    // punti demo solo senza GPS e mai toccati; con il GPS reale i punti li mette l'utente
    const src = demo && !gps && !cleared && (!points || !Object.keys(points).length) ? { t1:DEMO_POINTS.t1, t2:DEMO_POINTS.t2, wp1:DEMO_POINTS.wp1, wp2:DEMO_POINTS.wp2 } : (points||{})
    const o = { you }; PT.forEach(k=>{ o[k] = src[k]||null }); return o
  }, [you&&you.lat, you&&you.lon, JSON.stringify(points), demo, cleared])

  // percorso: YOU → WP1..WP5 → T1..T5 (solo i punti presenti)
  const chain = useMemo(()=>[["you","YOU"],...PT.map(k=>[k,PTL[k]])].filter(([k])=>pts[k]).map(([k,l])=>({ l, p:pts[k] })), [pts])
  const length = useMemo(()=>{ let s=0; for(let i=1;i<chain.length;i++) s+=haversine(chain[i-1].p,chain[i].p); return s }, [chain])
  const cum = useMemo(()=>{ let s=0; return chain.map((c,i)=>{ if(i) s+=haversine(chain[i-1].p,c.p); return { label:c.l, d:s } }) }, [chain])

  useEffect(()=>{
    let dead = false
    ;(async()=>{
      if(chain.length<2){ setElev(null); return }
      const sm = sampleRoute(chain.map(c=>c.p), 72)
      const e = []
      for(const s of sm){ const v = terrain ? await terrain.elevAt(s.lon,s.lat) : (demo ? demoElev(s.lon,s.lat) : null); e.push(v==null?null:{ d:s.d, e:v }) }
      if(!dead) setElev(e.every(Boolean) ? e : null)
    })()
    return ()=>{ dead = true }
  }, [chain, terrain, demo])

  const stats = useMemo(()=>{
    if(!elev) return { q:null, up:null }
    let up = 0; for(let i=1;i<elev.length;i++){ const d = elev[i].e-elev[i-1].e; if(d>0) up += d }
    return { q:elev[0].e, up }
  }, [elev])

  const sc = scale ? niceScale(scale) : null
  const coord = gps ? fmtCoord(gps.lat, gps.lon) : fmtCoord(DEMO_CENTER.lat, DEMO_CENTER.lon)
  const fmtKm = m => m>=1000 ? (m/1000).toFixed(2).replace(".",",")+" km" : Math.round(m)+" m"

  const pick = async (e)=>{
    for(const f of Array.from(e.target.files||[])){ try{ await saveZoneFile(f) }catch(err){ alert("File non valido (serve un .pmtiles): "+(err&&err.message||err)) } }
    e.target.value=""; setZone(await loadZone())
  }
  const place = (k)=>{ if(menu){ const n = { ...(points||{}) }; if(k==="del") PT.forEach(p=>{ if(n[p] && Math.abs(n[p].lat-menu.ll.lat)<0.0004 && Math.abs(n[p].lon-menu.ll.lon)<0.0006) delete n[p] }); else n[k] = menu.ll; onPoints(n); setMenu(null) } }

  const mapPanel = (
    <div style={{...card,position:"relative",overflow:"hidden",flex:1,minHeight:0,padding:0}} data-noswipe>
      {zone && <Suspense fallback={null}><MapView mode={real?"real":"demo"} zone={zone} pts={pts} mates={mates||[]} terrain={terrain} land={land} center={real?zc:null} onReady={setMapObj} onScale={setScale} onLongPress={(ll,xy)=>setMenu({ll,xy})}/></Suspense>}
      <div onClick={needTap?enable:undefined} style={{position:"absolute",top:land?-16:10,right:land?14:10,pointerEvents:needTap?"auto":"none"}}><Compass size={land?52:62} heading={hd}/>{needTap&&<div style={{textAlign:"center",font:`700 9px ${FONT}`,color:C.gold,marginTop:2,textShadow:"0 0 4px #000"}}>TOCCA</div>}</div>
      {sc&&<div style={{position:"absolute",left:12,bottom:9,pointerEvents:"none",color:"#d9d7bf",font:`600 10px ${FONT}`,textShadow:"0 0 4px #000"}}>
        <div style={{position:"relative",width:sc.px,height:12,borderLeft:"1.5px solid #d9d7bf",borderBottom:"1.5px solid #d9d7bf",borderRight:"1.5px solid #d9d7bf",boxSizing:"content-box",marginBottom:2}}><span style={{position:"absolute",left:"50%",bottom:0,height:5,borderLeft:"1.5px solid #d9d7bf"}}/></div>
        <div style={{position:"relative",width:sc.px,height:12}}><span style={{position:"absolute",left:0,transform:"translateX(-30%)"}}>0</span><span style={{position:"absolute",left:"50%",transform:"translateX(-50%)"}}>{sc.L/2}</span><span style={{position:"absolute",right:0,transform:"translateX(55%)",whiteSpace:"nowrap"}}>{sc.L} m</span></div>
      </div>}
      <div style={{position:"absolute",right:8,bottom:7,display:"flex",gap:6,alignItems:"center"}}>
        <button onClick={()=>{ if(confirm(t("Cancellare tutti i punti (WP e T)?"))){ onPoints({}); setCleared(true); setMenu(null) } }} style={{font:`600 10px ${FONT}`,letterSpacing:".06em",color:"#ff8a6c",background:"rgba(8,12,8,.85)",border:"1px solid rgba(255,120,90,.45)",borderRadius:6,padding:"4px 8px",cursor:"pointer"}}>CLEAR</button>
        {zone && <button onClick={()=>setSheet(true)} style={{font:`600 10px ${FONT}`,letterSpacing:".06em",color:demo?C.gold:"#8fa08f",background:"rgba(8,12,8,.85)",border:`1px solid ${demo?"rgba(207,209,58,.4)":"#2a3a2c"}`,borderRadius:6,padding:"4px 8px",cursor:"pointer"}}>{demo?t("DEMO · SCARICA ZONA"):t("ZONA OFFLINE")}</button>}
        <input ref={file} type="file" multiple accept=".pmtiles" style={{display:"none"}} onChange={pick}/>
      </div>
      {sheet && <ZoneSheet t={t} zone={zone} gps={gps} getMapCenter={()=>{ const c = mapObj && mapObj.getCenter(); return c ? {lat:c.lat,lon:c.lng} : (gps||null) }}
        onClose={()=>setSheet(false)} onDone={async()=>{ setZone(await loadZone()); setSheet(false) }}
        onDelete={async()=>{ if(confirm("Rimuovere la zona offline dal telefono?")){ await clearZone(); setZone({}); setSheet(false) } }}
        onImport={()=>{ setSheet(false); file.current&&file.current.click() }}/>}
      {menu && (
        <div style={{position:"absolute",left:Math.max(6,Math.min(menu.xy.x-110,((mapObj&&mapObj.getContainer().clientWidth)||320)-226)),top:Math.max(8,menu.xy.y-10),display:"flex",flexWrap:"wrap",width:220,gap:5,padding:8,borderRadius:10,background:"rgba(8,12,8,.96)",border:`1px solid ${C.gold}`,zIndex:5}}>
          {PT.map(k=><button key={k} onClick={()=>place(k)} style={{flex:"1 1 17%",minWidth:0,font:`700 12px ${FONT}`,color:k[0]==="t"?"#ff8a6c":C.gold,background:points&&points[k]?"rgba(207,209,58,.12)":"transparent",border:"1px solid #3a4a3a",borderRadius:6,padding:"8px 0"}}>{PTL[k]}</button>)}
          <button onClick={()=>place("del")} style={{flex:"1 1 100%",font:`600 11px ${FONT}`,color:"#8fa08f",background:"transparent",border:"1px solid #2a3a2c",borderRadius:6,padding:"6px 0"}}>{t("Rimuovi punto vicino")}</button>
          <button onClick={()=>setMenu(null)} style={{flex:"1 1 100%",font:`600 11px ${FONT}`,color:"#8fa08f",background:"transparent",border:"none",padding:"2px 0"}}>{t("Annulla")}</button>
        </div>
      )}
    </div>
  )

  const statCell = (icon, label, val, col, last) => (
    <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",gap:8,borderRight:last?"none":"1px solid #24321f",minWidth:0}}>
      <span style={{color:col||"#aab5a4",display:"flex"}}>{icon}</span>
      <div style={{minWidth:0}}><div style={{font:`600 ${land?9:10}px ${FONT}`,letterSpacing:".08em",color:"#aab5a4",textTransform:"uppercase"}}>{label}</div>
        <div style={{font:`700 ${land?19:21}px ${FONT}`,color:col||sand,whiteSpace:"nowrap"}}>{val}</div></div>
    </div>
  )
  const profileCard = (
    <div style={{...card,display:"flex",flexDirection:"column",minHeight:0,flex:land?1:"0 0 auto",height:land?undefined:"30%",padding:land?"10px 10px 8px":"10px 12px 8px"}}>
      <div style={{display:"flex",alignItems:"center",gap:8,font:`600 ${land?13:12}px ${FONT}`,letterSpacing:".04em",color:"#d9dcc6",textTransform:"uppercase",marginBottom:4}}><IcBars/>{t("Profilo altimetrico")}</div>
      <div style={{position:"relative",flex:1,minHeight:0}}><Profile samples={elev} marks={cum} land={land}/></div>
      <div style={{display:"flex",height:land?46:52,borderTop:"1px solid #24321f",marginTop:land?4:6,paddingTop:land?6:8}}>
        {statCell(<IcMount/>, t("Quota"), stats.q==null?"—":Math.round(stats.q)+" m")}
        {statCell(<IcRoute/>, t("Lunghezza"), chain.length>1?fmtKm(length):"—")}
        {statCell(<IcUp/>, t("Dislivello"), stats.up==null?"—":"+"+Math.round(stats.up)+" m", C.gold, true)}
      </div>
    </div>
  )

  return (
    <div {...sw} style={{height:"100%",display:"flex",flexDirection:"column",fontFamily:FONT,color:C.white,background:C.screenBg,touchAction:"pan-y"}}>
      <div style={{flex:1,minHeight:0,display:"flex",flexDirection:"column",gap:land?6:8,padding:`calc(env(safe-area-inset-top,0px) + ${land?8:12}px) calc(env(safe-area-inset-right,0px) + ${land?14:12}px) 6px calc(env(safe-area-inset-left,0px) + ${land?14:12}px)`}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0}}>
          {land ? <><div style={{flex:1}}><Logo h={26}/></div><Title coord={coord} land/><div style={{flex:1}}/></> : <><Logo h={26}/><Title coord={coord}/></>}
        </div>
        {land
          ? <div style={{flex:1,minHeight:0,display:"grid",gridTemplateColumns:"1.55fr 1fr",gap:10}}>{mapPanel}{profileCard}</div>
          : <><div style={{flex:1,minHeight:0,display:"flex"}}>{mapPanel}</div>{profileCard}</>}
      </div>
      <ArmBar active="mappa" go={goPage} land={land} icons/>
    </div>
  )
}
