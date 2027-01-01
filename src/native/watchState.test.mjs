import test from 'node:test'
import assert from 'node:assert/strict'
import { watchExtras, bearing } from './watchState.js'

test('range card: 5 distanze con alzo/vento e distanza attuale', () => {
  const x = watchExtras({ cardDists: [50, 100, 150, 200, 350, 999], solve: d => ({ dropMoa: d / 10, windMoa: d / 100 }), k: 1, dist: 150 })
  assert.equal(x.card.length, 5); assert.equal(x.card[2].cur, true); assert.equal(x.card[1].e, 10); assert.equal(x.card[0].cur, false)
})
test('stage: finestra di 4 bersagli che contiene quello attuale', () => {
  const targets = Array.from({ length: 16 }, (_, i) => ({ id: i + 1, berLabel: 'T' + (i + 1), dist: 50 + 25 * i, shots: 2 }))
  const x = watchExtras({ cardDists: [], solve: () => null, k: 1, dist: 0, stage: { name: 'GARA', targets }, tgtIdx: 14 })
  assert.equal(x.stg.tgts.length, 4); assert.ok(x.stg.tgts.some(t => t.cur && t.id === 'T15')); assert.equal(x.stg.n, 16)
})
test('mappa: ordinati per distanza, bearing corretto (nord = 0)', () => {
  const gps = { lat: 45, lon: 12 }
  const x = watchExtras({ cardDists: [], solve: () => null, k: 1, dist: 0, gps, pts: { t1: { lat: 45.002, lon: 12 }, wp1: { lat: 45.001, lon: 12 } } })
  assert.equal(x.nav[0].l, 'WP1'); assert.ok(x.nav[0].d < x.nav[1].d); assert.equal(x.nav[0].b, 0)
  assert.equal(Math.round(bearing(gps, { lat: 45, lon: 12.001 })), 90)
})
test('squadra: membri senza posizione restano con d null', () => {
  const x = watchExtras({ cardDists: [], solve: () => null, k: 1, dist: 0, mates: [{ name: 'LEO', dist: 85.4, bearing: 3 }, { name: 'MARCO', dist: null, bearing: null }], share: true })
  assert.equal(x.sq[0].d, 85); assert.equal(x.sq[1].d, null); assert.equal(x.sh, true)
})
