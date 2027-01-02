// Quote del terreno: da un file PMTiles Terrarium (Mapterhorn) oppure, solo per le prove, da una funzione analitica.
import { contours as d3contours } from "d3-contour"
import { lonLatToTile, tileToLonLat } from "./geo.js"

// elevazioni Terrarium -> Float32Array
async function decodeTerrarium(buf){
  const bmp = await createImageBitmap(new Blob([buf]))
  const c = document.createElement("canvas"); c.width = bmp.width; c.height = bmp.height
  const ctx = c.getContext("2d", {willReadFrequently:true}); ctx.drawImage(bmp, 0, 0)
  const d = ctx.getImageData(0, 0, bmp.width, bmp.height).data
  const el = new Float32Array(bmp.width*bmp.height)
  for(let i=0;i<el.length;i++) el[i] = d[4*i]*256 + d[4*i+1] + d[4*i+2]/256 - 32768
  return { size:bmp.width, el }
}

// curve di livello da una griglia di quote. lonlat(gx,gy) converte da indici griglia a coordinate.
export function contoursFromGrid(values, w, h, lonlat, interval){
  const empty = { type:"FeatureCollection", features:[] }
  let mn = Infinity, mx = -Infinity
  for(let i=0;i<values.length;i++){ const v = values[i]; if(v<mn) mn=v; if(v>mx) mx=v }
  if(!isFinite(mn) || mx-mn < 1) return empty
  const ts = []
  for(let t = Math.ceil(mn/interval)*interval; t <= mx; t += interval) ts.push(t)
  const feats = []
  const gen = d3contours().size([w,h]).thresholds(ts)
  for(const c of gen(Array.from(values))){
    const idx = Math.round(c.value/interval) % 5 === 0
    const lines = []
    for(const poly of c.coordinates) for(const ring of poly){
      // scarta i segmenti che corrono sul bordo della griglia (artefatti del taglio)
      let cur = []
      for(const [x,y] of ring){
        const edge = x<=0.01 || y<=0.01 || x>=w-0.01 || y>=h-0.01
        if(edge){ if(cur.length>1) lines.push(cur); cur = []; continue }
        const p = lonlat(x,y); cur.push([p.lon,p.lat])
      }
      if(cur.length>1) lines.push(cur)
    }
    if(lines.length) feats.push({ type:"Feature", properties:{ ele:c.value, idx }, geometry:{ type:"MultiLineString", coordinates:lines } })
  }
  return { type:"FeatureCollection", features:feats }
}

export class PmTerrain {
  constructor(pm, header){ this.pm = pm; this.h = header; this.cache = new Map(); this.kind = "pmtiles" }
  async tile(z, x, y){
    const key = `${z}/${x}/${y}`
    if(this.cache.has(key)) return this.cache.get(key)
    const p = (async()=>{
      const r = await this.pm.getZxy(z, x, y)
      return r ? decodeTerrarium(r.data) : null
    })()
    this.cache.set(key, p)
    if(this.cache.size > 48) this.cache.delete(this.cache.keys().next().value)
    return p
  }
  zFor(z){ return Math.max(this.h.minZoom, Math.min(this.h.maxZoom, z)) }
  async elevAt(lon, lat){
    const z = this.zFor(12), t = lonLatToTile(lon, lat, z)
    const tx = Math.floor(t.x), ty = Math.floor(t.y)
    const tile = await this.tile(z, tx, ty)
    if(!tile) return null
    const fx = (t.x-tx)*(tile.size-1), fy = (t.y-ty)*(tile.size-1)
    const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(tile.size-1,x0+1), y1 = Math.min(tile.size-1,y0+1)
    const a = fx-x0, b = fy-y0, g = (x,y)=>tile.el[y*tile.size+x]
    return g(x0,y0)*(1-a)*(1-b) + g(x1,y0)*a*(1-b) + g(x0,y1)*(1-a)*b + g(x1,y1)*a*b
  }
  // curve di livello per l'area visibile
  async contours(bounds, mapZoom, interval){
    const z = this.zFor(Math.floor(mapZoom)+1)
    const a = lonLatToTile(bounds.west, bounds.north, z), b = lonLatToTile(bounds.east, bounds.south, z)
    let x0 = Math.floor(a.x), x1 = Math.floor(b.x), y0 = Math.floor(a.y), y1 = Math.floor(b.y)
    if(x1-x0 > 3){ const m=(x0+x1)>>1; x0=m-1; x1=m+2 }
    if(y1-y0 > 3){ const m=(y0+y1)>>1; y0=m-1; y1=m+2 }
    const tiles = []
    for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) tiles.push([x,y])
    const dec = await Promise.all(tiles.map(([x,y])=>this.tile(z,x,y)))
    const size = dec.find(Boolean)?.size
    if(!size) return null
    const nx = x1-x0+1, ny = y1-y0+1, step = Math.max(1, Math.round(size*Math.max(nx,ny)/480))
    const w = Math.floor(nx*size/step), h = Math.floor(ny*size/step)
    const vals = new Float32Array(w*h)
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){
      const px = i*step, py = j*step, tx = Math.floor(px/size), ty = Math.floor(py/size)
      const t = dec[ty*nx+tx]
      vals[j*w+i] = t ? t.el[(py%size)*size+(px%size)] : 0
    }
    return contoursFromGrid(vals, w, h, (gx,gy)=>tileToLonLat(x0+gx*step/size, y0+gy*step/size, z), interval)
  }
}
