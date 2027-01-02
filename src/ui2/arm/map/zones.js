// Zone offline: due file PMTiles (mappa vettoriale Protomaps + terreno Mapterhorn) importati dall'utente e salvati sul telefono.
import { PMTiles, FileSource, Protocol } from "pmtiles"

const DB = "bull-map", ST = "files", TL = "tiles", MT = "meta"
let dbp = null
const open = () => dbp || (dbp = new Promise((res, rej)=>{
  const r = indexedDB.open(DB, 2)
  r.onupgradeneeded = ()=>{ const d = r.result; for(const n of [ST,TL,MT]) if(!d.objectStoreNames.contains(n)) d.createObjectStore(n) }
  r.onsuccess = ()=>res(r.result); r.onerror = ()=>{ dbp = null; rej(r.error) }
}))
const tx = (db, mode, fn, store=ST) => new Promise((res, rej)=>{
  const t = db.transaction(store, mode), req = fn(t.objectStore(store))
  t.oncomplete = ()=>res(req && req.result); t.onerror = ()=>rej(t.error); t.onabort = ()=>rej(t.error)
})

// ---- zona scaricata dentro l'app: tile singoli in IndexedDB (chiave "kind/z/x/y"), più un record con i dati della zona ----
export async function putTiles(entries){ // entries: [[key, ArrayBuffer]]
  if(!entries.length) return
  const db = await open()
  await new Promise((res, rej)=>{ const t = db.transaction(TL,"readwrite"), s = t.objectStore(TL); entries.forEach(([k,v])=>s.put(v,k)); t.oncomplete=res; t.onerror=()=>rej(t.error); t.onabort=()=>rej(t.error) })
}
export async function getTile(kind, z, x, y){ const db = await open(); return tx(db,"readonly",s=>s.get(`${kind}/${z}/${x}/${y}`),TL) }
// elenco zone (max 5): [{id,name,center,radiusKm,bbox,when,bytes,build,basemapMaxZoom,terrainMaxZoom,hasTerrain}]
export const MAX_ZONES = 5
export async function getZones(){
  const db = await open()
  const z = await tx(db,"readonly",s=>s.get("zones"),MT)
  if(z) return z
  const old = await tx(db,"readonly",s=>s.get("zone"),MT)   // migrazione dal formato a zona singola
  return old ? [{ id:"z"+(old.when||0), name:`${old.center.lat.toFixed(3)} N ${old.center.lon.toFixed(3)} E`, ...old }] : []
}
export async function saveZones(list){ const db = await open(); await tx(db,"readwrite",s=>{ s.delete("zone"); return s.put(list,"zones") },MT) }
export async function deleteTiles(keys){
  if(!keys.length) return
  const db = await open()
  await new Promise((res, rej)=>{ const t = db.transaction(TL,"readwrite"), s = t.objectStore(TL); keys.forEach(k=>s.delete(k)); t.oncomplete=res; t.onerror=()=>rej(t.error); t.onabort=()=>rej(t.error) })
}
export async function clearTiles(){ const db = await open(); await tx(db,"readwrite",s=>s.clear(),TL); await tx(db,"readwrite",s=>{ s.delete("zone"); return s.delete("zones") },MT) }

// adattatore con la stessa interfaccia di PMTiles (getZxy) per il terreno scaricato
export const tileStoreSource = kind => ({ getZxy: async (z,x,y)=>{ const d = await getTile(kind,z,x,y); return d ? { data:d } : undefined } })

let tileProtoDone = false
export function registerTileProtocol(maplibregl){
  if(tileProtoDone) return; tileProtoDone = true
  maplibregl.addProtocol("btile", async (params)=>{
    const m = /btile:\/\/(\w+)\/(\d+)\/(\d+)\/(\d+)/.exec(params.url)
    const d = m && await getTile(m[1], +m[2], +m[3], +m[4])
    if(!d){ const e = new Error("tile assente"); e.status = 404; throw e }
    return { data:d }
  })
}

// tileType PMTiles: 1 = vettoriale (mvt), 2..5 = raster (png/jpeg/webp/avif)
export async function classify(file){
  const h = await new PMTiles(new FileSource(file)).getHeader()
  return { kind: h.tileType===1 ? "basemap" : "terrain", header:h }
}

export async function saveZoneFile(file){
  const { kind, header } = await classify(file)
  const db = await open()
  await tx(db, "readwrite", s=>s.put({ blob:file, name:file.name, size:file.size, when:Date.now(),
    bounds:[header.minLon,header.minLat,header.maxLon,header.maxLat] }, kind))
  return kind
}
export async function loadZone(){
  try{
    const db = await open()
    const out = {}
    for(const k of ["basemap","terrain"]){
      const r = await tx(db, "readonly", s=>s.get(k))
      if(r) out[k] = { file:new File([r.blob], k+".pmtiles"), name:r.name, size:r.size, bounds:r.bounds }
    }
    const db2 = await open()
    const zs = await getZones()
    if(zs.length){
      const last = zs.reduce((a,b)=>(b.when>a.when?b:a))
      out.tiles = { zones:zs, center:last.center, when:Math.max(...zs.map(z=>z.when)), bytes:zs.reduce((a,z)=>a+z.bytes,0),
        basemapMaxZoom:Math.max(...zs.map(z=>z.basemapMaxZoom)), terrainMaxZoom:Math.max(...zs.map(z=>z.terrainMaxZoom||0)), hasTerrain:zs.some(z=>z.hasTerrain) }
    }
    return out
  }catch(e){ return {} }
}
export async function clearZone(){
  const db = await open()
  await tx(db, "readwrite", s=>{ s.delete("basemap"); return s.delete("terrain") })
  await clearTiles()
}

let protocol = null
export function getProtocol(){ return protocol || (protocol = new Protocol()) }
export function registerFile(file){
  const pm = new PMTiles(new FileSource(file))
  getProtocol().add(pm)
  return pm
}
