# Stato VEGA Watch — 16/12/2026

**Il Watch oggi non funziona.** **In sospeso: l'app Watch non è installabile oggi.** Il target Watch resta nel progetto Xcode (non rimosso) e la baseline del telefono non dipende da esso.

## Cosa esiste (codice)
- Target `VegaWatch` (SwiftUI, watchOS 10.0) in `ios/App/App.xcodeproj`, embedded nell'app iPhone; bundle `com.nicholaspelizzaro.vega.watchkitapp`, `WKCompanionAppBundleIdentifier` = `com.nicholaspelizzaro.vega`.
- Sorgenti: `ios/App/VegaWatch/` (copiati in `WATCH_VEGA/codice/VegaWatch/`): `VegaWatchApp.swift`, `Theme.swift`, `WatchModel.swift`, `RootView.swift`, `Assets.xcassets`.
- Lato iPhone: plugin `VegaWatchPlugin` in `ios/App/App/SceneDelegate.swift` (WCSession, IMU del telefono `startPhoneMotion`) — estratto in `codice/VegaWatchPlugin_estratto_da_SceneDelegate.swift.txt`; adattatore JS `src/native/watch.js` (copia in `codice/watch.js.copia`).
- `patch_watch.py`: script che aggiunge/ripara il target Watch nel progetto Xcode (sul Mac in `~/Progetti/VEGA_app-ios/ios/App/`; copia in `codice/` se presente).
- Mockup: `mockup/MOCKUP_vento_dispositivi.png` (+ pacchetto Muse nel backup).

## Cosa è verificato
- L'app Watch compila ed è incorporata nell'app iPhone (IPA di prova `~/Progetti/VEGA_con_Watch.ipa`, build Debug).
- Sull'iPhone l'app si installa e gira (installazione da Xcode, Apple ID gratuito).
## Cosa NON funziona
- L'Apple Watch Ultra 2 (49 mm, watchOS 27.3 build 24S310) rifiuta l'installazione: «Installazione di VEGA non riuscita … non è stato possibile verificarne l'integrità». Nel Watch non c'è l'opzione Modalità sviluppatore.
- La UI del Watch non è stata mai vista su dispositivo reale: nessuna conformità 1:1 ai mockup dichiarabile.
- Collegamento dati iPhone↔Watch (WCSession): codice presente, mai provato con un Watch reale.
## Residui
- Avviso Xcode «AppIcon unassigned child» sul target VegaWatch.
- Manca `PrivacyInfo.xcprivacy` a livello app.
- Seconda app VEGA sull'iPhone (`com.nicholaspelizzaro.vega.X3QP6GNNTG`) creata da Sideloadly: NON cancellata, serve l'ok separato di Nicholas.
