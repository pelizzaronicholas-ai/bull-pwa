import { FONT } from "./tokens.js"
// Ring sul bordo dello schermo (solo bordo, nessuna pallina). La pillola CANT e' stata tolta (decisione 2 gen 2027, in tutte le viste); il bordo colorato resta.
// Attivo SOLO con dispositivi scollegati (cant dal sensore interno del telefono); con Watch o Visore collegati e' disattivato
// (il cant arriva dai loro sensori, che prevalgono su quello del telefono).
export default function EdgeBubble({cant, active=true, top="calc(env(safe-area-inset-top,0px) + 10px)"}){
  if(!active) return null
  const has=cant!=null&&isFinite(cant)
  const txt=has?`${cant>0?"+":""}${cant.toFixed(1).replace(".",",")}°`:"n.d."
  // verde = in bolla (±0,5°), rosso = inclinato a sinistra (cant<0), blu = inclinato a destra (cant>0)
  const col=!has?"#6b756b":Math.abs(cant)<=0.5?"#9cce5c":(cant<0?"#e5443a":"#4aa8ff")
  return (
    <div aria-hidden="true" style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:40}}>
      <div style={{position:"absolute",inset:0,transition:"box-shadow .25s,border-color .25s",
        border:`4px solid ${has?col:"#8a948a"}${has?"":"aa"}`,
        boxShadow:`inset 0 0 14px ${has?col+"cc":"#8a948a66"}, inset 0 0 40px ${has?col+"55":"#8a948a22"}`}}/>
    </div>)
}
