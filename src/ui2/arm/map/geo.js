// Utilità geografiche per la pagina MAPPA (modalità braccio)
export const R_EARTH = 6371008.8
const rad = d => d*Math.PI/180

export function haversine(a, b){
  const dLat = rad(b.lat-a.lat), dLon = rad(b.lon-a.lon)
  const s = Math.sin(dLat/2)**2 + Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2
  return 2*R_EARTH*Math.asin(Math.min(1,Math.sqrt(s)))
}

// lon/lat <-> coordinate tile frazionarie (Web Mercator)
export function lonLatToTile(lon, lat, z){
  const n = 2**z, s = Math.sin(rad(lat))
  return { x:(lon+180)/360*n, y:(0.5 - Math.log((1+s)/(1-s))/(4*Math.PI))*n }
}
export function tileToLonLat(x, y, z){
  const n = 2**z
  const lon = x/n*360-180
  const lat = Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI
  return { lon, lat }
}

// campiona la spezzata ogni ~step metri (almeno n punti): [{lat,lon,d}] con d = distanza progressiva
export function sampleRoute(pts, n = 64){
  if(pts.length < 2) return []
  const seg = []; let tot = 0
  for(let i=1;i<pts.length;i++){ const l = haversine(pts[i-1],pts[i]); seg.push(l); tot += l }
  if(tot <= 0) return []
  const out = []
  for(let k=0;k<n;k++){
    const d = tot*k/(n-1)
    let i = 0, acc = 0
    while(i < seg.length-1 && acc+seg[i] < d){ acc += seg[i]; i++ }
    const f = seg[i] > 0 ? Math.min(1,(d-acc)/seg[i]) : 0
    out.push({ lat:pts[i].lat+(pts[i+1].lat-pts[i].lat)*f, lon:pts[i].lon+(pts[i+1].lon-pts[i].lon)*f, d })
  }
  return out
}

export function fmtCoord(lat, lon){
  return `${Math.abs(lat).toFixed(4)} ${lat>=0?"N":"S"} ${Math.abs(lon).toFixed(4)} ${lon>=0?"E":"W"}`
}
