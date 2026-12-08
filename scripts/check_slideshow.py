"""Verify the hero slideshow crossfades: slide 0 starts visible, another
slide takes over after the 6-second interval. DOM check, no screenshots."""
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    page.goto("http://localhost:3000/", wait_until="networkidle")

    def visible_slide():
        return page.evaluate(
            """() => {
              const out = [];
              document.querySelectorAll('img[src*="slide-"]').forEach((img) => {
                const d = img.closest("div[style]") || img.parentElement;
                if (d) {
                  const m = (d.style.opacity || "0");
                  if (parseFloat(m) > 0.9) out.push(img.getAttribute("src"));
                }
              });
              return out;
            }"""
        )

    first = visible_slide()
    page.wait_for_timeout(7500)
    second = visible_slide()
    print("at load, visible:", first)
    print("after 7.5s, visible:", second)
    assert first and "slide-1" in first[0], "slide-1 should be visible at load"
    assert second and ("slide-2" in second[0] or len(second) > 1), "slideshow should advance past slide-1"
    print("SLIDESHOW OK: crossfade advanced")
    browser.close()
