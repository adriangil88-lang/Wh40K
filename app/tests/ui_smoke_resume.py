# Prueba UI: requiere servidor en app/www (puerto 8765) y /tmp/save.json (DUMP=/tmp/save.json node engine/test/lote_resume.js)
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--ignore-gpu-blocklist','--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width':430,'height':900}); pg = await ctx.new_page()
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type=='error' else None)
        await pg.goto('http://127.0.0.1:8765/play.html'); await pg.wait_for_selector('.scr', timeout=60000)
        await pg.evaluate("v=>WHSave.put('auto',JSON.parse(v))", open('/tmp/save.json').read())
        await pg.reload(); await pg.wait_for_selector('.scr', timeout=60000)
        await pg.click('text=Continuar: Autoguardado'); await pg.wait_for_selector('[role=dialog]', timeout=120000)
        await pg.evaluate("document.querySelectorAll('[role=dialog]').forEach(d=>d.parentElement.style.display='none')")
        await pg.evaluate("WHLayers.card(game.units.find(u=>u.owner===0&&u.location==='battlefield'))"); await pg.wait_for_timeout(500)
        await pg.screenshot(path='/tmp/card.png')
        await pg.click('#uc-rng'); await pg.wait_for_timeout(1500)
        await pg.evaluate("document.getElementById('set-ov')&&document.getElementById('set-ov').remove()")
        await pg.screenshot(path='/tmp/rings.png')
        print('errores:', errs[:5]); await b.close()
asyncio.run(main())
