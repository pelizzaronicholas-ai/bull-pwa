// Dati extra per le 7 pagine del Watch (range card, stage, vento, mappa, squadra, radar).
// Funzione pura: il Watch riceve numeri già calcolati (niente solver né GPS sul Watch, solo la bussola).
import { haversine } from "../ui2/arm/map/geo.js"

const R = Math.PI / 180
export const bearing = (a, b) => {
  const f1 = a.lat * R, f2 = b.lat * R, dl = (b.lon - a.lon) * R
  return (Math.atan2(Math.sin(dl) * Math.cos(f2), Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl)) / R + 360) % 360
}
const r1 = v => Math.round(v * 10) / 10

// p: {cardDists:[m], solve(d)->{dropMoa,windMoa}|null, k (MOA->unità), dist (m), stage:{name,targets}|null, tgtIdx,
//     wind:{spd, from}, corr (deriva), gps:{lat,lon}|null, pts:{wp1..,t1..}, mates:[{name,dist,bearing,pos}], share}
export function watchExtras(p) {
  const out = {}
  out.card = (p.cardDists || []).slice(0, 5).map(d => {
    const r = p.solve(d)
    return { d, e: r ? +(r.dropMoa * p.k).toFixed(2) : null, w: r ? +(r.windMoa * p.k).toFixed(2) : null, cur: Math.abs(d - p.dist) < 0.5 }
  })
  const st = p.stage
  if (st && st.targets && st.targets.length) {
    const n = st.targets.length, i = Math.max(0, Math.min(p.tgtIdx || 0, n - 1))
    const first = Math.max(0, Math.min(i - 1, n - 4))
    out.stg = {
      name: String(st.name || "").split("—")[0].trim().slice(0, 14), i: i + 1, n, par: st.par || null, si: p.stageIdx || null, sn: p.stageCount || null,
      tgts: st.targets.slice(first, first + 4).map((t, j) => ({ id: String(t.berLabel || t.id), d: Math.round(t.dist), s: t.shots || 1, cur: first + j === i })),
    }
  }
  out.wnd = { spd: p.wind ? r1(p.wind.spd) : null, from: p.wind ? Math.round(p.wind.from) : null, corr: p.corr ?? null }
  // mappa: punto più vicino + secondo
  if (p.gps && p.pts) {
    const list = Object.entries(p.pts).filter(([, v]) => v && isFinite(v.lat) && isFinite(v.lon))
      .map(([k, v]) => ({ l: k.toUpperCase(), d: Math.round(haversine(p.gps, v)), b: Math.round(bearing(p.gps, v)) }))
      .sort((a, b) => a.d - b.d)
    if (list.length) out.nav = list.slice(0, 2)
  }
  out.sq = (p.mates || []).slice(0, 6).map(m => ({ n: String(m.name).slice(0, 10), d: m.dist != null ? Math.round(m.dist) : null, b: m.bearing != null ? Math.round(m.bearing) : null }))
  out.sh = !!p.share
  return out
}
