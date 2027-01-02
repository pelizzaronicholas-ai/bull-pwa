"""Cattura Sessione (cattura + shot list) per il manuale. Server su :4173."""
from playwright.sync_api import sync_playwright
import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"manuale_img")
URL="http://127.0.0.1:4173/vega-pwa/?ui2=1&session=1"
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"])
    ctx=b.new_context(viewport={"width":440,"height":956},device_scale_factor=2,locale="it-IT",service_workers="block",permissions=["camera","microphone"])
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(4800)
    pg.get_by_text("Sessione",exact=True).last.click(); pg.wait_for_timeout(800)
    pg.get_by_text("NUOVA REGISTRAZIONE",exact=False).first.click(); pg.wait_for_timeout(900)
    pg.set_viewport_size({"width":956,"height":440}); pg.wait_for_timeout(600)
    pg.screenshot(path=f"{OUT}/sessione_pre.png")
    try:
        pg.get_by_role("button",name="ATTIVA CAMERA").click(); pg.wait_for_timeout(2500)
        pg.screenshot(path=f"{OUT}/sessione_cattura.png")
        pg.get_by_role("button",name="REC",exact=True).click(); pg.wait_for_timeout(1500)
        for _ in range(3):
            pg.get_by_role("button",name="Marca colpo").click(); pg.wait_for_timeout(700)
        pg.screenshot(path=f"{OUT}/sessione_rec.png")
        pg.get_by_role("button",name="STOP",exact=True).click(); pg.wait_for_timeout(2000)
        pg.screenshot(path=f"{OUT}/sessione_shotlist.png")
    except Exception as e: print("ERR",str(e)[:300])
    print([x for x in pg.inner_text("body").split("\n") if x.strip()][:40]); print(errs); b.close()
