"""Verify slides 07-12: canvas size, overflow, image loading, icon ligatures, fonts."""
import asyncio, json, sys
from playwright.async_api import async_playwright

FILES = [f"slide_{i:02d}.html" for i in range(7, 13)]
BASE = "file:///home/z/my-project/download/slides/"

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={"width": 1280, "height": 720})
        results = {}
        for f in FILES:
            entry = {}
            try:
                await page.goto(BASE + f, wait_until="networkidle", timeout=30000)
            except Exception as e:
                await page.goto(BASE + f, wait_until="load", timeout=30000)
                entry["networkidle_note"] = f"fell back to load: {type(e).__name__}"
            try:
                await page.evaluate("document.fonts.ready.then(()=>true)")
            except Exception:
                pass
            await page.wait_for_timeout(400)
            entry["body"] = await page.evaluate(
                "({w: document.body.scrollWidth, h: document.body.scrollHeight,"
                " sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight})"
            )
            entry["slide_box"] = await page.evaluate(
                "() => { const s = document.querySelector('.slide'); const r = s.getBoundingClientRect();"
                " return {w: Math.round(r.width), h: Math.round(r.height),"
                " ow: s.scrollWidth, oh: s.scrollHeight}; }"
            )
            entry["imgs"] = await page.evaluate(
                "Array.from(document.images).map(i => ({src: i.src.split('/').pop(), ok: i.naturalWidth > 0}))"
            )
            entry["icons"] = await page.evaluate(
                "Array.from(document.querySelectorAll('.material-icons')).map(e => {"
                " const fs = parseFloat(getComputedStyle(e).fontSize);"
                " return {name: e.textContent.trim(), w: e.offsetWidth, fs: fs, lig: e.offsetWidth <= fs * 1.9}; })"
            )
            entry["fonts"] = await page.evaluate(
                "({playfair: document.fonts.check('20px \"Playfair Display\"'),"
                " inter: document.fonts.check('15px Inter'),"
                " mono: document.fonts.check('12px \"JetBrains Mono\"'),"
                " icons: document.fonts.check('20px \"Material Icons\"')})"
            )
            # any element spilling beyond 1280x720 of the slide
            entry["spill"] = await page.evaluate(
                "() => Array.from(document.querySelectorAll('.slide *')).filter(el => {"
                " const r = el.getBoundingClientRect();"
                " return r.right > 1281 || r.bottom > 721 || r.left < -1 || r.top < -1;"
                " }).map(el => el.tagName + '.' + String(el.className).slice(0, 40))"
            )
            results[f] = entry
        await browser.close()
        print(json.dumps(results, indent=1))

asyncio.run(main())
