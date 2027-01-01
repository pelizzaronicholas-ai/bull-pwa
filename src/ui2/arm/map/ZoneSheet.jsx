import React, { useState, useRef } from "react"
import { C, FONT } from "../../tokens.js"
import { downloadZone, estimateMB, removeZone } from "./download.js"
import { MAX_ZONES } from "./zones.js"

// Foglio "Zona offline": scegli il centro e il raggio, scarica, oppure elimina / importa un file .pmtiles.
const btn = (on) => ({ font:`700 13px ${FONT}`, letterSpacing:".04em", padding:"10px 14px", borderRadius:9, cursor:"pointer", border:`1px solid ${C.gold}`, color:on?"#0a0f0a":C.gold, background:on?C.gold:"transparent" })

export default function ZoneSheet({ t, zone, gps, getMapCenter, onClose, onDone, onDelete, onImport }){
  const zones = (zone && zone.tiles && zone.tiles.zones) || []
  const full = zones.length >= MAX_ZONES
  const [name, setName] = useState("")
  const [src, setSrc] = useState(gps ? "gps" : "map")
  const [km, setKm] = useState(5)
  const [st, setSt] = useState(null)      // {done,total,phase,bytes}
  const [err, setErr] = useState("")
  const ctl = useRef(null)
  const [lat, setLat] = useState(""), [lon, setLon] = useState("")
  const num = v => parseFloat(String(v).replace(",","."))
  const la = num(lat), lo = num(lon)
  const coordOk = isFinite(la) && isFinite(lo) && Math.abs(la)<=85 && Math.abs(lo)<=180
  const mc = getMapCenter && getMapCenter()
  const center = src==="coord" ? (coordOk ? {lat:la,lon:lo} : null) : src==="gps" && gps ? gps : mc
  const mb = center ? estimateMB(center, km) : 0
  const busy = !!st

  const go = async ()=>{
    setErr(""); ctl.current = new AbortController(); setSt({done:0,total:1,phase:t("Preparazione…")})
    try{ const m = await downloadZone({ center, radiusKm:km, name, onProgress:setSt, signal:ctl.current.signal }); setSt(null); onDone(m) }
    catch(e){ setSt(null); if(e && e.name!=="AbortError") setErr(String(e.message||e)) }
  }
  const pct = st ? Math.min(100, Math.round(st.done/Math.max(1,st.total)*100)) : 0
  const chip = (on, label, f) => <button key={label} onClick={f} disabled={busy} style={{...btn(on),flex:1,padding:"9px 6px"}}>{label}</button>

  return (
    <div style={{position:"fixed",inset:0,zIndex:50,background:"rgba(0,0,0,.86)",display:"flex",alignItems:"center",justifyContent:"center",padding:12,overflowY:"auto"}} data-noswipe>
      <div style={{width:"100%",maxWidth:430,maxHeight:"100%",overflowY:"auto",background:"#0c1510",border:"1px solid rgba(207,209,58,.4)",borderRadius:14,padding:16,fontFamily:FONT,color:C.white}}>
        <div style={{font:`700 16px ${FONT}`,letterSpacing:".08em",color:C.gold,marginBottom:10}}>{t("ZONA OFFLINE")}</div>
        {zones.length>0 && <div style={{marginBottom:10}}>
          <div style={{font:`600 11px ${FONT}`,letterSpacing:".08em",color:"#8fa08f",marginBottom:6}}>{t("ZONE SALVATE")} {zones.length}/{MAX_ZONES}</div>
          {zones.map(z=><div key={z.id} style={{display:"flex",alignItems:"center",gap:8,padding:"7px 0",borderBottom:"1px solid #1d2c20"}}>
            <div style={{flex:1,minWidth:0}}>
              <div style={{font:`700 13px ${FONT}`,color:C.white,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{z.name}</div>
              <div style={{font:`500 11px ${FONT}`,color:"#8fa08f"}}>{z.radiusKm} km · {Math.round(z.bytes/1048576)} MB · {new Date(z.when).toLocaleDateString("it-IT")}{z.hasTerrain?"":" · "+t("senza terreno")}</div>
            </div>
            <button disabled={busy} onClick={async()=>{ if(confirm(`Eliminare la zona «${z.name}»?`)){ await removeZone(z.id); onDone() } }} style={{background:"none",border:"1px solid #4a2a26",color:"#ff8a6c",borderRadius:7,padding:"6px 10px",font:`600 11px ${FONT}`,cursor:"pointer"}}>{t("Elimina")}</button>
          </div>)}
        </div>}
        {!full && <>
        <div style={{font:`600 11px ${FONT}`,letterSpacing:".08em",color:"#8fa08f",margin:"6px 0 6px"}}>{t("CENTRO DELLA ZONA")}</div>
        <div style={{display:"flex",gap:8}}>{[gps&&chip(src==="gps",t("Dove sono"),()=>setSrc("gps")), chip(src==="map"||(!gps&&src!=="coord"),t("Centro mappa"),()=>setSrc("map")), chip(src==="coord",t("Lat / Lon"),()=>setSrc("coord"))].filter(Boolean)}</div>
        {src==="coord" && <div style={{display:"flex",gap:8,marginTop:8}}>
          {[[lat,setLat,"Latitudine  45.9256"],[lon,setLon,"Longitudine  11.0873"]].map(([v,f,ph],i)=>
            <input key={i} value={v} onChange={e=>f(e.target.value)} placeholder={ph} inputMode="decimal" disabled={busy}
              style={{flex:1,minWidth:0,font:`600 14px ${FONT}`,color:C.white,background:"#0a110c",border:`1px solid ${v&&!isFinite(num(v))?"#ff8a6c":"#2a3a2c"}`,borderRadius:8,padding:"10px 10px",outline:"none"}}/>)}
        </div>}
        <div style={{font:`600 11px ${FONT}`,letterSpacing:".08em",color:"#8fa08f",margin:"12px 0 6px"}}>{t("RAGGIO")}</div>
        <div style={{display:"flex",gap:8}}>{[3,5,10].map(k=>chip(km===k,k+" km",()=>setKm(k)))}</div>
        <div style={{font:`600 11px ${FONT}`,letterSpacing:".08em",color:"#8fa08f",margin:"12px 0 6px"}}>{t("NOME DEL CAMPO")}</div>
        <input value={name} onChange={e=>setName(e.target.value)} disabled={busy} maxLength={40} placeholder={t("es. Poligono di Roncade")}
          style={{width:"100%",boxSizing:"border-box",font:`600 14px ${FONT}`,color:C.white,background:"#0a110c",border:"1px solid #2a3a2c",borderRadius:8,padding:"10px 10px",outline:"none"}}/>
        <div style={{font:`500 12px ${FONT}`,color:"#c9cdbb",margin:"12px 0"}}>{t("Peso stimato")}: ≈ {mb} MB. {t("Serve la connessione solo per il download; dopo la mappa funziona offline.")}</div>
        </>}
        {full && <div style={{font:`500 12px ${FONT}`,color:"#ffb86c",margin:"4px 0 12px"}}>{t("Hai raggiunto il limite di 5 zone: eliminane una per scaricarne un'altra.")}</div>}
        {st && <div style={{margin:"6px 0 12px"}}>
          <div style={{height:8,borderRadius:4,background:"#1d2c20",overflow:"hidden"}}><div style={{width:pct+"%",height:"100%",background:C.gold,transition:"width .2s"}}/></div>
          <div style={{font:`500 12px ${FONT}`,color:"#c9cdbb",marginTop:6}}>{st.phase} {pct}%{st.bytes?` · ${(st.bytes/1048576).toFixed(1)} MB`:""}</div>
        </div>}
        {!busy && <div style={{margin:"0 0 12px",padding:"9px 11px",border:"1px dashed #3a4a3c",borderRadius:9,font:`500 12px ${FONT}`,color:"#8fa08f",lineHeight:1.4}}>
          <span style={{color:C.gold,font:`700 11px ${FONT}`,letterSpacing:".06em"}}>{t("MAPPA ONLINE")} · {t("IN ARRIVO")}</span><br/>{t("Nell'app degli store: mappa che segue la tua posizione, a carico dell'utente. In alternativa, scarichi la zona offline.")}
        </div>}
        {err && <div style={{font:`500 12px ${FONT}`,color:"#ff8a6c",marginBottom:10}}>{err}</div>}
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          {busy ? <button onClick={()=>ctl.current&&ctl.current.abort()} style={{...btn(false),flex:1}}>{t("ANNULLA")}</button>
                : <>{!full&&<button onClick={go} disabled={!center} style={{...btn(true),flex:2}}>{t("SCARICA ZONA")}</button>}<button onClick={onClose} style={{...btn(false),flex:1}}>{t("CHIUDI")}</button></>}
        </div>
        {!busy && <div style={{display:"flex",gap:14,marginTop:12,font:`500 11px ${FONT}`}}>
          {(zone&&zone.basemap) && <button onClick={onDelete} style={{background:"none",border:"none",color:"#ff8a6c",cursor:"pointer",padding:0,font:"inherit"}}>{t("Elimina file importato")}</button>}
          <button onClick={onImport} style={{background:"none",border:"none",color:"#8fa08f",cursor:"pointer",padding:0,font:"inherit"}}>{t("Importa file .pmtiles")}</button>
        </div>}
      </div>
    </div>
  )
}
