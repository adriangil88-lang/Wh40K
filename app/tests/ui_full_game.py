# Prueba de interfaz: partida completa en modo demo (ambos bandos con IA) con clics reales en menú, preparación y avisos.
# Uso: servidor en app/www (python3 -m http.server 8765) y  python3 app/tests/ui_full_game.py [segundos_max]
import asyncio, sys, time
from playwright.async_api import async_playwright
MAX = int(sys.argv[1]) if len(sys.argv) > 1 else 2400
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--ignore-gpu-blocklist','--enable-unsafe-swiftshader'])
        pg = await (await b.new_context(viewport={'width':360,'height':640})).new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' and 'favicon' not in m.text else None)
        await pg.add_init_script("try{localStorage.setItem('wh40k_tut_done','1')}catch(e){}")
        await pg.goto('http://127.0.0.1:8765/play.html?demo=1&rounds=1'); await pg.wait_for_selector('.scr', timeout=60000)
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pg.click('text=Jugar contra la IA'); await pg.click('text=Tu ejército'); await pg.click('text=Ejército al azar legal'); await pg.wait_for_timeout(500); await pg.click('text=Empezar batalla', timeout=60000)
        t0 = time.time(); oks = 0; summary = None; result = None; last = ''
        while time.time() - t0 < MAX:
            ph = await pg.evaluate("(document.getElementById('ph')||{}).textContent||''")
            if ph.startswith('ERROR'): errs.append(ph); break
            if ph != last and ph: last = ph; print(f'{int(time.time()-t0):5d}s {ph}', flush=True)
            txt = await pg.evaluate("(()=>{const d=[...document.querySelectorAll('[role=dialog]')].pop();return d?d.innerText:''})()")
            if txt:
                if txt.startswith('Resumen de la batalla') and summary is None: summary = txt
                elif summary is not None and 'OK' in txt and result is None: result = txt.split('\n')[0]
                btns = await pg.query_selector_all('[role=dialog] button')
                if btns:
                    labs = [await x.inner_text() for x in btns]
                    i = labs.index('OK') if 'OK' in labs else 0
                    await btns[i].click(); oks += 1
                    if result: break
            else: await pg.wait_for_timeout(150)
        print('avisos aceptados:', oks); print('resumen:', (summary or 'NO')[:400]); print('resultado:', result); print('errores:', errs[:5])
        await b.close(); sys.exit(0 if summary and not errs else 1)
asyncio.run(main())
