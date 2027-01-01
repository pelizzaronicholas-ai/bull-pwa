// navigator.geolocation sopra il plugin nativo (richiesta di permesso col nome dell'app)
export function createGeolocation(plugin){
  const watches = new Map()   // id numerico (API web) -> promessa con l'id del plugin
  let seq = 0
  const conv = e=>({ code: /denied|permission/i.test(e?.message||"")?1:2, message:e?.message||"" })
  return {
    getCurrentPosition(ok, fail, options={}){
      plugin.getCurrentPosition({ enableHighAccuracy:false, timeout:options.timeout??10000, maximumAge:options.maximumAge??0 })
        .then(ok, e=>fail?.(conv(e)))
    },
    // usato dalla pagina MAPPA: senza questo metodo la pagina andava in errore e l'app restava schermo nero
    watchPosition(ok, fail, options={}){
      const id = ++seq
      const p = plugin.watchPosition({ enableHighAccuracy:!!options.enableHighAccuracy, timeout:options.timeout??15000, maximumAge:options.maximumAge??0 },
        (pos, err)=>{ if(pos) ok(pos); else if(err) fail?.(conv(err)) })
      watches.set(id, p)
      Promise.resolve(p).catch(e=>fail?.(conv(e)))
      return id
    },
    clearWatch(id){
      const p = watches.get(id); watches.delete(id)
      if(p) Promise.resolve(p).then(pid=>plugin.clearWatch({ id:pid })).catch(()=>{})
    },
  }
}
