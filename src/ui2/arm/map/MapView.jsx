import React, { useEffect, useRef } from "react"
import maplibregl from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
import { demoStyle, realStyle, routeLayers } from "./style.js"
import { demoGeo } from "./demo.js"
import { getProtocol, registerFile, registerTileProtocol } from "./zones.js"
import { haversine } from "./geo.js"

const LIME = "#cfd13a", RED = "#ff5a3c"
let protoDone = false

// elementi DOM dei marker (ancora al centro; le etichette sono posizionate a destra)
function mk(kind, label){
  const el = document.createElement("div")
  el.style.cssText = "width:0;height:0;position:relative;pointer-events:none;font-family:Inter,-apple-system,Arial,sans-serif"
  const lab = (txt, dx, col)=>`<div style="position:absolute;left:${dx}px;top:-11px;height:22px;padding:0 8px;display:flex;align-items:center;border-radius:5px;background:rgba(8,12,8,.82);border:1px solid ${col};color:#f3f1e2;font:700 12px Inter,Arial,sans-serif;letter-spacing:.04em;white-space:nowrap;box-shadow:0 0 8px rgba(0,0,0,.6)">${txt}</div>`
  if(kind==="you") el.innerHTML = `<div style="position:absolute;left:-20px;top:-20px;width:40px;height:40px;border-radius:50%;border:1.5px solid rgba(207,209,58,.55);box-shadow:0 0 18px rgba(207,209,58,.7), inset 0 0 12px rgba(207,209,58,.5)"></div><div style="position:absolute;left:-11px;top:-11px;width:22px;height:22px;border-radius:50%;border:1.5px solid ${LIME};background:radial-gradient(circle,#e9f07a 0 30%,rgba(207,209,58,.5) 32% 100%)"></div>${lab("YOU",24,"rgba(207,209,58,.5)")}`
  if(kind==="wp") el.innerHTML = `<svg width="18" height="16" viewBox="0 0 18 16" style="position:absolute;left:-9px;top:-14px;filter:drop-shadow(0 0 5px ${LIME})"><path d="M9 1 17 15H1z" fill="rgba(207,209,58,.35)" stroke="${LIME}" stroke-width="1.8" stroke-linejoin="round"/></svg>${lab(label,-4,"rgba(207,209,58,.45)").replace("top:-11px","top:-34px")}`
  if(kind==="t") el.innerHTML = `<svg width="20" height="24" viewBox="0 0 20 24" style="position:absolute;left:-3px;top:-22px;filter:drop-shadow(0 0 5px ${RED})"><path d="M3 2v20" stroke="#ffb8a6" stroke-width="2" stroke-linecap="round"/><path d="M3 2h13l-3.5 4.5L16 11H3z" fill="${RED}" stroke="#ff8a6c" stroke-width="1"/></svg><div style="position:absolute;left:-2px;top:-2px;width:6px;height:6px;border-radius:50%;background:#fff;box-shadow:0 0 6px ${RED}"></div>${lab(label,18,"rgba(255,120,90,.5)").replace("top:-11px","top:-26px")}`
  if(kind==="mate") el.innerHTML = `<div style="position:absolute;left:-7px;top:-7px;width:14px;height:14px;border-radius:50%;background:#5ec8ff;border:2px solid #fff;box-shadow:0 0 10px #5ec8ff"></div>${lab(label,12,"rgba(94,200,255,.55)").replace("top:-11px","top:-11px")}`
  if(kind==="dist") el.innerHTML = `<div style="position:absolute;left:-28px;top:-8px;width:56px;text-align:center;color:#c9c6a4;font:600 11px Inter,Arial,sans-serif;text-shadow:0 0 4px #000,0 0 4px #000">${label}</div>`
  return el
}
const fmtDist = m => m>=1000 ? (m/1000).toFixed(2).replace(".",",")+" km" : Math.round(m)+" m"

