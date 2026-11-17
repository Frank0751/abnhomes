"""Screenshot slides 7-12 at 1280x720 for visual inspection."""
from playwright.sync_api import sync_playwright

BASE = "/home/z/my-project/download/slides"
OUT = "/tmp/render_slides_7_12"

import os
os.makedirs(OUT, exist_ok=True)

with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={"width": 1280, "height": 720})
    for i in range(7, 13):
        name = f"slide_{i:02d}.html"
        page.goto(f"file://{BASE}/{name}", wait_until="networkidle")
        page.wait_for_timeout(700)
        page.screenshot(path=f"{OUT}/{name.replace('.html', '.png')}")
        print("shot", name)
    b.close()
