"""Low-res screenshots of slides 07-12 for visual inspection."""
import asyncio
from playwright.async_api import async_playwright

BASE = "file:///home/z/my-project/download/slides/"
OUT = "/tmp/render"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 1280, "height": 720})
        for i in range(7, 13):
            f = f"slide_{i:02d}.html"
            await pg.goto(BASE + f, wait_until="networkidle")
            await pg.evaluate("document.fonts.ready.then(()=>true)")
            await pg.wait_for_timeout(300)
            await pg.screenshot(path=f"{OUT}/{f.replace('.html', '')}.jpg", quality=55, type="jpeg")
        await b.close()
    print("done")

asyncio.run(main())
