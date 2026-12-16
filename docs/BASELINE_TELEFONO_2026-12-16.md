# BASELINE TELEFONO — 16/12/2026

Decisione di Nicholas (16/12/2026, 16:55): l'app sul telefono attuale è la **versione funzionante di riferimento** per gli aggiornamenti futuri. Non si toccano le versioni vecchie, non si fa push, non si usa il Developer Program a pagamento oggi.

## Natura di questa baseline (da Nicholas, 16/12/2026)
**La baseline è descritta come FUNZIONANTE, NON come replica visiva completata.** Il mockup approvato era molto bello e l'app sul telefono non lo replica fedelmente; il lavoro ha richiesto molto tempo e il Watch non funziona. Nicholas è deluso, ed è un giudizio corretto: nessun documento va letto come «grafica finita». Gli scostamenti grafici noti (sezione «Residui») sono **lavoro futuro prioritario**, da affrontare prima di nuove funzioni. Le immagini del manuale **non sono screenshot dell'iPhone** (vedi sotto).

## Identificazione
| Voce | Valore |
|---|---|
| Nome pacchetto web | vega-ballistic **3.0.0** (`package.json`) |
| iOS | `MARKETING_VERSION` **3.0**, `CURRENT_PROJECT_VERSION` **1** |
| Bundle iPhone | `com.nicholaspelizzaro.vega` (Team Personal X3QP6GNNTG, Apple ID gratuito) |
| Bundle Watch | `com.nicholaspelizzaro.vega.watchkitapp` (target presente, non installabile) |
| Commit padre | a4dc6be25ae2e3f60ff8f023bcbb5beb9d6407c7 |
| Commit baseline e tag | tag locale **vega-baseline-telefono-2026-12-16** (l'hash è quello puntato dal tag: `git rev-parse vega-baseline-telefono-2026-12-16`). Nessun push. |
| Build nativa | `VITE_FEATURE_UI2=1 VITE_FEATURE_SESSION=1 npx vite build --mode native && npx cap copy ios` |
| Mac di sviluppo | iMac late-2015, macOS Sequoia 15.7.3, Xcode 26.3 (17C529) |

Hash (primi 16 esadecimali) dei file critici, invariati: solver.js `277844ea71e2a073` · voiceParse.js `7163ba8dcd513074` · reticle.js `0a6c65af510ccd88` · stageCard.js `f96c67a5fe984030`.

## Prove eseguite (container, 16/12/2026)
- `npm test`: 47/47 superati.
- Build con flag spenti (`npx vite build`) + `ui2.py` 8/8, errori di pagina nessuno; `ui1.py` e `stg5.py` senza errori.
- Build nativa a flag accesi uguale a `ios/App/public` (esclusi cordova.js e cordova_plugins.js).
- Le sorgenti `src`, `ios/App/App`, `VegaWatch` e `xcodeproj` del container coincidono con quelle del Mac (153 file confrontati con hash); l'unica differenza, `project.pbxproj` (nel Mac c'è il target Watch), è stata riportata nel repo.

## Stato verificato davvero
- **Visto sull'iPhone reale da Nicholas (screenshot):** anello rosso sul bordo con la pillola «CANT −1,4°» in alto, senza dispositivi collegati («Adesso ci siamo», 14:33).
- **Verificato solo con test automatici in browser (non rivisto sul telefono in questa sessione):** Home, Reticolo, Profili, Setup, Stage, Timer, Sessione (Activity, cattura con camera finta, Shot list), conversioni MOA/MRAD, regressioni.
- **Non verificato:** qualsiasi cosa sul Watch; il collegamento dati iPhone↔Watch; Visore reale con la Sessione in questa build.

## Comportamenti decisi (da non cambiare senza ordine)
- Cerchio del cant: solo bordo, nessuna sfera; visibile solo senza dispositivi; il cant dei dispositivi (Watch > Visore) ha la precedenza su quello del telefono.
- Con Visore/Watch assenti i valori di cant, canna e stabilità sono «n.d.».
- Solver, voiceParse, reticle, stageCard: sola lettura.

## Residui noti (onesti) — i punti 1 e 2 sono la priorità futura
1. Pagine vecchie non ancora riallineate ai mockup: pannelli Reticolo Atmosfera e MV/Cronografo; vecchia schermata di corsa (runView) per stage avviati a voce o da gara.
2. Scostamenti grafici dal mockup approvato (elenco da completare con il confronto riga per riga su screenshot reali dell'iPhone, mai fatto sistematicamente): logo con «A» rossa; scheda Deriva (barra a tacche); dettagli della pagina Stage; Sessione in orizzontale da rifinire; UI del Watch mai vista su Watch reale.
3. Avviso Xcode «AppIcon unassigned child» sul target VegaWatch; manca `PrivacyInfo.xcprivacy` a livello app.
4. **App Watch non installabile** (watchOS 27.3 + firma gratuita): vedi `WATCH_VEGA/`.
5. Sull'iPhone c'è una seconda app VEGA (`com.nicholaspelizzaro.vega.X3QP6GNNTG`) creata da Sideloadly: **non cancellata**, serve l'ok di Nicholas.
6. Profilo di firma gratuito di 7 giorni: l'app sul telefono scade circa il 20-22/12/2026 e va reinstallata da Xcode.
7. Backup/ripristino: vedi `docs/BACKUP_2026-12-16.md` (generato con il backup).

## Come tornare a questa versione
`git checkout vega-baseline-telefono-2026-12-16` (repo locale), oppure usare l'archivio `VEGA_BACKUP_COMPLETO_2026-12-16.tgz` con il suo `MANIFEST`. Le versioni precedenti (tag `vega-bilingue-2026-12-15`, `vega-stabile-2026-12-14`, `sessione-fase0`, cartelle `BACKUP_VEGA_2026-12-15` e `VEGA_BACKUP_cfbd64f`) restano intatte.

## Sul manuale
Le schermate di `VEGA_Manuale.pdf` sono generate dalla stessa build in un browser di prova a misura iPhone (Playwright, camera finta per la Sessione): rappresentano l'interfaccia attuale, **non** sono foto dell'iPhone e **non** sono i mockup. Il confronto con i mockup di Muse non è stato fatto e non è dichiarato.

## Direzione visiva futura (annotata 16/12/2026 17:11, NESSUNA modifica UI fatta)
Per avvicinarsi al mockup approvato: elementi più **tridimensionali** (profondità, rilievi, ombre morbide), **bordi luminosi**, **sfumature verde-oro più larghe e vivide**. È una nota di lavoro futuro prioritario, da applicare solo su ordine di Nicholas e con confronto su screenshot reali dell'iPhone.
