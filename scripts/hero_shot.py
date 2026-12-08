"""Capture the landing hero at load and after the slideshow advances."""
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    page.goto("http://localhost:3000/", wait_until="networkidle")
    page.wait_for_timeout(2500)
    page.screenshot(path="/tmp/hero-1.jpg", quality=55, type="jpeg")
    page.wait_for_timeout(7000)
    page.screenshot(path="/tmp/hero-2.jpg", quality=55, type="jpeg")
    print("saved /tmp/hero-1.jpg /tmp/hero-2.jpg")
    browser.close()
