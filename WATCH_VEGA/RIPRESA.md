# Come riprendere il Watch quando Nicholas decide per il Developer Program

Non fare nessun passo che richieda pagamento, password o codici senza Nicholas: li digita lui.

1. Nicholas si iscrive all'Apple Developer Program (Apple Developer, pagamento e verifica identità a suo carico).
2. Xcode → Settings → Accounts: accedere con lo stesso Apple ID, verificare il nuovo Team (non più Personal).
3. Progetto `ios/App/App.xcodeproj`: per i target App e VegaWatch impostare il nuovo Team in Signing & Capabilities; confermare che i bundle restano `com.nicholaspelizzaro.vega` e `com.nicholaspelizzaro.vega.watchkitapp` (aggiornare `DEVELOPMENT_TEAM` se cambia).
4. Aggiungere `PrivacyInfo.xcprivacy` all'app (tracking assente, API usate dichiarate) e sistemare l'avviso AppIcon del target VegaWatch.
5. App Store Connect: creare il record app con bundle `com.nicholaspelizzaro.vega` (nome «VEGA» da verificare, riserva «VEGA PRS»).
6. Ricostruire il web con `VITE_FEATURE_UI2=1 VITE_FEATURE_SESSION=1 npx vite build --mode native && npx cap copy ios`, poi in Xcode: destinazione «Any iOS Device», Product → Archive (Release).
7. Organizer → Distribute App → App Store Connect → Upload; aspettare l'elaborazione.
8. TestFlight: aggiungere Nicholas come tester interno, installare da TestFlight su iPhone e da lì il Watch (l'app Watch viene installata con quella iPhone).
9. Provare sul Watch reale: prima il collegamento WCSession, poi la UI contro i mockup, poi il Piano (Fase 0 → 1).
10. Solo dopo l'ok di Nicholas: rimuovere la seconda app VEGA creata da Sideloadly (`com.nicholaspelizzaro.vega.X3QP6GNNTG`).
Se TestFlight non installa il Watch: aprire la diagnosi e valutare l'alternativa (Xcode 27 su Mac supportato, a decisione di Nicholas).