export default function MapView({ mode, zone, pts, mates, terrain, land, center, onLongPress, onScale, onReady }){
  const box = useRef(null), map = useRef(null), marks = useRef([]), last = useRef({})
  const cb = useRef({}); cb.current = { onLongPress, onScale }

  // crea la mappa una volta per modalità/zona
  useEffect(()=>{
    let dead = false, m
    const init = async () => {
      let style
      if(mode==="real"){
        if(zone.tiles){ registerTileProtocol(maplibregl); style = realStyle({ tiles:zone.tiles, terrain:zone.tiles.hasTerrain }) }
        else {
          if(!protoDone){ maplibregl.addProtocol("pmtiles", getProtocol().tile); protoDone = true }
          registerFile(zone.basemap.file); if(zone.terrain) registerFile(zone.terrain.file)
          style = realStyle({ terrain:!!zone.terrain })
        }
      } else style = demoStyle(demoGeo())
      if(dead) return
      m = new maplibregl.Map({ container:box.current, style, attributionControl:false, interactive:true, fadeDuration:0,
        dragRotate:false, pitchWithRotate:false, touchPitch:false, renderWorldCopies:false, center:center||[11.0873,45.9256], zoom:14, maxZoom:17.5 })
      m.touchZoomRotate.disableRotation()
      map.current = m
      m.on("load", ()=>{
        m.addSource("route",{type:"geojson",data:{type:"FeatureCollection",features:[]}})
        routeLayers.forEach(l=>m.addLayer(l))
        last.current = {}; sync(); onReady&&onReady(m)
      })
      const scale = ()=>{ const c = m.getCenter(), a = m.unproject([0,m.getContainer().clientHeight/2]), b = m.unproject([100,m.getContainer().clientHeight/2])
        cb.current.onScale&&cb.current.onScale(haversine({lat:a.lat,lon:a.lng},{lat:b.lat,lon:b.lng})/100) }
      m.on("move", scale); m.on("load", scale)
      // pressione lunga -> posiziona punto
      let tm = null, sp = null
      const cancel = ()=>{ clearTimeout(tm); tm = null }
      m.on("touchstart", e=>{ sp = e.point; cancel(); tm = setTimeout(()=>{ cb.current.onLongPress&&cb.current.onLongPress({lat:e.lngLat.lat,lon:e.lngLat.lng}, {x:e.point.x,y:e.point.y}); tm=null }, 550) })
      m.on("touchmove", e=>{ if(sp && Math.hypot(e.point.x-sp.x,e.point.y-sp.y)>8) cancel() }); m.on("touchend", cancel); m.on("dragstart", cancel)
      m.on("contextmenu", e=>cb.current.onLongPress&&cb.current.onLongPress({lat:e.lngLat.lat,lon:e.lngLat.lng},{x:e.point.x,y:e.point.y}))
    }
    init()
    return ()=>{ dead = true; marks.current.forEach(k=>k.remove()); marks.current=[]; if(m) m.remove(); map.current=null }
  }, [mode, zone&&zone.basemap&&zone.basemap.name, zone&&zone.terrain&&zone.terrain.name, zone&&zone.tiles&&zone.tiles.when])

  // marker, tratta e adattamento vista
  function sync(){
    const m = map.current; if(!m || !m.getSource("route")) return
    marks.current.forEach(k=>k.remove()); marks.current = []
    const add = (kind,label,p,opt)=>{ if(!p) return; marks.current.push(new maplibregl.Marker({element:mk(kind,label),...opt}).setLngLat([p.lon,p.lat]).addTo(m)) }
    // percorso: YOU -> WP1..WP5 -> T1..T5 (solo i punti presenti, in ordine)
    const ORD = ["wp1","wp2","wp3","wp4","wp5","t1","t2","t3","t4","t5"]
    const chain = [pts.you, ...ORD.map(k=>pts[k])].filter(Boolean)
    m.getSource("route").setData({ type:"Feature", properties:{}, geometry:{ type:"LineString", coordinates: chain.length>1 ? chain.map(p=>[p.lon,p.lat]) : [] } })
    for(let i=1;i<chain.length;i++){ const a=chain[i-1], b=chain[i]
      add("dist", fmtDist(haversine(a,b)), { lat:(a.lat+b.lat)/2, lon:(a.lon+b.lon)/2 }, { offset:[0,-13] }) }
    for(let n=5;n>=1;n--){ add("t","T"+n,pts["t"+n]); add("wp","WP"+n,pts["wp"+n]) }
    add("you","YOU",pts.you)
    ;(mates||[]).forEach(q=>add("mate",q.name,q))
    const key = JSON.stringify([pts.you&&1,ORD.map(k=>pts[k]),land])
    if(last.current.key !== key){
      last.current.key = key
      const all = Object.values(pts).filter(Boolean)
      if(all.length){
        const b = new maplibregl.LngLatBounds(); all.forEach(p=>b.extend([p.lon,p.lat]))
        m.fitBounds(b, { padding: land?{top:46,bottom:46,left:70,right:90}:{top:70,bottom:50,left:60,right:70}, duration:0, maxZoom:16 })
      }
    }
  }
  useEffect(sync, [JSON.stringify(pts), JSON.stringify(mates||[]), land])
  useEffect(()=>{ const m = map.current; if(m) setTimeout(()=>m.resize(), 50) }, [land])

  // curve di livello dal terreno reale (debounce)
  useEffect(()=>{
    const m = map.current; if(!m || !terrain) return
    let t, busy = false
    const run = async ()=>{
      if(busy||!m.getSource("contours")) return; busy = true
      try{ const b = m.getBounds(), z = m.getZoom()
        const g = await terrain.contours({west:b.getWest(),east:b.getEast(),north:b.getNorth(),south:b.getSouth()}, z, z>=15?5:10)
        if(g) m.getSource("contours").setData(g)
      }catch(e){} busy = false }
    const sch = ()=>{ clearTimeout(t); t = setTimeout(run, 350) }
    m.on("moveend", sch); m.on("load", sch); sch()
    return ()=>{ clearTimeout(t); m.off("moveend", sch); m.off("load", sch) }
  }, [terrain, mode])

  return <div ref={box} style={{position:"absolute",inset:0,background:"#0d110c"}}/>
}
