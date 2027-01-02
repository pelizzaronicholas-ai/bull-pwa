import React from "react"

// Isola le pagine STAGE/VENTO/MAPPA/SQUADRA: se una va in errore l'app resta viva e mostra il motivo (da mandare a Claude)
export default class ArmBoundary extends React.Component {
  constructor(p){ super(p); this.state = { err:null } }
  static getDerivedStateFromError(err){ return { err } }
  componentDidCatch(err){ console.error("Pagina braccio: errore isolato", err) }
  render(){
    if(!this.state.err) return this.props.children
    const b = { minHeight:52, padding:"0 18px", fontSize:16, borderRadius:10, border:"1px solid #8f9328", background:"#12150d", color:"#cfd13a", marginRight:10 }
    return (
      <div style={{position:"fixed",inset:0,zIndex:60,padding:"56px 20px 20px",background:"#0a0f0a",color:"#e9e7d8",font:"500 15px Inter,Arial,sans-serif",overflow:"auto"}}>
        <div style={{fontWeight:800,fontSize:18,color:"#ef6a52",marginBottom:10}}>Errore nella pagina {this.props.name||""}</div>
        <div style={{marginBottom:14,wordBreak:"break-word"}}>{String(this.state.err?.message||this.state.err)}</div>
        <div style={{color:"#9aa08a",marginBottom:18,fontSize:13}}>Il calcolatore balistico non è coinvolto. Manda una foto di questa schermata.</div>
        <button style={b} onClick={()=>this.setState({err:null})}>RIPROVA</button>
        {this.props.onHome&&<button style={b} onClick={()=>{ this.setState({err:null}); this.props.onHome() }}>TORNA ALLA HOME</button>}
      </div>
    )
  }
}
