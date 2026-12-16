# VEGA per iOS (v3.0.0)

Stessa app della PWA, con Bluetooth, voce e posizione nativi. Ramo git: `ios-app`.

## Sul Mac
1. Installa Xcode 26 (serve macOS Sequoia 15.6+) e Node 22+.
2. Nel Terminale: `cd` in questa cartella, poi `bash prepara.command`.
3. In Xcode: target **App** → Signing & Capabilities → scegli il tuo Team.
4. Collega l'iPhone, selezionalo in alto e premi ▶. Sul telefono attiva la Modalità sviluppatore.

Il progetto è compilato e installato sull'iPhone di Nicholas (baseline 16/12/2026, iOS 3.0 build 1, Xcode 26.3, Apple ID gratuito: profilo di 7 giorni, reinstallare da Xcode alla scadenza). Build nativa con interfaccia nuova e Sessione: `VITE_FEATURE_UI2=1 VITE_FEATURE_SESSION=1 npx vite build --mode native && npx cap copy ios`. Il progetto contiene anche il target Watch `VegaWatch`, che oggi non si installa sul Watch con watchOS 27.3 (vedi `WATCH_VEGA/`). Dettagli: `docs/BASELINE_TELEFONO_2026-12-16.md`.

## Comandi vocali
`timer 90` imposta · `via` avvia · `vai` colpo successivo · `alzo` legge alzo e deriva · `150` imposta la distanza · `stop`.
Elenco completo in `VEGA_Manuale.pdf`.

## Differenze rispetto alla PWA
- Import stage da foto/PDF non disponibile (scaricava codice da internet, Apple non lo ammette).
- Nuova sezione "Migliora VEGA" nel Setup e informativa privacy.

## Prima di dare l'app ad altri
Compila `src/config.js`, l'email in `public/privacy.html` e segui `raccolta-dati/LEGGIMI.md`.
