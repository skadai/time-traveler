"""Screenshot the demo. usage: shoot.py <outdir> name=query[@WxH] ..."""
import sys, asyncio
from playwright.async_api import async_playwright
out = sys.argv[1]; specs = sys.argv[2:]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for s in specs:
            name, rest = s.split('=', 1)
            size = '1280x720'; mobile = False; times = [6000]
            if '~' in rest: rest, ts = rest.split('~'); times = [int(x) for x in ts.split(',')]
            if '@' in rest: rest, size = rest.split('@')
            if size.endswith('m'): size = size[:-1]; mobile = True
            w, h = map(int, size.split('x'))
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2.5 if mobile else 1, is_mobile=mobile, has_touch=mobile)
            await ctx.add_init_script("localStorage.setItem('time-traveler.language', 'en')")
            pg = await ctx.new_page(); pg.set_default_timeout(90000)
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            await pg.goto('http://127.0.0.1:5216/lampkeeper/' + rest)
            await pg.wait_for_function('window.__lkReady === true', timeout=90000)
            last = 0
            for k, tm in enumerate(times):
                await pg.wait_for_timeout(tm - last); last = tm
                await pg.screenshot(path=f'{out}/{name}{k if len(times) > 1 else ""}.png')
            print(name, 'errors:', errs[:3], flush=True)
            await ctx.close()
        await b.close()
asyncio.run(main())
