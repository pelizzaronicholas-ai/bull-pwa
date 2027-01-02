import React, { useRef, useState, useEffect } from "react"
import { C, FONT } from "../../tokens.js"

// Profilo altimetrico: area lime con punti sui waypoint. samples=[{d,e}], marks=[{d,label}]
export default function Profile({ samples, marks, land }){
  const ref = useRef(null), [sz, setSz] = useState({w:0,h:0})
  useEffect(()=>{
    const el = ref.current; if(!el) return
    const ro = new ResizeObserver(()=>setSz({w:el.clientWidth,h:el.clientHeight})); ro.observe(el)
    setSz({w:el.clientWidth,h:el.clientHeight}); return ()=>ro.disconnect()
  },[])
  const { w, h } = sz, padL = 6, padR = 8, padT = 8, padB = 24
  let body = null
  if(w>0 && samples && samples.length>1){
    const tot = samples[samples.length-1].d || 1
    let mn = Infinity, mx = -Infinity; samples.forEach(s=>{ mn = Math.min(mn,s.e); mx = Math.max(mx,s.e) })
    const span = Math.max(20, mx-mn), lo = mn - span*0.08, hi = mx + span*0.12
    const X = d => padL + (d/tot)*(w-padL-padR), Y = e => padT + (1-(e-lo)/(hi-lo))*(h-padT-padB)
    const line = samples.map((s,i)=>`${i?"L":"M"}${X(s.d).toFixed(1)} ${Y(s.e).toFixed(1)}`).join("")
    const area = `${line}L${X(tot).toFixed(1)} ${h-padB}L${X(0).toFixed(1)} ${h-padB}Z`
    const eAt = d => { let i = samples.findIndex(s=>s.d>=d); if(i<=0) return samples[0].e; const a = samples[i-1], b = samples[i]; return a.e+(b.e-a.e)*((d-a.d)/((b.d-a.d)||1)) }
    body = (
      <svg width={w} height={h} style={{display:"block"}} aria-hidden="true">
        <defs><linearGradient id="pfA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fa62a" stopOpacity=".75"/><stop offset="1" stopColor="#3b4a16" stopOpacity=".18"/></linearGradient></defs>
        {[0,1,2,3,4].map(i=>{ const y = padT+i*(h-padT-padB)/4; return <line key={i} x1={padL} x2={w-padR} y1={y} y2={y} stroke="#24321f" strokeDasharray="3 4" strokeWidth="1"/> })}
        {marks.map(m=><line key={m.label} x1={X(m.d)} x2={X(m.d)} y1={padT} y2={h-padB} stroke="#24321f" strokeDasharray="3 4" strokeWidth="1"/>)}
        <line x1={padL} x2={w-padR} y1={h-padB} y2={h-padB} stroke="#3a4a36" strokeWidth="1"/>
        <path d={area} fill="url(#pfA)"/>
        <path d={line} fill="none" stroke={C.gold} strokeWidth="5" strokeOpacity=".2" strokeLinejoin="round"/>
        <path d={line} fill="none" stroke="#c8e03c" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>
        {marks.map((m,i)=>(
          <g key={m.label}>
            <line x1={X(m.d)} x2={X(m.d)} y1={h-padB} y2={h-padB+4} stroke="#8fa08f"/>
            <circle cx={X(m.d)} cy={Y(eAt(m.d))} r={i===0?4.5:3.4} fill="#f3f1e2" stroke={C.gold} strokeWidth="1.4"/>
            <text x={Math.min(w-padR-8,Math.max(padL+8,X(m.d)))} y={h-6} textAnchor="middle" fill="#c9cdbb" style={{font:`600 ${land?11:11}px ${FONT}`}}>{m.label}</text>
          </g>
        ))}
      </svg>
    )
  }
  return <div ref={ref} style={{position:"absolute",inset:0}}>{body}{!body&&<div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",color:C.label,font:`500 12px ${FONT}`}}>Posiziona almeno due punti</div>}</div>
}
