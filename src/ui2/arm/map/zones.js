// Zone offline: due file PMTiles (mappa vettoriale Protomaps + terreno Mapterhorn) importati dall'utente e salvati sul telefono.
import { PMTiles, FileSource, Protocol } from "pmtiles"

const DB = "bull-map", ST = "files"
const open = () => new Promise((res, rej)=>{
  const r = indexedDB.open(DB, 1)
  r.onupgradeneeded = ()=>r.result.createObjectStore(ST)
  r.onsuccess = ()=>res(r.result); r.onerror = ()=>rej(r.error)
})
const tx = (db, mode, fn) => new Promise((res, rej)=>{
  const t = db.transaction(ST, mode), req = fn(t.objectStore(ST))
  t.oncomplete = ()=>res(req && req.result); t.onerror = ()=>rej(t.error)
})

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
    return out
  }catch(e){ return {} }
}
export async function clearZone(){
  const db = await open()
  await tx(db, "readwrite", s=>{ s.delete("basemap"); return s.delete("terrain") })
}

let protocol = null
export function getProtocol(){ return protocol || (protocol = new Protocol()) }
export function registerFile(file){
  const pm = new PMTiles(new FileSource(file))
  getProtocol().add(pm)
  return pm
}
