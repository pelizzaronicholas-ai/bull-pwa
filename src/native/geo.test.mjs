import test from "node:test"
import assert from "node:assert/strict"
import { createGeolocation } from "./geo.js"

test("watchPosition/clearWatch passano dal plugin nativo", async ()=>{
  let cb, cleared=null
  const plugin = {
    getCurrentPosition: async()=>({coords:{latitude:1,longitude:2}}),
    watchPosition: async (_o, c)=>{ cb=c; return "w7" },
    clearWatch: async ({id})=>{ cleared=id },
  }
  const g = createGeolocation(plugin)
  assert.equal(typeof g.watchPosition, "function")
  const got=[]
  const id = g.watchPosition(p=>got.push(p), ()=>{}, {})
  await new Promise(r=>setTimeout(r,0))
  cb({coords:{latitude:45,longitude:11}})
  assert.equal(got.length,1)
  g.clearWatch(id)
  await new Promise(r=>setTimeout(r,0))
  assert.equal(cleared,"w7")
})

test("errore permesso -> codice 1", async ()=>{
  const plugin = { watchPosition: async (_o,c)=>{ c(null,{message:"Location permission denied"}); return "x" } }
  const g = createGeolocation(plugin); let code=null
  g.watchPosition(()=>{}, e=>{ code=e.code }, {})
  await new Promise(r=>setTimeout(r,0))
  assert.equal(code,1)
})
