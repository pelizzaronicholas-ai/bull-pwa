// Scarica una zona dentro l'app: legge dagli archivi PMTiles remoti (range request, senza scaricare il pianeta)
// solo i tile che servono e li salva sul telefono. Basemap = Protomaps (OpenStreetMap), terreno = Mapterhorn.
import { PMTiles, FetchSource } from "pmtiles"
import { Capacitor, CapacitorHttp } from "@capacitor/core"
import { lonLatToTile } from "./geo.js"
import { putTiles, getZones, saveZones, deleteTiles, MAX_ZONES } from "./zones.js"

// Le sorgenti si possono sostituire (prove) con globalThis.__bullMapSrc = { basemapUrls:()=>[...], terrainUrl:"..." }
const ymd = d => d.toISOString().slice(0,10).replace(/-/g,"")
export function sources(){
  const o = (typeof globalThis!=="undefined" && globalThis.__bullMapSrc) || {}
  return {
    basemapUrls: o.basemapUrls || (()=>Array.from({length:8},(_,i)=>`https://build.protomaps.com/${ymd(new Date(Date.now()-i*864e5))}.pmtiles`)),
    terrainUrl: o.terrainUrl || "https://download.mapterhorn.com/planet.pmtiles",
  }
}

// Nell'app nativa la WebView (origine capacitor://localhost) è bloccata dal CORS dei server dei tile:
// le range request passano quindi dal layer HTTP nativo di Capacitor, che non ha CORS.
const isNative = () => { try{ return Capacitor.isNativePlatform() }catch(e){ return false } }
const b64ToBuf = b => { const s = atob(b), u = new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i); return u.buffer }
class NativeSource {
  constructor(url){ this.url = url }
  getKey(){ return this.url }
  async getBytes(offset, length, signal){
    if(signal&&signal.aborted) throw new DOMException("annullato","AbortError")
    const r = await CapacitorHttp.request({ url:this.url, method:"GET", headers:{ Range:`bytes=${offset}-${offset+length-1}` }, responseType:"blob", readTimeout:60000, connectTimeout:30000 })
    if(r.status!==206 && r.status!==200) throw new Error("HTTP "+r.status)
    const buf = typeof r.data==="string" ? b64ToBuf(r.data) : r.data
    if(r.status===200 && buf.byteLength>length) return { data: buf.slice(offset, offset+length) }   // server senza range: non accade con questi host
    const h = r.headers||{}, g = k => h[k]||h[k.toLowerCase()]
    return { data: buf, etag: g("ETag"), cacheControl: g("Cache-Control"), expires: g("Expires") }
  }
}
const mkSource = url => isNative() ? new NativeSource(url) : new FetchSource(url)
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
  const errs = []
  for(const u of urls){
    try{
      if(isNative()){ await new NativeSource(u).getBytes(0,1,signal); return u }
      const r = await fetch(u, { headers:{ Range:"bytes=0-0" }, signal })
      if(r.ok || r.status===206) return u
      errs.push(u.split("/").pop()+": HTTP "+r.status)
    }catch(e){ if(signal&&signal.aborted) throw e; errs.push(u.split("/").pop()+": "+(e&&e.message||e)) }
  }
  throw new Error("Nessuna mappa Protomaps raggiungibile ("+(errs[0]||"?")+" · "+errs.length+" prove)")
}

