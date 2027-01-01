// Scarica una zona dentro l'app: legge dagli archivi PMTiles remoti (range request, senza scaricare il pianeta)
// solo i tile che servono e li salva sul telefono. Basemap = Protomaps (OpenStreetMap), terreno = Mapterhorn.
import { PMTiles, FetchSource } from "pmtiles"
import { lonLatToTile } from "./geo.js"
import { putTiles, saveTilesMeta, clearTiles } from "./zones.js"

// Le sorgenti si possono sostituire (prove) con globalThis.__bullMapSrc = { basemapUrls:()=>[...], terrainUrl:"..." }
const ymd = d => d.toISOString().slice(0,10).replace(/-/g,"")
export function sources(){
  const o = (typeof globalThis!=="undefined" && globalThis.__bullMapSrc) || {}
  return {
    basemapUrls: o.basemapUrls || (()=>Array.from({length:8},(_,i)=>`https://build.protomaps.com/${ymd(new Date(Date.now()-i*864e5))}.pmtiles`)),
    terrainUrl: o.terrainUrl || "https://download.mapterhorn.com/planet.pmtiles",
  }
}
export const MAX_BASE_Z = 15, MAX_TERRAIN_Z = 14

export function bboxOf(c, radiusKm){
  const dLat = radiusKm/111.32, dLon = radiusKm/(111.32*Math.cos(c.lat*Math.PI/180))
  return { west:c.lon-dLon, east:c.lon+dLon, south:c.lat-dLat, north:c.lat+dLat }
}
export function tileRange(b, z){
  const n = 2**z, a = lonLatToTile(b.west,b.north,z), d = lonLatToTile(b.east,b.south,z)
  const cl = v => Math.max(0, Math.min(n-1, v))
  return { x0:cl(Math.floor(a.x)), x1:cl(Math.floor(d.x)), y0:cl(Math.floor(a.y)), y1:cl(Math.floor(d.y)) }
}
export function countTiles(b, maxZ){
  let c = 0; for(let z=0; z<=maxZ; z++){ const r = tileRange(b,z); c += (r.x1-r.x0+1)*(r.y1-r.y0+1) } return c
}
// stima indicativa del peso (MB): ~45 kB a tile per la mappa, ~140 kB a tile per il terreno
export function estimateMB(c, radiusKm){
  const b = bboxOf(c, radiusKm)
  return Math.round((countTiles(b,MAX_BASE_Z)*45 + countTiles(b,MAX_TERRAIN_Z)*140)/1024)
}

async function pickBasemap(urls, signal){
  for(const u of urls){
    try{ const r = await fetch(u, { headers:{ Range:"bytes=0-0" }, signal }); if(r.ok || r.status===206) return u }catch(e){ if(signal&&signal.aborted) throw e }
  }
  throw new Error("Nessuna mappa Protomaps raggiungibile: controlla la connessione")
}

// onProgress({done,total,phase})
export async function downloadZone({ center, radiusKm, onProgress, signal }){
  const src = sources(), bb = bboxOf(center, radiusKm)
  onProgress&&onProgress({done:0,total:1,phase:"Cerco la mappa più recente…"})
  const baseUrl = await pickBasemap(src.basemapUrls(), signal)
  const base = new PMTiles(new FetchSource(baseUrl)), bh = await base.getHeader(signal)
  let terr = null, th = null
  try{ terr = new PMTiles(new FetchSource(src.terrainUrl)); th = await terr.getHeader(signal) }catch(e){ if(signal&&signal.aborted) throw e; terr = null }
  const bz = Math.min(bh.maxZoom, MAX_BASE_Z), tz = th ? Math.min(th.maxZoom, MAX_TERRAIN_Z) : 0
  const jobs = []
  const plan = (kind, maxZ) => { for(let z=0; z<=maxZ; z++){ const r = tileRange(bb,z); for(let x=r.x0;x<=r.x1;x++) for(let y=r.y0;y<=r.y1;y++) jobs.push([kind,z,x,y]) } }
  plan("basemap", bz); if(terr) plan("terrain", tz)
  await clearTiles()   // la nuova zona sostituisce la precedente
  let done = 0, bytes = 0, i = 0, failed = 0, buf = []
  const flush = async()=>{ const b = buf; buf = []; await putTiles(b) }
  const worker = async()=>{
    while(i < jobs.length){
      if(signal&&signal.aborted) throw new DOMException("annullato","AbortError")
      const [kind,z,x,y] = jobs[i++]
      try{
        const r = await (kind==="basemap"?base:terr).getZxy(z,x,y,signal)
        if(r && r.data && r.data.byteLength){ buf.push([`${kind}/${z}/${x}/${y}`, r.data]); bytes += r.data.byteLength }
      }catch(e){ if(signal&&signal.aborted) throw e; failed++ }
      done++
      if(buf.length>=40) await flush()
      onProgress&&onProgress({done,total:jobs.length,phase:"Scarico la zona…",bytes})
    }
  }
  try{ await Promise.all(Array.from({length:6},worker)); await flush() }
  catch(e){ await clearTiles().catch(()=>{}); throw e }
  if(failed > jobs.length*0.2){ await clearTiles(); throw new Error("Troppi tile non scaricati: riprova con una connessione migliore") }
  const meta = { center, radiusKm, bbox:bb, when:Date.now(), bytes, build:baseUrl.split("/").pop().replace(".pmtiles",""), basemapMaxZoom:bz, terrainMaxZoom:tz, hasTerrain:!!terr }
  await saveTilesMeta(meta)
  return meta
}
