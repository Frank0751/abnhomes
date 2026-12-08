"""Capture the /book results page to verify room photos and nightly pricing."""
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    page.goto("http://localhost:3000/book?type=ONE_BED&guests=2", wait_until="networkidle")
    page.wait_for_timeout(2500)
    page.screenshot(path="/tmp/book-after.jpg", quality=60, type="jpeg")
    page.mouse.wheel(0, 700)
    page.wait_for_timeout(1200)
    page.screenshot(path="/tmp/book-after-2.jpg", quality=60, type="jpeg")
    print("saved /tmp/book-after.jpg /tmp/book-after-2.jpg")
    browser.close()
