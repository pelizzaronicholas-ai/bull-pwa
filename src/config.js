// Da compilare prima di distribuire l'app
export const DATA_URL = ""        // URL della web app Google (vedi raccolta-dati/LEGGIMI.md)
export const CONTACT_EMAIL = ""   // email per privacy e richieste di cancellazione

// Modalità Sessione (in sviluppo). Spenta di default: nessun codice della sessione viene caricato.
// Si accende solo con build dedicata (VITE_FEATURE_SESSION=1) oppure aprendo la pagina con ?session=1
const _q = typeof location!=="undefined" ? new URLSearchParams(location.search).get("session") : null
// Nuova interfaccia (mockup approvati 16/12/2026). Spenta di default: la vecchia resta quella attiva.
const _u = typeof location!=="undefined" ? new URLSearchParams(location.search).get("ui2") : null
// Modalità braccio + pagine nuove (mockup 1/1/2027). Spenta di default: si accende con VITE_FEATURE_ARM=1 oppure ?arm=1
const _a = typeof location!=="undefined" ? new URLSearchParams(location.search).get("arm") : null
export const FEATURES = {
  arm: import.meta.env.VITE_FEATURE_ARM==="1" || _a==="1",
  session: import.meta.env.VITE_FEATURE_SESSION==="1" || _q==="1",
  ui2: import.meta.env.VITE_FEATURE_UI2==="1" || _u==="1",
}
