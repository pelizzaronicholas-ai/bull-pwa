// Dati di prova (terreno sintetico) per la pagina MAPPA quando non è installata nessuna zona offline.
// NON sono dati reali: servono solo a mostrare l'interfaccia. La zona reale si importa da file PMTiles.
import { contoursFromGrid } from "./terrain.js"
import { contours as d3contours } from "d3-contour"

export const DEMO_CENTER = { lat:45.9256, lon:11.0873 }
const M_LAT = 111320, mLon = lat => 111320*Math.cos(lat*Math.PI/180)
export const toLL = (x,y,c=DEMO_CENTER) => ({ lat:c.lat + y/M_LAT, lon:c.lon + x/mLon(c.lat) })
const toXY = (p,c=DEMO_CENTER) => ({ x:(p.lon-c.lon)*mLon(c.lat), y:(p.lat-c.lat)*M_LAT })

// punti di prova in metri dal centro (x=est, y=nord)
export const DEMO_POINTS = {
  you: toLL(-540,-290), wp1: toLL(-300,-90), wp2: toLL(60,20), t1: toLL(400,270), t2: toLL(380,-270),
}

const U = { x:0.82, y:0.57 }
export function demoElev(lon, lat){
  const {x,y} = toXY({lon,lat})
  const p0 = -540*U.x + -290*U.y
  const along = x*U.x + y*U.y - p0
  const n = Math.sin(x/95)*Math.cos(y/120)*9 + Math.sin(x/41+y/63)*4 + Math.sin(y/210+1.3)*14
  return 412 + 0.28*along + n
}

function field(fn, W, H, x0, y0, step){
  const v = new Float32Array(W*H)
  for(let j=0;j<H;j++) for(let i=0;i<W;i++){ const p = toLL(x0+i*step, y0+(H-1-j)*step); v[j*W+i] = fn(p.lon,p.lat) }
  return v
}

let cache
export function demoGeo(){
  if(cache) return cache
  const step = 22, W = 160, H = 110, x0 = -W*step/2, y0 = -H*step/2
  const v = field(demoElev, W, H, x0, y0, step)
  const ll = (gx,gy)=>toLL(x0+gx*step, y0+(H-1-gy)*step)
  const lines = contoursFromGrid(v, W, H, ll, 20)
  // boschi: zone dove un rumore supera la soglia
  const nz = field((lon,lat)=>{ const {x,y}=toXY({lon,lat}); return Math.sin(x/170+1)*Math.cos(y/140)+Math.sin((x+y)/90)*0.5 }, W, H, x0, y0, step)
  const woods = { type:"FeatureCollection", features:[] }
  for(const c of d3contours().size([W,H]).thresholds([0.55])(Array.from(nz))){
    woods.features.push({ type:"Feature", properties:{}, geometry:{ type:"MultiPolygon", coordinates:c.coordinates.map(poly=>poly.map(r=>r.map(([gx,gy])=>{ const p=ll(gx,gy); return [p.lon,p.lat] }))) } })
  }
  // torrente: curva da nord-est a sud-ovest
  const river = []
  for(let k=0;k<=40;k++){ const t=k/40, x=-900+1800*t, y=-380+Math.sin(t*5.2)*70+t*90-140*Math.sin(t*3)
    const p = toLL(x,y); river.push([p.lon,p.lat]) }
  cache = { contours:lines, woods, river:{ type:"FeatureCollection", features:[{type:"Feature",properties:{},geometry:{type:"LineString",coordinates:river.reverse()}}] } }
  return cache
}
