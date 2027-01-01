import test from "node:test"
import assert from "node:assert/strict"
import { bboxOf, tileRange, countTiles, estimateMB } from "../ui2/arm/map/download.js"

const C = { lat:45.9256, lon:11.0873 }
test("bbox: raggio in km coerente", () => {
  const b = bboxOf(C, 5)
  assert.ok(Math.abs((b.north-b.south)*111.32/2 - 5) < 0.01)
  assert.ok(b.east > C.lon && b.west < C.lon)
})
test("tileRange: z0 = un solo tile, ordine x/y valido", () => {
  const b = bboxOf(C, 5), r = tileRange(b, 0)
  assert.deepEqual(r, { x0:0, x1:0, y0:0, y1:0 })
  const r14 = tileRange(b, 14)
  assert.ok(r14.x1 >= r14.x0 && r14.y1 >= r14.y0)
})
test("stima peso cresce col raggio e resta plausibile", () => {
  const a = estimateMB(C,3), b = estimateMB(C,5), c = estimateMB(C,10)
  assert.ok(a < b && b < c)
  assert.ok(b > 5 && b < 60, "5 km ≈ decine di MB, trovato " + b)
  assert.ok(countTiles(bboxOf(C,5), 15) > countTiles(bboxOf(C,5), 12))
})
