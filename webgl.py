"""Essai WebGL réel, avec horloge manuelle et commandes navigateur."""
from pathlib import Path
import json
import os

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROME"), args=["--enable-unsafe-swiftshader"]
    )
    page = browser.new_page(viewport={"width": 920, "height": 600})
    page.set_default_timeout(30000)
    errors = []
    page.on("pageerror", lambda e: errors.append(e.stack))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script("""
        window.requestAnimationFrame = cb => window.frame = cb;
        window.tm = 100;
        window.draw = (n=1) => {while (n-- > 0) window.frame(tm += 70)};
    """)
    page.goto((root / "index.html").as_uri())
    ev = page.evaluate
    ev("draw()")
    page.click("#btn-nouvelle-partie")
    page.wait_for_function("document.pointerLockElement !== null", polling=50)
    # Le test de campagne couvre les trois réparations. Ici on prépare l'entrée.
    ev("""() => {
        const s = CD.EventManager.currentState;
        CD.Wilds.racks.forEach(o => {o.stage=4; o.cuts=3});
        s.forestCount=3;
        CD.Realm.reset(s);
        window.place = (x,z,yaw=0) => {
            CD.Player.pos.set(x,0,z);
            CD.Camera.reset(x,z,yaw,0);
            draw();
            CD.Direction.skip();
            CD.Realm.skip();
            draw();
        };
        place(-12.5,-31);
        place(166.4,-50,-Math.PI/2);
    }""")
    assert ev("CD.Realm.inside")
    page.mouse.down()
    page.mouse.up()
    assert ev("CD.Realm.combat.swinging")
    ev("draw(4)")
    assert ev("CD.EventManager.currentState.realm.cut.includes(1)")
    page.keyboard.press("g")
    ev("draw()")
    assert ev("CD.Direction.mode==='emote'")
    page.keyboard.down("z")
    ev("draw(6)")
    page.keyboard.up("z")
    assert ev("CD.Direction.mode==='FPS'")
    page.keyboard.press("r")
    ev("draw()")
    assert not ev("CD.Realm.inside")
    page.keyboard.press("p")
    ev("draw()")
    with page.expect_download() as downloaded:
        page.click("#export-save")
    save = downloaded.value.path()
    assert json.loads(save.read_text(encoding="utf-8"))["format"] == "CD8"
    page.reload()
    ev("localStorage.clear()")
    page.reload()
    assert page.is_hidden("#resume")
    page.set_input_files("#import-save", save)
    page.click("#modal-confirmation-confirmer")
    page.click("#resume")
    ev("draw()")
    assert ev("CD.EventManager.currentState.realm.cut.includes(1)")
    assert not errors, errors
    print("OK · WebGL, capture souris, impact, emote, retour FPS, export et import en session vierge")
    browser.close()
