from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack))
    page.add_init_script('''window.requestAnimationFrame = cb => {window.frame=cb};
      document.addEventListener("DOMContentLoaded",()=>{
        THREE.WebGLRenderer=class {
          constructor(){this.shadowMap={}}
          setSize(){} setPixelRatio(){} render(){}
        };
      });''')
    page.goto((root/'index.html').as_uri())
    page.evaluate("document.querySelectorAll('#skins button')[2].click()")
    page.select_option("#gesture",label="Radio")
    page.select_option("#gear",label="Visière")
    page.reload()
    assert page.evaluate("document.getElementById('gesture').selectedIndex===3 && document.getElementById('gear').selectedIndex===2")
    assert page.evaluate("document.querySelector('#skins [aria-pressed=true]').textContent")=='Nova'
    print(page.evaluate((root/'tests/regression.js').read_text(encoding="utf-8")))
    page.evaluate("localStorage.clear()")
    page.reload()
    print(page.evaluate((root/"tests/routes.js").read_text(encoding="utf-8")))
    page.evaluate("localStorage.clear()")
    page.reload()
    print(page.evaluate((root/"tests/nights.js").read_text(encoding="utf-8")))
    page.evaluate("localStorage.clear()")
    campaign = (root/'tests/campaign.js').read_text(encoding="utf-8")
    for action in ("prepare","completeForest","finalRooms","rest","next","verifyAttack","verifyPC","backup"):
        page.reload()
        page.evaluate(campaign)
        if action == "prepare":
            data = page.evaluate("test.prepare()")
        elif action == "completeForest":
            page.evaluate("args=>test.completeForest(args)",data)
        else:
            result = page.evaluate("test."+action+"()")
            if result: print(result)
    page.evaluate("localStorage.clear()")
    page.reload()
    print(page.evaluate((root/"tests/branches.js").read_text(encoding="utf-8")))
    page.reload()
    page.evaluate("document.getElementById('resume').click()")
    assert page.evaluate("CD.EventManager.currentState.realm.vaults.length===9 && CD.EventManager.currentState.realm.loot.length===18")
    page.evaluate("localStorage.clear()")
    page.reload()
    print(page.evaluate((root/"tests/wardens.js").read_text(encoding="utf-8")))
    page.evaluate("localStorage.clear()")
    page.reload()
    print(page.evaluate((root/"tests/galleries.js").read_text(encoding="utf-8")))
    page.reload()
    page.evaluate('''() => {
        CD.Camera.lock=()=>{};
        document.querySelector('#bookmarks button').click();
        document.querySelector('#modal-confirmation-confirmer').click();window.frame(100);
    }''')
    assert page.evaluate('''() => {
      const s=CD.EventManager.currentState;
      return s.realm.cleared===8 && s.expedition.links.length===3 &&
        s.expedition.care===4 && CD.Wardrobe.owns(13) && s.expedition.logs.length===3;
    }''')
    page.reload()
    page.evaluate("document.getElementById('purge').click();document.getElementById('modal-confirmation-annuler').click()")
    assert page.evaluate("!document.getElementById('resume').hidden")
    with page.expect_navigation():
        page.evaluate("document.getElementById('purge').click();document.getElementById('modal-confirmation-confirmer').click()")
    assert page.evaluate("document.getElementById('resume').hidden && !CD.Wardrobe.owns(13) && !localStorage.getItem('cd8.étape.1')")
    print("OK · point manuel, reprise des raccourcis, annulation et réinitialisation complète")
    for case in ("watch","signatures"):
        page.evaluate("localStorage.clear()")
        page.reload()
        print(page.evaluate((root/"tests"/(case+".js")).read_text(encoding="utf-8")))
    assert not errors, errors
    browser.close()
