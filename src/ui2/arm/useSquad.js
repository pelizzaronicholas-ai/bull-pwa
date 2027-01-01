import { useEffect, useRef, useState, useCallback } from "react"
import { plug } from "../../native/squad.js"
import { haversine } from "./map/geo.js"

// Squadra: nome scelto dall'utente, membri aggiunti a vicenda, posizione condivisa solo se attivata.
// I membri sono solo nomi: la posizione arriva dagli altri telefoni mentre sono connessi.
const ls = (k, d) => { try{ const v = localStorage.getItem(k); return v==null ? d : v }catch(e){ return d } }
const bearingTo = (a, b) => { const r = Math.PI/180, f1 = a.lat*r, f2 = b.lat*r, dl = (b.lon-a.lon)*r
  return (Math.atan2(Math.sin(dl)*Math.cos(f2), Math.cos(f1)*Math.sin(f2)-Math.sin(f1)*Math.cos(f2)*Math.cos(dl))/r+360)%360 }

export default function useSquad({ on, gps, share }){
  const [name, setNameS] = useState(()=>ls("bull_squad_name",""))
  const [code, setCodeS] = useState(()=>ls("bull_squad_code",""))
  const [members, setMembers] = useState(()=>{ try{ const a = JSON.parse(ls("bull_squad_members","[]")); return Array.isArray(a)?a.filter(m=>m&&m.name&&m.hash):[] }catch(e){ return [] } })
  const [peers, setPeers] = useState([])      // nomi trovati vicino
  const [invites, setInvites] = useState([])  // inviti in arrivo da accettare
  const [links, setLinks] = useState({})      // nome -> connected | connecting | notConnected
  const [pos, setPos] = useState({})          // nome -> {lat,lon,ts}
  const [gen, setGen] = useState(0)           // cambia per riavviare la sessione (es. dopo la rimozione di un membro)
  const p = on ? plug() : null
  const [, tick] = useState(0)
  useEffect(()=>{ const id = setInterval(()=>tick(x=>x+1), 10000); return ()=>clearInterval(id) }, [])
  const membersRef = useRef(members); membersRef.current = members
  const gpsRef = useRef(gps); gpsRef.current = gps
  useEffect(()=>{ try{ localStorage.setItem("bull_squad_members", JSON.stringify(members)) }catch(e){} }, [members])

  // nome e codice (4 cifre) insieme: il codice e' la "password" del telefono, gli altri devono conoscerlo per aggiungerti
  const setIdentity = useCallback((n, c)=>{ const v = String(n||"").trim().slice(0,24), k = String(c||"").replace(/\D/g,"").slice(0,4)
    if(!v || k.length!==4) return false
    setNameS(v); setCodeS(k); try{ localStorage.setItem("bull_squad_name", v); localStorage.setItem("bull_squad_code", k) }catch(e){}
    return true }, [])

  // sessione: parte con il nome scelto, si ferma quando la pagina/app non e' in uso
  useEffect(()=>{
    if(!p || !name || code.length!==4) return
    let dead = false; const hs = []
    const add = async (ev, fn)=>{ try{ const h = await p.addListener(ev, fn); if(dead) h.remove(); else hs.push(h) }catch(e){} }
    ;(async()=>{
      await add("peerFound", e=>setPeers(a=>a.includes(e.name)?a:[...a,e.name]))
      await add("peerLost", e=>setPeers(a=>a.filter(x=>x!==e.name)))
      await add("invite", e=>{ if(membersRef.current.some(m=>m.name===e.name&&m.hash===e.me)) p.respond({name:e.name,accept:true}).catch(()=>{}); else setInvites(a=>a.some(x=>x.name===e.name)?a:[...a,{name:e.name,me:e.me}]) })
      await add("state", e=>{ setLinks(l=>({...l,[e.name]:e.state}))
        if(e.state==="connected" && gpsRef.current && shareRef.current) p.send({json:JSON.stringify({t:"pos",lat:gpsRef.current.lat,lon:gpsRef.current.lon,ts:Date.now()})}).catch(()=>{}) })
      await add("data", e=>{ try{ const m = JSON.parse(e.json); if(m&&m.t==="pos"&&isFinite(m.lat)&&isFinite(m.lon)) setPos(o=>({...o,[e.from]:{lat:+m.lat,lon:+m.lon,ts:m.ts||Date.now()}})) }catch(err){} })
      if(dead) return
      try{ await p.start({ name, code, trusted:membersRef.current }) }catch(e){}
    })()
    return ()=>{ dead = true; hs.forEach(h=>{ try{ h.remove() }catch(e){} }); try{ p.stop() }catch(e){}; setPeers([]); setInvites([]); setLinks({}) }
  }, [p, name, code, gen])
  const shareRef = useRef(share); shareRef.current = share
  useEffect(()=>{ if(p && name) try{ p.setTrusted({trusted:members}) }catch(e){} }, [p, name, members])

  // posizione: ogni 3 s ai membri connessi, solo con l'interruttore acceso
  useEffect(()=>{
    if(!p || !name || !share) return
    const id = setInterval(()=>{ const g = gpsRef.current; if(g) p.send({json:JSON.stringify({t:"pos",lat:g.lat,lon:g.lon,ts:Date.now()})}).catch(()=>{}) }, 3000)
    return ()=>clearInterval(id)
  }, [p, name, share])

  const addMember = (n, h)=>setMembers(a=>[...a.filter(m=>m.name!==n), { name:n, hash:h }])
  // aggiunta: serve il codice dell'altro telefono; il plugin ne calcola l'hash
  const addPeer = useCallback(async (n, c)=>{ if(!p) return false
    try{ const r = await p.invite({ name:n, code:String(c||"") }); if(r&&r.hash){ addMember(n, r.hash); return true } }catch(e){}
    return false }, [p])
  const accept = useCallback(inv=>{ addMember(inv.name, inv.me); setInvites(a=>a.filter(x=>x.name!==inv.name)); p&&p.respond({name:inv.name,accept:true}).catch(()=>{}) }, [p])
  const reject = useCallback(inv=>{ setInvites(a=>a.filter(x=>x.name!==inv.name)); p&&p.respond({name:inv.name,accept:false}).catch(()=>{}) }, [p])
  const remove = useCallback(n=>{ setMembers(a=>a.filter(x=>x.name!==n)); setPos(o=>{ const c={...o}; delete c[n]; return c }); setGen(g=>g+1) }, [])

  // membri per l'interfaccia (distanza e direzione dal GPS, solo se la loro posizione e' arrivata da poco)
  const list = members.map(({name:n})=>{
    const q = pos[n], fresh = q && Date.now()-q.ts < 60000
    const d = fresh && gps ? haversine(gps, q) : null
    return { name:n, link:links[n]||"notConnected", pos:fresh?q:null, dist:d, bearing:d!=null?bearingTo(gps,q):null }
  })
  return { available:!!p, name, code, setIdentity, members:list, peers:peers.filter(n=>!members.some(m=>m.name===n)), invites, addPeer, accept, reject, remove }
}