// il tile è coperto da una delle zone date?
function covers(z, key){
  const [kind,zz,x,y] = key.split("/"), Z = +zz, X = +x, Y = +y
  const maxZ = kind==="basemap" ? z.basemapMaxZoom : (z.hasTerrain ? z.terrainMaxZoom : -1)
  if(Z > maxZ) return false
  const r = tileRange(z.bbox, Z); return X>=r.x0 && X<=r.x1 && Y>=r.y0 && Y<=r.y1
}
function keysOf(z){
  const out = []
  const plan = (kind,maxZ)=>{ for(let q=0;q<=maxZ;q++){ const r = tileRange(z.bbox,q); for(let x=r.x0;x<=r.x1;x++) for(let y=r.y0;y<=r.y1;y++) out.push(`${kind}/${q}/${x}/${y}`) } }
  plan("basemap", z.basemapMaxZoom); if(z.hasTerrain) plan("terrain", z.terrainMaxZoom)
  return out
}
// elimina una zona e solo i tile che nessun'altra zona usa
export async function removeZone(id){
  const list = await getZones(), z = list.find(q=>q.id===id); if(!z) return
  const rest = list.filter(q=>q.id!==id)
  await deleteTiles(keysOf(z).filter(k=>!rest.some(o=>covers(o,k))))
  await saveZones(rest)
}
// controllo dello spazio prima di partire (quota del WebView, non lo spazio libero dell'intero telefono)
export async function checkSpace(neededMB){
  try{
    if(navigator.storage && navigator.storage.estimate){
      const e = await navigator.storage.estimate()
      if(e.quota && e.quota - (e.usage||0) < neededMB*1.2*1048576) throw new Error(`Spazio insufficiente: servono circa ${neededMB} MB, liberi ${Math.max(0,Math.round((e.quota-(e.usage||0))/1048576))} MB`)
    }
  }catch(err){ if(/Spazio/.test(String(err.message))) throw err }
}

// onProgress({done,total,phase})
export async function downloadZone({ center, radiusKm, name, onProgress, signal }){
  const existing = await getZones()
  if(existing.length >= MAX_ZONES) throw new Error(`Hai già ${MAX_ZONES} zone: eliminane una prima`)
  await checkSpace(estimateMB(center, radiusKm))
  const src = sources(), bb = bboxOf(center, radiusKm)
  onProgress&&onProgress({done:0,total:1,phase:"Cerco la mappa più recente…"})
  const baseUrl = await pickBasemap(src.basemapUrls(), signal)
  const base = new PMTiles(mkSource(baseUrl)), bh = await base.getHeader(signal)
  let terr = null, th = null
  try{ terr = new PMTiles(mkSource(src.terrainUrl)); th = await terr.getHeader(signal) }catch(e){ if(signal&&signal.aborted) throw e; terr = null }
  const bz = Math.min(bh.maxZoom, MAX_BASE_Z), tz = th ? Math.min(th.maxZoom, MAX_TERRAIN_Z) : 0
  const jobs = []
  const plan = (kind, maxZ) => { for(let z=0; z<=maxZ; z++){ const r = tileRange(bb,z); for(let x=r.x0;x<=r.x1;x++) for(let y=r.y0;y<=r.y1;y++) jobs.push([kind,z,x,y]) } }
  plan("basemap", bz); if(terr) plan("terrain", tz)
  let done = 0, bytes = 0, i = 0, failed = 0, buf = [], written = []
  const flush = async()=>{ const b = buf; buf = []; await putTiles(b) }
  const worker = async()=>{
    while(i < jobs.length){
      if(signal&&signal.aborted) throw new DOMException("annullato","AbortError")
      const [kind,z,x,y] = jobs[i++]
      try{
        const r = await (kind==="basemap"?base:terr).getZxy(z,x,y,signal)
        if(r && r.data && r.data.byteLength){ written.push(`${kind}/${z}/${x}/${y}`); buf.push([`${kind}/${z}/${x}/${y}`, r.data]); bytes += r.data.byteLength }
      }catch(e){ if(signal&&signal.aborted) throw e; failed++ }
      done++
      if(buf.length>=40) await flush()
      onProgress&&onProgress({done,total:jobs.length,phase:"Scarico la zona…",bytes})
    }
  }
  try{ await Promise.all(Array.from({length:6},worker)); await flush() }
  catch(e){ await deleteTiles(written.filter(k=>!existing.some(o=>covers(o,k)))).catch(()=>{}); throw e }
  if(failed > jobs.length*0.2){ await deleteTiles(written.filter(k=>!existing.some(o=>covers(o,k)))); throw new Error("Troppi tile non scaricati: riprova con una connessione migliore") }
  const nm = (name||"").trim() || `${center.lat.toFixed(3)} N ${center.lon.toFixed(3)} E`
  const meta = { id:"z"+Date.now(), name:nm, center, radiusKm, bbox:bb, when:Date.now(), bytes, build:baseUrl.split("/").pop().replace(".pmtiles",""), basemapMaxZoom:bz, terrainMaxZoom:tz, hasTerrain:!!terr }
  await saveZones([...existing, meta])
  return meta
}
