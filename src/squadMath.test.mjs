import test from "node:test"
import assert from "node:assert/strict"
import { radScale, clampZoom, ZOOM_STEPS, ZOOM_DEFAULT, pickHeading, posPacket, shouldSendNow, extrapolate, lerpAngle } from "./ui2/arm/squadMath.js"

test("radScale a k=1 coincide con gli anelli del mockup", () => {
  assert.ok(Math.abs(radScale(500)-0.33)<1e-9); assert.ok(Math.abs(radScale(1000)-0.62)<1e-9); assert.equal(radScale(2000),1); assert.equal(radScale(9000),1)
})
test("zoom in: a k=0.1 l'anello a 50 m sta dove prima stavano 500 m", () => {
  assert.ok(Math.abs(radScale(50,0.1)-0.33)<1e-9)
})
test("zoom passi e clamp", () => {
  assert.equal(ZOOM_STEPS[ZOOM_DEFAULT],1); assert.equal(clampZoom(-3),0); assert.equal(clampZoom(99),ZOOM_STEPS.length-1)
})
test("pickHeading: bussola da fermo, rotta GPS solo in movimento", () => {
  assert.deepEqual(pickHeading({compass:370,gpsCourse:10,speed:0}), {hdg:10,src:"c"})
  assert.deepEqual(pickHeading({compass:null,gpsCourse:90,speed:0.3}), {hdg:null,src:null})
  assert.deepEqual(pickHeading({compass:null,gpsCourse:90,speed:2}), {hdg:90,src:"g"})
})
test("posPacket include acc/hdg e arrotonda", () => {
  const o = JSON.parse(posPacket({lat:45.123456789,lon:12.5,acc:4.6,spd:1.234,course:91.2}, 200.4, "c"))
  assert.equal(o.t,"pos"); assert.equal(o.lat,45.123457); assert.equal(o.acc,5); assert.equal(o.hdg,200); assert.equal(o.hs,"c"); assert.equal(o.spd,1.2)
})
test("shouldSendNow: movimento o rotazione, con intervallo minimo", () => {
  const last = {lat:45,lon:12,hdg:10,at:1000}
  assert.equal(shouldSendNow(null,{lat:45,lon:12},5000),true)
  assert.equal(shouldSendNow(last,{lat:45.00005,lon:12,hdg:10},1200),false)
  assert.equal(shouldSendNow(last,{lat:45.00005,lon:12,hdg:10},2000),true)
  assert.equal(shouldSendNow(last,{lat:45,lon:12,hdg:30},2000),true)
  assert.equal(shouldSendNow(last,{lat:45,lon:12,hdg:12},2000),false)
})
test("extrapolate: avanza lungo la rotta, fermo resta fermo", () => {
  const q = {lat:45,lon:12,spd:2,crs:0,rt:0}
  const e = extrapolate(q, 3000); assert.ok(e.ex); assert.ok(Math.abs((e.lat-45)*111320-6)<0.01); assert.ok(Math.abs(e.lon-12)<1e-9)
  assert.equal(extrapolate({...q,spd:0.2},3000).ex,false)
  assert.ok(Math.abs((extrapolate(q,60000).lat-45)*111320-12)<0.01)
})
test("lerpAngle per il percorso piu' corto", () => {
  const v = lerpAngle(350,10,0.5); assert.ok(Math.abs(v)<1e-9 || Math.abs(v-360)<1e-9)
  assert.equal(lerpAngle(null,40,0.3),40)
})

test("scala minima 5 m: il primo anello al passo piu' stretto e' a 5 m", () => {
  assert.equal(ZOOM_STEPS[0], 0.01); assert.ok(Math.abs(radScale(5, ZOOM_STEPS[0])-0.33)<1e-9)
  assert.equal(ZOOM_STEPS[ZOOM_DEFAULT], 1)
})
test("posPacket: eta' del fix", () => {
  const o = JSON.parse(posPacket({lat:45,lon:12,at:Date.now()-800}, null, null)); assert.ok(o.fa>=800 && o.fa<1500)
})
