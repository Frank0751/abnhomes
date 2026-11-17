"""Verify slides 1-6: exact 1280x720 canvas (no overflow) and all <img> loaded."""
import os
from playwright.sync_api import sync_playwright

SLIDES_DIR = "/home/z/my-project/download/slides"
SHOT_DIR = "/tmp/render_slides"
os.makedirs(SHOT_DIR, exist_ok=True)

FILES = [f"slide_{i:02d}.html" for i in range(1, 7)]

JS_CHECK = """
() => {
  const de = document.documentElement, b = document.body;
  const imgs = [...document.querySelectorAll('img')].map(im => ({
    src: im.getAttribute('src'), ok: im.complete && im.naturalWidth > 0
  }));
  // elements spilling outside the 1280x720 canvas
  const spill = [];
  for (const el of document.querySelectorAll('.slide *')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.right > 1281 || r.bottom > 721 || r.left < -1 || r.top < -1) {
      spill.push({tag: el.tagName, cls: (el.className||'').toString().slice(0,40),
                  r: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]});
    }
  }
  return {
    scrollW: Math.max(de.scrollWidth, b.scrollWidth),
    scrollH: Math.max(de.scrollHeight, b.scrollHeight),
    imgs, spillCount: spill.length, spill: spill.slice(0, 5),
    notesLast: (() => {
      const last = b.lastElementChild;
      return last && last.matches('aside[data-notes]');
    })()
  };
}
"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    all_ok = True
    for f in FILES:
        path = os.path.join(SLIDES_DIR, f)
        page.goto("file://" + path, wait_until="networkidle", timeout=45000)
        page.wait_for_timeout(400)
        r = page.evaluate(JS_CHECK)
        imgs_bad = [i for i in r["imgs"] if not i["ok"]]
        size_ok = r["scrollW"] <= 1280 and r["scrollH"] <= 720
        ok = size_ok and not imgs_bad and r["spillCount"] == 0 and r["notesLast"]
        all_ok = all_ok and ok
        print(f"{f}: size={r['scrollW']}x{r['scrollH']} {'OK' if size_ok else 'OVERFLOW'} | "
              f"imgs={len(r['imgs'])} bad={len(imgs_bad)} {imgs_bad if imgs_bad else ''} | "
              f"spill={r['spillCount']} {r['spill'] if r['spill'] else ''} | "
              f"notes_last={r['notesLast']} -> {'PASS' if ok else 'FAIL'}")
        page.screenshot(path=os.path.join(SHOT_DIR, f.replace(".html", ".png")))
    browser.close()
    print("ALL PASS" if all_ok else "SOME FAILED")
