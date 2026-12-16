# Diagnosi installazione Watch (16/12/2026)

## Fatti verificati
1. Watch: Ultra 2 49 mm, **watchOS 27.3 (24S310)**. Errore sul Watch: «Installazione di VEGA non riuscita… non è stato possibile verificarne l'integrità». Nessuna voce Modalità sviluppatore sul Watch.
2. Mac: iMac late-2015 Intel, **macOS Sequoia 15.7.3**, **Xcode 26.3 (17C529)**. Xcode 26.3 supporta SDK watchOS 26.2 e non riesce a «preparare» il Watch con watchOS 27.3. Xcode 27 richiede macOS Tahoe, non supportato su questo iMac. Vincolo di Nicholas: niente PC Windows, niente Mac nuovo/prestito, niente OpenCore o modifiche rischiose.
3. Installazione da Xcode: l'app iPhone si installa, quella Watch resta su «Installa» senza completare.
4. Sideloadly 0.80 (installato in /Applications dopo «Apri comunque»): ha creato una **seconda** app `com.nicholaspelizzaro.vega.X3QP6GNNTG` sull'iPhone (verificato in Xcode → Devices → Installed Apps) e **nessuna** app Watch. Sideloadly può rimuovere le app Watch embedded e aggiunge un suffisso al bundle ID anche con «bundle ID automatico» disattivato. Nessun effetto sul Watch.
5. Con Apple ID gratuito: profili di 7 giorni, 10 App ID, 3 app per dispositivo.

## Ricerca App Store / TestFlight (verificata su pagine Apple)
- Dal 28/04/2026 le build devono usare SDK iOS/watchOS 26 o successivi; SDK 27 obbligatorio da aprile 2027 → Xcode 26.3 è accettabile oggi.
- TestFlight: tester interni fino a 100, build valide 90 giorni; i tester esterni richiedono la revisione della prima build. Serve l'Apple Developer Program a pagamento (prezzo da confermare sulla pagina Apple al momento dell'iscrizione).
- Target del progetto: iOS 15.0, watchOS 10.0 (ok). Icone 1024×1024 senza alpha (ok). Info.plist con descrizioni d'uso e `ITSAppUsesNonExemptEncryption=false` (ok). Nessuna entitlement.

## Rischi residui onesti (non verificabili senza iscrizione)
- Firma di distribuzione/TestFlight per app Watch: da verificare dopo l'iscrizione.
- Compilare con SDK watchOS 26.2 e installare su un Watch con watchOS 27.3: non verificato.
- Manca il privacy manifest `PrivacyInfo.xcprivacy` a livello app: da aggiungere prima di caricare.
- Il Team ID (oggi X3QP6GNNTG, Personal) cambia dopo l'iscrizione: aggiornare firma e bundle.
- Tempi/verifica identità per l'iscrizione e costo annuo.
- Product → Archive (Release) mai eseguito: richiede Nicholas in Xcode.
