"""Cattura le schermate dell'app (build con ui2 + Sessione) per il manuale. Uso: server su :4173 (npx vite preview), poi python3 docs/manuale_capture.py"""
from playwright.sync_api import sync_playwright
import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"manuale_img")
os.makedirs(OUT,exist_ok=True)
URL="http://127.0.0.1:4173/vega-pwa/?ui2=1&session=1"
def sh(pg,name,full=False):
    pg.wait_for_timeout(700); pg.screenshot(path=f"{OUT}/{name}.png",full_page=full); print("shot",name)
def tap(pg,txt,exact=True,nth=-1):
    l=pg.get_by_text(txt,exact=exact)
    if not l.count(): print("MANCA",txt); return False
    (l.last if nth==-1 else l.nth(nth)).click(); pg.wait_for_timeout(700); return True
def body(pg): return [x for x in pg.inner_text("body").split("\n") if x.strip()]
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"])
    ctx=b.new_context(viewport={"width":440,"height":956},device_scale_factor=2,locale="it-IT",service_workers="block",permissions=["camera","microphone"])
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(4800)
    sh(pg,"home")
    # Vento / dispositivi
    for t in ("VENTO",):
        if tap(pg,t,nth=0): sh(pg,"vento_top"); print("VENTO:",body(pg)[:45])
    pg.mouse.wheel(0,900); pg.wait_for_timeout(500); sh(pg,"vento_dispositivi")
    tap(pg,"Home"); pg.wait_for_timeout(500)
    # stage
    if tap(pg,"STAGE",nth=0): sh(pg,"stage"); print("STAGE:",body(pg)[:45])
    tap(pg,"Home"); pg.wait_for_timeout(500)
    # timer
    if tap(pg,"Timer stage",exact=False,nth=0): sh(pg,"timer"); print("TIMER:",body(pg)[:30])
    tap(pg,"Home"); pg.wait_for_timeout(500)
    # reticolo
    tap(pg,"Reticolo"); sh(pg,"reticolo_hold")
    for t,n in (("TRACCIA","reticolo_traccia"),("CARD STAGE","reticolo_card")):
        if tap(pg,t): sh(pg,n)
    # profili
    tap(pg,"Profili"); sh(pg,"profili")
    if tap(pg,"Modifica"): sh(pg,"profilo_modifica"); print("PROF:",body(pg)[:30])
    tap(pg,"Profili"); pg.wait_for_timeout(400)
    # setup
    tap(pg,"Setup"); sh(pg,"setup")
    pg.mouse.wheel(0,1200); pg.wait_for_timeout(500); sh(pg,"setup_giu")
    # sessione
    tap(pg,"Sessione"); sh(pg,"sessione_activity")
    print(errs); b.close()
