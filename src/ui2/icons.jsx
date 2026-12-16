import React from "react"
const P = {fill:"none",stroke:"currentColor",strokeWidth:1.8,strokeLinecap:"round",strokeLinejoin:"round"}
export const IcHome=()=><svg width="24" height="24" viewBox="0 0 24 24" {...P}><path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>
export const IcReticle=()=><svg width="24" height="24" viewBox="0 0 24 24" {...P}><circle cx="12" cy="12" r="8"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></svg>
export const IcLayers=()=><svg width="24" height="24" viewBox="0 0 24 24" {...P}><path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/></svg>
export const IcSliders=()=><svg width="24" height="24" viewBox="0 0 24 24" {...P}><path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/></svg>
export const IcVideo=()=><svg width="24" height="24" viewBox="0 0 24 24" {...P}><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/></svg>
export const IcGear=()=><svg width="22" height="22" viewBox="0 0 24 24" {...P}><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>
export const IcUser=()=><svg width="22" height="22" viewBox="0 0 24 24" {...P}><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>
export const IcWind=()=><svg width="22" height="22" viewBox="0 0 24 24" {...P}><path d="M3 8h11a3 3 0 100-3M3 12h16a3 3 0 110 3M3 16h8a2.5 2.5 0 110 3"/></svg>
export const IcClock=()=><svg width="22" height="22" viewBox="0 0 24 24" {...P}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
export const IcChevR=()=><svg width="14" height="14" viewBox="0 0 24 24" {...P} strokeWidth="2.4"><path d="M9 5l7 7-7 7"/></svg>
export const IcPlay=()=><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg>
export const IcStop=()=><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>
// Marchio VEGA ridisegnato dal mockup (da approvare): V stilizzata a due tratti oro + wordmark largo
export const Logo=({h=26})=>(
  <div style={{display:"flex",alignItems:"center",gap:8}}>
    <svg height={h} viewBox="0 0 34 30" aria-hidden="true">
      <defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f1cf72"/><stop offset="1" stopColor="#b88f2a"/></linearGradient></defs>
      <path d="M1 3h9l7 15 7-15h9L17 29z" fill="url(#lg)"/><path d="M12 3h5l-2.5 5.5z" fill="#070b08" opacity=".0"/>
    </svg>
    <span style={{font:"500 21px Inter",letterSpacing:".14em",color:"#f6f4e9"}}>VEGA</span>
  </div>
)
