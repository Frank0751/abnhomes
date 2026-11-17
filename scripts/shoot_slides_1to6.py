"""Render slides 01-06 to low-res JPEGs in /tmp/render for visual inspection."""
import asyncio
from playwright.async_api import async_playwright

SLIDES = [f"/home/z/my-project/download/slides/slide_0{i}.html" for i in range(1, 7)]

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={"width": 1280, "height": 720})
        for path in SLIDES:
            await page.goto("file://" + path, wait_until="networkidle")
            await page.wait_for_timeout(700)
            name = path.rsplit("/", 1)[-1].replace(".html", "")
            await page.screenshot(path=f"/tmp/render/{name}.jpg", type="jpeg", quality=60)
            print("shot", name)
        await browser.close()

asyncio.run(main())
