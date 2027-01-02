// Logica pura di SQUADRA (testata in squadMath.test.mjs): zoom radar, direzione, estrapolazione, pacchetto posizione.

// Passi di zoom del radar: k moltiplica le distanze degli anelli (1 = anelli 500 m / 1 km / 2 km, come da mockup).
export const ZOOM_STEPS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 4]   // k=0.01: anelli 5 / 10 / 20 m
export const ZOOM_DEFAULT = 6   // indice di k=1
export const clampZoom = i => Math.max(0, Math.min(ZOOM_STEPS.length-1, Math.round(i)))

// distanza (m) -> frazione del raggio del radar; con k<1 si "entra" nella mappa
export function radScale(m, k=1){
  const d = m / k
  return d<=500 ? d/500*0.33 : d<=1000 ? 0.33+(d-500)/500*0.29 : Math.min(1, 0.62+(d-1000)/1000*0.38)
}

// angolo dal nord, differenza piu' corta, media mobile (0..1)
export const angDiff = (t, p) => ((((t-p)%360)+540)%360)-180
export const lerpAngle = (p, t, a) => p==null ? t : (p + angDiff(t,p)*a + 360) % 360

// direzione da trasmettere: bussola se c'e', altrimenti rotta GPS solo se ci si muove davvero
export function pickHeading({ compass, gpsCourse, speed }){
  if(Number.isFinite(compass)) return { hdg: ((compass%360)+360)%360, src:"c" }
  if(Number.isFinite(gpsCourse) && Number.isFinite(speed) && speed>=1.2) return { hdg: ((gpsCourse%360)+360)%360, src:"g" }
  return { hdg:null, src:null }
}

// pacchetto posizione (decimali corti: meno byte, latenza minore)
export function posPacket(g, hdg, src){
  const o = { t:"pos", lat:+g.lat.toFixed(6), lon:+g.lon.toFixed(6), ts:Date.now() }
  if(Number.isFinite(g.acc)) o.acc = Math.round(g.acc)
  if(Number.isFinite(g.spd)) o.spd = +g.spd.toFixed(1)
  if(Number.isFinite(g.course)) o.crs = Math.round(g.course)
  if(Number.isFinite(g.at)) o.fa = Math.max(0, Date.now()-g.at)   // eta' del fix GPS al momento dell'invio (ms)
  if(hdg!=null){ o.hdg = Math.round(hdg); o.hs = src }
  return JSON.stringify(o)
}

// invio immediato se ci si e' mossi >= 2 m o e' girata la direzione >= 8 gradi, altrimenti a cadenza fissa
export function shouldSendNow(last, cur, now, minGap=400){
  if(!cur) return false
  if(!last) return true
  if(now-last.at < minGap) return false
  const dLat=(cur.lat-last.lat)*111320, dLon=(cur.lon-last.lon)*111320*Math.cos(cur.lat*Math.PI/180)
  if(Math.hypot(dLat,dLon) >= 2) return true
  if(cur.hdg!=null && last.hdg!=null && Math.abs(angDiff(cur.hdg,last.hdg))>=8) return true
  return false
}

// stima della posizione di un compagno dall'ultimo pacchetto (massimo 6 s, solo se si muove)
export function extrapolate(q, now){
  if(!q || !(q.spd>=1.0) || !Number.isFinite(q.crs)) return { lat:q.lat, lon:q.lon, ex:false }
  const dt = Math.min(6, Math.max(0, (now-q.rt)/1000)); if(dt<=0.2) return { lat:q.lat, lon:q.lon, ex:false }
  const dist = q.spd*dt, a = q.crs*Math.PI/180
  return { lat:q.lat + Math.cos(a)*dist/111320, lon:q.lon + Math.sin(a)*dist/(111320*Math.cos(q.lat*Math.PI/180)), ex:true }
}
