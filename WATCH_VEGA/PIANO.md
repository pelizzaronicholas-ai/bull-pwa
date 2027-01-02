# Piano VEGA Watch (v2, 16/12/2026)
Copia integrale del piano nel Project Claude "V.E.G.A." (`claude/2026-12-16_vega-watch_piano.md`), da leggere insieme a `STATO.md`.
Riassunto: l'Apple Watch è un altro client di VEGA (stesse schermate, unità, profili, stage, timer). L'iPhone resta la sorgente di verità; il watch (SwiftUI nativo) riceve un `DisplayState` via WatchConnectivity e può inviare comandi (`timer.start|stop`, `shot.next`, `shot.mark`, `dist.step`) e dati sensori (`imu`, `shot`) nello stesso formato di Vision. Fasi: 0 fattibilità · 1 display e audio · 2 comandi · 3 rilevamento colpo · 4 modalità fucile · 5 opzionale.
Regole permanenti: modifiche reversibili, solver in sola lettura, flag spento di default, regressione a ogni consegna.
