import { useState, useRef, useEffect, useCallback } from "react"
import { putClip, pickMime, spaceInfo } from "./store.js"
import { makeFeed, onImu, isLive, traceOf, feedNote } from "./visorFeed.js"
import Overlay, { SAFE } from "./Overlay.jsx"
import { GRN, RED, BLUE, YEL, AMB, CYN, f, sg, elev, wind, clock, secs, loadUi, saveUi, useFit, stageStyle, TS, LB, NUM, BT, Trio, OpSlider, Slider, ang, ulab } from "./ui.jsx"

const W=844, H=390

// info = valori VEGA in sola lettura: {profile, dist, unit, dropMoa, windMoa, wind, timerSecs, timerRunning}
export default function Capture({info,onClose}){
  const [phase,setPhase]=useState("idle")   // idle | ready | rec | saving
  const [msg,setMsg]=useState(null)
  const [ui,setUi]=useState(loadUi)
  const [auto,setAuto]=useState(true)
  const [flash,setFlash]=useState(false)
  const [level,setLevel]=useState(0)
  const [space,setSpace]=useState(null)
  const [,setTick]=useState(0)
  const box=useRef(null), vid=useRef(null), stream=useRef(null), rec=useRef(null), chunks=useRef([])
  const infoRef=useRef(info); infoRef.current=info
  const sens=useRef(makeFeed())   // dati del Visore (cant, canna, stabilità): mai dai sensori del telefono
  const au=useRef(null), tick=useRef(0), recSent=useRef(false)
  const R=useRef({t0:0,samples:[],shots:[],last:-1e9,thumb:null})
  const tm0=useRef(null), tmPrev=useRef(false)
  const uiRef=useRef(ui); uiRef.current=ui
  const autoRef=useRef(auto); autoRef.current=auto
  const phaseRef=useRef(phase); phaseRef.current=phase
  const fit=useFit(box,W,H)

  const cleanup=useCallback(()=>{
    clearInterval(tick.current)
    if(au.current){cancelAnimationFrame(au.current.raf);try{au.current.ctx.close()}catch(e){}; au.current=null}
    stream.current?.getTracks().forEach(t=>t.stop()); stream.current=null
  },[])
  useEffect(()=>{spaceInfo().then(setSpace);return cleanup},[cleanup])
  // il Visore manda i messaggi imu: li riceviamo da App tramite info.imuHook (non consuma i messaggi, la traccia volata continua a funzionare)
  useEffect(()=>{
    const h=infoRef.current.imuHook; if(!h)return
    h.current=(m)=>{ const shot=onImu(sens,m); if(shot&&phaseRef.current==="rec"){const n=performance.now(); if(n-R.current.last>500){R.current.last=n;addShot("visor")}} }
    return()=>{h.current=null; if(recSent.current){infoRef.current.visorSend?.({t:"rec",on:0});recSent.current=false}}
  },[])
  const visorOn=!!info.visorOn
  useEffect(()=>{ if(phase!=="idle"&&visorOn){infoRef.current.visorSend?.({t:"rec",on:1});recSent.current=true} },[phase==="idle",visorOn])
  const setUiS=(p)=>{const n={...uiRef.current,...p};setUi(n);saveUi(n)}

  const cantNow=()=>{ const w=infoRef.current.watchCant; if(w!=null&&isFinite(w))return +(+w).toFixed(2); return isLive(sens.current)?+sens.current.c.toFixed(2):null }
  const pitchNow=()=>isLive(sens.current)?+sens.current.p.toFixed(2):null
  const tmNow=()=>tm0.current!=null?Math.round(performance.now()-tm0.current):null
  const snap=()=>{
    const i=infoRef.current
    return {d:i.dist,e:i.dropMoa,w:i.windMoa,ws:i.wind,c:cantNow(),p:pitchNow(),
      s:isLive(sens.current)&&sens.current.stab!=null?+sens.current.stab.toFixed(2):null,tm:tmNow()}
  }
  const addShot=(src)=>{
    const t=Math.round(performance.now()-R.current.t0)
    R.current.shots.push({t,src,...snap()})
    setFlash(true); setTimeout(()=>setFlash(false),400)
  }

  const startCamera=async()=>{
    setMsg(null)
    try{
      const s=await navigator.mediaDevices.getUserMedia({
        video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}},
        audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},
      })
      stream.current=s
      vid.current.srcObject=s; vid.current.muted=true; await vid.current.play().catch(()=>{})
      const AC=window.AudioContext||window.webkitAudioContext
      const ctx=new AC(); await ctx.resume().catch(()=>{})
      const an=ctx.createAnalyser(); an.fftSize=1024
      ctx.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(an)
      const buf=new Float32Array(an.fftSize)
      au.current={ctx,raf:0}
      const loop=()=>{
        an.getFloatTimeDomainData(buf); let p=0
        for(let i=0;i<buf.length;i++){const x=Math.abs(buf[i]);if(x>p)p=x}
        setLevel(p)
        const now=performance.now()
        if(phaseRef.current==="rec"&&autoRef.current&&p>uiRef.current.thr&&now-R.current.last>300){R.current.last=now;addShot("auto")}
        if(au.current)au.current.raf=requestAnimationFrame(loop)
      }
      loop()
      // ogni 100 ms: timer VEGA, campione dei dati, ridisegno
      tick.current=setInterval(()=>{
        const run=!!infoRef.current.timerRunning
        if(run&&!tmPrev.current)tm0.current=performance.now()
        if(!run&&tmPrev.current)tm0.current=null
        tmPrev.current=run
        if(phaseRef.current==="rec"){
          const t=Math.round(performance.now()-R.current.t0)
          const sn=snap(); const tr=traceOf(sens.current.buf||[]), last=tr[tr.length-1]
          R.current.samples.push({t,...sn,ax:last?+last[0].toFixed(2):null,ay:last?+last[1].toFixed(2):null})
        }
        setTick(x=>x+1)
      },100)
      setPhase("ready")
    }catch(e){
      cleanup()
      const n=e&&e.name
      setMsg(n==="NotAllowedError"?"Permesso negato. Su iPhone: Impostazioni > B.U.L.L. > attiva Fotocamera, Microfono e Movimento, poi riprova."
        :n==="NotFoundError"?"Fotocamera o microfono non trovati.":`Errore camera/microfono: ${e&&e.message||e}`)
    }
  }

  const grabThumb=()=>{
    try{
      const v=vid.current, c=document.createElement("canvas"); c.width=192; c.height=108
      c.getContext("2d").drawImage(v,0,0,192,108); R.current.thumb=c.toDataURL("image/jpeg",.6)
    }catch(e){}
  }

  const start=()=>{
    if(space&&space.freeMB<300)setMsg(`Spazio libero basso (${space.freeMB} MB): la registrazione potrebbe fallire.`)
    try{navigator.storage?.persist?.()}catch(e){}
    chunks.current=[]; R.current={t0:0,samples:[],shots:[],last:-1e9,thumb:null}
    const mime=pickMime()
    let r
    try{ r=new MediaRecorder(stream.current,mime?{mimeType:mime}:undefined) }
    catch(e){ setMsg("Registrazione non supportata su questo dispositivo: "+(e&&e.message||e)); return }
    rec.current=r
    r.ondataavailable=e=>{if(e.data&&e.data.size)chunks.current.push(e.data)}
    const asked=performance.now()
    r.onstart=()=>{const T=performance.now();R.current.t0=T;R.current.delayMs=Math.round(T-asked);setTimeout(grabThumb,1200)}
    r.onerror=e=>setMsg("Errore di registrazione: "+(e.error&&e.error.message||""))
    r.start(1000); setPhase("rec")
  }

  const stop=async()=>{
    const r=rec.current; if(!r||r.state==="inactive")return
    setPhase("saving")
    const durationMs=Math.round(performance.now()-R.current.t0)
    await new Promise(res=>{r.onstop=res;r.stop()})
    const blob=new Blob(chunks.current,{type:r.mimeType||pickMime()||"video/mp4"})
    const i=infoRef.current
    const meta={id:"c"+Date.now(),created:Date.now(),profile:i.profile,unit:i.unit,mime:blob.type,bytes:blob.size,
      durationMs,startDelayMs:R.current.delayMs,mount:"treppiede",src:"visor",visor:R.current.samples.some(x=>x.c!=null),timerSet:i.timerSecs,
      thumb:R.current.thumb,samples:R.current.samples,shots:R.current.shots}
    try{ await putClip(meta,blob); cleanup(); onClose(meta.id) }
    catch(e){
      setMsg("Salvataggio fallito ("+(e&&e.name||"errore")+"): spazio insufficiente? Libera spazio e riprova, la clip non è stata salvata.")
      setPhase("ready")
    }
  }

  const exit=()=>{ if(phase==="rec"||phase==="saving")return; cleanup(); onClose(null) }

  // valori correnti
  const now=performance.now()
  const elapsed=phase==="rec"?now-R.current.t0:0
  const tmShown=tm0.current!=null?now-tm0.current:elapsed
  const shots=R.current.shots
  const base=i=>i.tm!=null?i.tm:i.t
  const first=shots.length?base(shots[0]):null
  let best=null; for(let k=1;k<shots.length;k++){const d=base(shots[k])-base(shots[k-1]);if(d>0&&(best==null||d<best))best=d}
  const c=cantNow(), p=pitchNow(), st=isLive(sens.current)?sens.current.stab:null, note=feedNote(sens.current,visorOn)
  const tr=note?[]:traceOf(sens.current.buf||[])
  const pts=tr.map(([x,y])=>`${(100+Math.max(-90,Math.min(90,x*40))).toFixed(1)},${(90+Math.max(-80,Math.min(80,y*40))).toFixed(1)}`)
  const portrait=fit.w<fit.h
  const I=infoRef.current

  let portraitUi=null
  if(phase!=="idle"&&portrait){
        const GL={background:"linear-gradient(160deg,rgba(24,36,26,.62),rgba(8,14,10,.62))",backdropFilter:"blur(10px)",WebkitBackdropFilter:"blur(10px)",border:"1px solid rgba(156,206,92,.28)",borderRadius:14,boxShadow:"0 6px 18px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.12)"}
        const LBP={font:"600 12px Inter,sans-serif",letterSpacing:".08em",color:"#d9e3d0",textTransform:"uppercase"}
        const BIG=(sz,col)=>({font:`800 ${sz}px Inter,sans-serif`,color:col||"#9cce5c",lineHeight:1})
        const last=shots.length?shots[shots.length-1]:null
        const stab=st==null?null:Math.round(Math.max(0,Math.min(1,1-st))*100)
        const R0=30, CIR=2*Math.PI*R0
        const total=I.stageShots||null
        const glassBtn=(col)=>({width:56,height:56,borderRadius:28,border:`1px solid ${col}`,background:"linear-gradient(160deg,rgba(255,255,255,.16),rgba(255,255,255,.03))",backdropFilter:"blur(8px)",WebkitBackdropFilter:"blur(8px)",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",boxShadow:"inset 0 1px 0 rgba(255,255,255,.3),0 4px 12px rgba(0,0,0,.5)",padding:0})
    portraitUi=(
        <div style={{position:"absolute",inset:0,fontFamily:"Inter,sans-serif",...TS}}>
          <div style={{position:"absolute",left:14,top:10,display:"flex",alignItems:"center",gap:8}}>
            <i style={{width:9,height:9,borderRadius:5,background:phase==="rec"?"#e5443a":"#8fa08f",display:"block"}}/><span style={{font:"700 14px Inter,sans-serif",color:phase==="rec"?"#e5443a":"#d9e3d0"}}>{phase==="rec"?"REC":"PRONTO"}</span>
          </div>
          <div style={{position:"absolute",left:14,top:30,font:"500 17px 'Share Tech Mono',monospace"}}>{clock(elapsed)}</div>
          <div style={{position:"absolute",right:14,top:10,...GL,padding:"3px 10px",font:"600 12px Inter,sans-serif"}}>{(I.profile||"B.U.L.L.").slice(0,16)} · {I.dist} m</div>
          <svg style={{position:"absolute",left:"50%",top:54,marginLeft:-45}} width="90" height="90" viewBox="0 0 90 90" fill="none" aria-hidden="true">
            <circle cx="45" cy="45" r="30" stroke="#9cce5c" strokeWidth="1.5" opacity=".9"/><line x1="45" y1="6" x2="45" y2="84" stroke="#9cce5c" strokeWidth="1.5"/><line x1="6" y1="45" x2="84" y2="45" stroke="#9cce5c" strokeWidth="1.5"/>
          </svg>
          <div style={{position:"absolute",left:12,top:"34%",width:128,display:"flex",flexDirection:"column",gap:10}}>
            <div style={{...GL,padding:"10px 12px",opacity:ui.op}}><div style={LBP}>CANT</div><div style={{...BIG(30),marginTop:4}}>{c==null?"n.d.":f(c)+"°"}</div>
              <div style={{position:"relative",height:12,marginTop:6}}><div style={{position:"absolute",left:0,right:0,top:5,height:2,background:"rgba(255,255,255,.35)"}}/><div style={{position:"absolute",left:"50%",top:1,width:10,height:10,borderRadius:5,background:"#9cce5c",marginLeft:Math.max(-56,Math.min(56,(c||0)*8))-5,boxShadow:"0 0 8px #9cce5c"}}/></div></div>
            <div style={{...GL,padding:"10px 12px",opacity:ui.op}}><div style={LBP}>Barrel</div><div style={{...BIG(24),marginTop:4}}>{p==null?"n.d.":f(p)+"°"}</div></div>
            <div style={{...GL,padding:"10px 12px",opacity:ui.op,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <div style={LBP}>Stabilità</div>
              <svg width="68" height="68" viewBox="0 0 68 68"><circle cx="34" cy="34" r={R0} fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="6"/><circle cx="34" cy="34" r={R0} fill="none" stroke="#9cce5c" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${CIR*(stab||0)/100} ${CIR}`} transform="rotate(-90 34 34)"/><text x="34" y="39" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="800" fontFamily="Inter,sans-serif">{stab==null?"n.d.":stab+"%"}</text></svg>
            </div>
          </div>
          <div style={{position:"absolute",right:12,top:"34%",width:150,display:"flex",flexDirection:"column",gap:10}}>
            <div style={{...GL,padding:"10px 12px",opacity:ui.op}}><div style={LBP}>Colpi</div>
              <div style={{...BIG(32,"#fff"),marginTop:4}}>{shots.length}{total?<span style={{font:"500 20px Inter,sans-serif",color:"#b9c2b4"}}> / {total}</span>:null}</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:5,marginTop:8}}>{Array.from({length:Math.min(20,total||Math.max(shots.length,5))},(_,i)=><i key={i} style={{width:9,height:9,borderRadius:5,display:"block",background:i<shots.length?"#9cce5c":"rgba(255,255,255,.18)"}}/>)}</div></div>
            <div style={{...GL,padding:"10px 12px",opacity:ui.op}}><div style={LBP}>Ultimo colpo</div>
              <div style={{font:"700 15px Inter,sans-serif",marginTop:5}}>{last?`${secs(base(last))} s`:"—"}</div>
              <div style={{font:"500 12px Inter,sans-serif",color:"#b9c2b4",marginTop:2}}>Best Δ {best==null?"—":secs(best)}</div></div>
            <div style={{...GL,padding:"8px 12px",opacity:ui.op}}><div style={LBP}>Alzo / Deriva</div><div style={{font:"700 14px Inter,sans-serif",marginTop:4,color:"#e9bf56"}}>{elev(I.dropMoa,I.unit)} <span style={{color:"#fff"}}>{wind(I.windMoa,I.unit)}</span></div></div>
          </div>
          {note&&<div style={{position:"absolute",left:12,right:12,top:150,textAlign:"center",color:AMB,font:"700 13px Inter,sans-serif"}}>{note}</div>}
          {msg&&<div style={{position:"absolute",left:12,right:12,top:170,textAlign:"center",color:AMB,font:"500 13px Inter,sans-serif"}}>{msg}</div>}
          {phase==="saving"&&<div style={{position:"absolute",left:0,right:0,top:"45%",textAlign:"center",...BIG(22)}}>Salvataggio clip…</div>}
          {(phase==="ready"||phase==="rec")&&(
            <div style={{position:"absolute",left:0,right:0,bottom:14,display:"flex",alignItems:"center",justifyContent:"center",gap:22}}>
              {phase==="ready"?<button aria-label="Indietro" style={glassBtn("rgba(255,255,255,.4)")} onClick={exit}><span style={{fontSize:26}}>‹</span></button>
                :<button aria-label="Annulla ultimo colpo" disabled={!shots.length} style={{...glassBtn("rgba(255,255,255,.4)"),opacity:shots.length?1:.4}} onClick={()=>{R.current.shots.pop();setTick(x=>x+1)}}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/></svg></button>}
              <button aria-label={phase==="rec"?"Stop":"Rec"} onClick={phase==="rec"?stop:start} style={{width:76,height:76,borderRadius:38,border:"2px solid rgba(229,68,58,.9)",background:"radial-gradient(circle at 35% 25%,rgba(255,255,255,.25),rgba(229,68,58,.25) 55%,rgba(60,10,8,.5))",backdropFilter:"blur(8px)",WebkitBackdropFilter:"blur(8px)",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",boxShadow:"0 0 18px rgba(229,68,58,.45), inset 0 1px 0 rgba(255,255,255,.35)",padding:0}}>
                {phase==="rec"?<i style={{width:26,height:26,borderRadius:5,background:"#e5443a",display:"block"}}/>:<i style={{width:34,height:34,borderRadius:17,background:"#e5443a",display:"block"}}/>}</button>
              <button aria-label="Marca colpo" disabled={phase!=="rec"} style={{...glassBtn("#9cce5c"),opacity:phase==="rec"?1:.4}} onClick={()=>addShot("man")}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#9cce5c" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/></svg></button>
            </div>)}
        </div>
    )
  }
  return (
    <Overlay><div style={{position:"absolute",inset:0,fontFamily:"'Share Tech Mono',monospace",color:"#fff"}}>
      <video ref={vid} playsInline muted autoPlay style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover",background:"#000"}}/>
      {flash&&<div style={{position:"absolute",inset:0,border:`6px solid ${AMB}`,pointerEvents:"none"}}/>}
      <div ref={box} style={SAFE}>

      {phase==="idle"&&(
        <div style={{position:"absolute",inset:0,background:"rgba(10,12,8,.92)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:12,padding:16,textAlign:"center"}}>
          <div style={{font:"400 24px 'Saira Stencil One',sans-serif",color:GRN}}>SESSIONE</div>
          <div style={{color:"#d9dfb8",fontSize:13,maxWidth:420}}>Telefono in orizzontale su treppiede, oppure in verticale (ripresa dal petto, anche con pistola). Il cant arriva dal Watch se collegato, altrimenti dal Visore; mai dai sensori del telefono.</div>
          <div style={{color:visorOn?GRN:AMB,fontSize:13}}>{visorOn?"◉ Visore collegato":"○ Visore non collegato: le inclinazioni risulteranno n.d."}</div>
          {!visorOn&&info.visorConnect&&<button style={{...BT,width:260,height:56,fontSize:15,borderColor:AMB,color:AMB}} onClick={()=>info.visorConnect()}>COLLEGA VISORE</button>}
          <button style={{...BT,width:260,height:64,fontSize:20}} onClick={startCamera}>ATTIVA CAMERA</button>
          <button style={{...BT,width:260,height:56,fontSize:15,borderColor:"#38412a",color:"#9aa07a"}} onClick={exit}>‹ INDIETRO</button>
          {space&&<div style={{color:"#9aa07a",fontSize:12}}>Spazio libero: {space.freeMB} MB</div>}
          {msg&&<div style={{color:AMB,fontSize:13,maxWidth:420}}>{msg}</div>}
        </div>
      )}

      {portraitUi}

      {phase!=="idle"&&!portrait&&(
        <div style={stageStyle(fit,W,H)}>
          <div style={{opacity:ui.op,...TS}}>
            {/* Horiz. level */}
            <div style={{position:"absolute",right:20,top:12,width:200,textAlign:"right"}}><div style={LB}>Horiz. level</div><div style={NUM(38)}>{c==null?"n.d.":f(c)+"°"}</div>
              <div style={{position:"relative",height:30,marginTop:6}}><div style={{position:"absolute",right:0,top:14,width:180,height:4,background:BLUE,transform:`rotate(${c||0}deg)`,boxShadow:"0 0 6px rgba(0,0,0,.7)"}}/><div style={{position:"absolute",right:0,top:15,width:40,height:2,background:"rgba(255,255,255,.8)"}}/></div></div>
            {/* Barrel */}
            <div style={{position:"absolute",left:372,top:12,width:100,textAlign:"center"}}><div style={LB}>Barrel</div><div style={NUM(38)}>{p==null?"n.d.":f(p)+"°"}</div></div>
            {/* mirino + traccia + MOA */}
            <svg style={{position:"absolute",left:630,top:93}} width="200" height="180" viewBox="0 0 200 180" fill="none" aria-hidden="true">
              <line x1="100" y1="6" x2="100" y2="174" stroke="#fff" strokeWidth="2" strokeDasharray="7 6"/><line x1="6" y1="90" x2="194" y2="90" stroke="#fff" strokeWidth="2" strokeDasharray="7 6"/>
              <circle cx="100" cy="90" r="34" stroke="#fff" strokeWidth="1.5" strokeDasharray="4 5" opacity=".7"/>
              {pts.length>1&&<polyline points={pts.join(" ")} stroke={YEL} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round"/>}
            </svg>
            <div style={{position:"absolute",left:640,top:226,...NUM(34,YEL)}}>{ang(st,I.unit)}</div>
            {/* tempo */}
            <div style={{position:"absolute",left:22,top:12}}><div style={NUM(54)}>{secs(tmShown)}<span style={{fontSize:22}}> sec</span></div>
              <div style={{display:"flex",gap:22,marginTop:6}}><div><div style={LB}>SET</div><div style={NUM(22)}>{f(I.timerSecs,2)}</div></div><div><div style={LB}>Best Delta</div><div style={NUM(22)}>{best==null?"—":secs(best)}</div></div></div></div>
            <div style={{position:"absolute",left:22,top:118}}><Trio c={c==null?"n.d.":f(c)+"°"} s={ang(st,I.unit)} b={p==null?"n.d.":f(p)+"°"}/></div>
            {/* Shots */}
            <div style={{position:"absolute",left:322,top:303,width:200,textAlign:"center"}}><div style={NUM(26)}>Shots: {shots.length}</div>
              <div style={{display:"flex",justifyContent:"center",gap:16,marginTop:4}}><div><div style={LB}>Best Delta</div><div style={NUM(17)}>{best==null?"—":secs(best)}</div></div><div><div style={LB}>First shot</div><div style={NUM(17)}>{first==null?"—":secs(first)}</div></div></div></div>
            {/* VEGA */}
            <div style={{position:"absolute",left:16,top:254,width:250}}>
              <div style={{font:"700 15px 'Barlow Condensed',sans-serif",letterSpacing:".12em",color:GRN}}>{(I.profile||"—").toUpperCase()} · {I.dist} m</div>
              <div style={{display:"flex",gap:16,marginTop:4}}>
                <div><div style={{...LB,color:GRN}}>ALZO {I.unit}</div><div style={NUM(24,GRN)}>{elev(I.dropMoa,I.unit)}</div></div>
                <div><div style={{...LB,color:CYN}}>DERIVA</div><div style={NUM(24,CYN)}>{wind(I.windMoa,I.unit)}</div></div>
                <div><div style={{...LB,color:CYN}}>VENTO</div><div style={NUM(24,CYN)}>{f(I.wind)} m/s</div></div></div></div>
          </div>
          {note&&<div style={{position:"absolute",left:222,top:76,width:400,textAlign:"center",color:AMB,font:"700 15px 'Barlow Condensed',sans-serif",letterSpacing:".1em",...TS}}>{note}</div>}
          {!visorOn&&info.visorConnect&&phase==="ready"&&<button style={{...BT,position:"absolute",left:16,top:196,width:130,height:56,fontSize:13,borderColor:AMB,color:AMB}} onClick={()=>info.visorConnect()}>COLLEGA VISORE</button>}
          {/* comandi: sempre pieni */}
          {phase==="rec"&&<>
            <div style={{position:"absolute",left:16,top:196,display:"flex",gap:6}}>
              <button style={{...BT,width:64,height:56,fontSize:12,borderColor:auto?GRN:"#38412a",color:auto?GRN:"#7a7f66"}} onClick={()=>setAuto(a=>!a)}>AUDIO {auto?"ON":"OFF"}</button>
              <button style={{...BT,width:64,height:56,fontSize:12,color:"#9aa07a",borderColor:"#38412a"}} disabled={!shots.length} onClick={()=>{R.current.shots.pop();setTick(x=>x+1)}}>ANNULLA</button>
            </div>
            <button style={{...BT,position:"absolute",right:9,top:270,width:210,height:56,borderColor:AMB,color:AMB,fontSize:20}} onClick={()=>addShot("man")}>MARCA COLPO</button>
          </>}
          {(phase==="ready"||phase==="rec")&&<>
            <div style={{position:"absolute",left:16,bottom:0,display:"flex",gap:14,alignItems:"flex-end"}}>
              <OpSlider value={ui.op} onChange={v=>setUiS({op:v})}/>
              <div style={{width:130,...TS}}><span style={{...LB,fontSize:11}}>Soglia colpo {f(ui.thr,2)}</span>
                <div style={{height:6,background:"rgba(255,255,255,.2)",position:"relative",margin:"3px 0"}}><div style={{height:6,width:`${Math.min(100,level*100)}%`,background:level>ui.thr?AMB:GRN}}/><div style={{position:"absolute",left:`${ui.thr*100}%`,top:-3,width:2,height:12,background:RED}}/></div>
                <Slider value={ui.thr} min={0.1} max={0.95} step={0.05} onChange={v=>setUiS({thr:v})}/></div>
            </div>
            <div style={{position:"absolute",right:210,top:338,...NUM(22),...TS}}>{clock(elapsed)}</div>
            <button aria-label={phase==="rec"?"Stop":"Rec"} onClick={phase==="rec"?stop:start} style={{position:"absolute",right:140,top:326,width:52,height:52,borderRadius:"50%",background:RED,border:"3px solid #fff",boxSizing:"border-box",padding:0,cursor:"pointer",opacity:phase==="rec"?1:.85}}/>
            <button style={{...BT,position:"absolute",right:20,top:328,width:104,height:56,background:RED,borderColor:RED,color:"#fff",fontSize:20}} onClick={phase==="rec"?stop:start}>{phase==="rec"?"STOP":"REC"}</button>
            {phase==="ready"&&<button style={{...BT,position:"absolute",left:272,top:14,width:56,height:48,fontSize:22}} onClick={exit}>‹</button>}
          </>}
          {phase==="saving"&&<div style={{position:"absolute",left:0,right:0,top:170,textAlign:"center",...NUM(24,GRN)}}>Salvataggio clip…</div>}
          {msg&&phase!=="idle"&&<div style={{position:"absolute",left:16,right:16,top:150,color:AMB,fontSize:13,...TS}}>{msg}</div>}
        </div>
      )}
      </div>
    </div></Overlay>
  )
}
