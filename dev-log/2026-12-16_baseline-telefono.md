# 2026-12-16 — Baseline telefono
- Anello bordo (EdgeBubble): solo bordo 4 px, pillola CANT ±x,x° in alto, IMU del telefono nativa (`startPhoneMotion`, CoreMotion) solo senza dispositivi; Watch > Visore > telefono.
- Link Watch (WCSession) nel plugin `VegaWatchPlugin`; adattatore `src/native/watch.js`.
- Watch: installazione fallita su watchOS 27.3 (Xcode 26.3, Apple ID gratuito); Sideloadly provato, ha creato una seconda app VEGA e non ha installato il Watch. Dettagli in `WATCH_VEGA/DIAGNOSI_INSTALLAZIONE.md`.
- `project.pbxproj` del Mac (con target Watch) riportato nel repo; `Package.resolved` aggiunto.
- Manuale rigenerato con schermate reali (`docs/manuale_capture*.py`, `docs/manuale_img/`).
- Baseline: `docs/BASELINE_TELEFONO_2026-12-16.md`, tag locale `vega-baseline-telefono-2026-12-16`.
