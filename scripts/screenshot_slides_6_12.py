#!/usr/bin/env python3
"""Screenshot slides 07-12 at 1280x720, downscale to 640x360 JPEG for visual review."""
import asyncio, os
from playwright.async_api import async_playwright
from PIL import Image

OUT = "/tmp/render/slides"
os.makedirs(OUT, exist_ok=True)
SLIDES = [f"/home/z/my-project/download/slides/slide_{n:02d}.html" for n in range(7, 13)]

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={"width": 1280, "height": 720})
        for path in SLIDES:
            name = path.split("/")[-1].replace(".html", "")
            await page.goto("file://" + path, wait_until="networkidle")
            await page.wait_for_timeout(700)
            await page.screenshot(path=f"{OUT}/{name}.png")
        await browser.close()

asyncio.run(main())

for n in range(7, 13):
    src = f"{OUT}/slide_{n:02d}.png"
    im = Image.open(src).convert("RGB")
    im = im.resize((640, 360), Image.LANCZOS)
    im.save(f"{OUT}/slide_{n:02d}.jpg", quality=72)
    print(src, os.path.getsize(src), "->", f"{OUT}/slide_{n:02d}.jpg", os.path.getsize(f"{OUT}/slide_{n:02d}.jpg"))
