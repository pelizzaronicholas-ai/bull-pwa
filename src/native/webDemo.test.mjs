import test from "node:test"
import assert from "node:assert/strict"
import { createMemoryStorage, DEMO_DBS } from "./webDemo.js"

test("memoria: set/get/remove/clear/key/length come localStorage", () => {
  const s = createMemoryStorage()
  assert.equal(s.getItem("a"), null)
  s.setItem("a", 1); s.setItem("b", "x")
  assert.equal(s.getItem("a"), "1"); assert.equal(s.length, 2)
  assert.equal(s.key(0), "a"); assert.equal(s.key(5), null)
  s.removeItem("a"); assert.equal(s.getItem("a"), null)
  s.clear(); assert.equal(s.length, 0)
})
test("due istanze non condividono dati (riapertura = pulito)", () => {
  const a = createMemoryStorage(); a.setItem("bull_arm_on", "1")
  assert.equal(createMemoryStorage().getItem("bull_arm_on"), null)
})
test("elenco DB da azzerare include zone mappa e sessione", () => {
  assert.ok(DEMO_DBS.includes("bull-map") && DEMO_DBS.includes("vega_session_v1"))
})
