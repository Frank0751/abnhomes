"""Re-check: slide_11 icon ligatures + Playfair font at imported weights + headline fonts."""
import asyncio, json
from playwright.async_api import async_playwright

BASE = "file:///home/z/my-project/download/slides/"

CHECK_FONTS = (
    "({p600: document.fonts.check(\"600 20px 'Playfair Display'\"), "
    "p500: document.fonts.check(\"500 20px 'Playfair Display'\"), "
    "hf: getComputedStyle(document.querySelector('h1')).fontFamily, "
    "hw: Math.round(document.querySelector('h1').getBoundingClientRect().width)})"
)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 1280, "height": 720})
        out = {}
        await pg.goto(BASE + "slide_11.html", wait_until="networkidle")
        await pg.evaluate("document.fonts.ready.then(()=>true)")
        await pg.wait_for_timeout(300)
        out["s11_icons"] = await pg.evaluate(
            "Array.from(document.querySelectorAll('.material-icons')).map(e=>"
            "({n:e.textContent.trim(),w:e.offsetWidth,fs:parseFloat(getComputedStyle(e).fontSize)}))")
        out["s11_body"] = await pg.evaluate(
            "({w: document.body.scrollWidth, h: document.body.scrollHeight})")
        for f in ["slide_07.html", "slide_09.html", "slide_10.html", "slide_12.html"]:
            await pg.goto(BASE + f, wait_until="networkidle")
            await pg.evaluate("document.fonts.ready.then(()=>true)")
            await pg.wait_for_timeout(300)
            out[f] = await pg.evaluate(CHECK_FONTS)
        await b.close()
        print(json.dumps(out, indent=1))

asyncio.run(main())
