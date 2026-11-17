"""Verify slide_07..slide_12 (this batch): exact 1280x720 canvas, no overflow, all images loaded."""
from playwright.sync_api import sync_playwright

SLIDES = [f"slide_{i:02d}.html" for i in range(7, 13)]
BASE = "/home/z/my-project/download/slides"

results = {}
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    for name in SLIDES:
        page.goto(f"file://{BASE}/{name}", wait_until="networkidle")
        page.wait_for_timeout(400)
        info = page.evaluate(
            """() => {
                const d = document.documentElement;
                const slide = document.querySelector('.slide');
                const r = slide ? slide.getBoundingClientRect() : null;
                const imgs = [...document.images].map(im => ({
                    src: im.getAttribute('src'),
                    ok: im.complete && im.naturalWidth > 0
                }));
                let overflowers = [];
                document.querySelectorAll('.slide *').forEach(el => {
                    const b = el.getBoundingClientRect();
                    if (b.right > 1281 || b.bottom > 721 || b.left < -1 || b.top < -1) {
                        if (b.width > 0 && b.height > 0)
                            overflowers.push((el.className || el.tagName) + '|' + Math.round(b.right) + 'x' + Math.round(b.bottom));
                    }
                });
                const notes = document.querySelector('aside[data-notes]');
                return {
                    bodyScrollW: document.body.scrollWidth, bodyScrollH: document.body.scrollHeight,
                    docScrollW: d.scrollWidth, docScrollH: d.scrollHeight,
                    slideBox: r ? {w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y)} : null,
                    imgs, overflowers: overflowers.slice(0, 5),
                    notesLast: notes ? notes === document.body.lastElementChild : false,
                    notesCount: notes ? notes.querySelectorAll('li').length : 0
                };
            }"""
        )
        results[name] = info
    browser.close()

fail = False
for name, info in results.items():
    imgs_bad = [i["src"] for i in info["imgs"] if not i["ok"]]
    status = "OK"
    if info["docScrollW"] > 1280 or info["docScrollH"] > 720:
        status = "OVERFLOW"; fail = True
    if imgs_bad:
        status += " IMG-FAIL"; fail = True
    if info["slideBox"] and (info["slideBox"]["w"] != 1280 or info["slideBox"]["h"] != 720):
        status += " BAD-SLIDE-BOX"; fail = True
    if not info["notesLast"]:
        status += " NOTES-NOT-LAST"; fail = True
    print(f"{name}: {status} scroll={info['docScrollW']}x{info['docScrollH']} "
          f"slide={info['slideBox']} imgs={len(info['imgs'])} bad={imgs_bad} "
          f"notes_li={info['notesCount']} notes_last={info['notesLast']}")
    if info["overflowers"]:
        print(f"  overflowers: {info['overflowers']}"); fail = True
print("RESULT:", "FAIL" if fail else "ALL PASS")
