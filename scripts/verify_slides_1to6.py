"""Verify slides 01-06: no overflow beyond 1280x720, all images loaded."""
import asyncio
from playwright.async_api import async_playwright

SLIDES = [f"/home/z/my-project/download/slides/slide_0{i}.html" for i in range(1, 7)]

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={"width": 1280, "height": 720})
        ok = True
        for path in SLIDES:
            await page.goto("file://" + path, wait_until="networkidle")
            await page.wait_for_timeout(400)
            metrics = await page.evaluate("""() => {
                const b = document.body;
                const imgs = [...document.querySelectorAll('img')].map(i => ({
                    src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0 }));
                const slide = document.querySelector('.slide');
                const r = slide ? slide.getBoundingClientRect() : null;
                // find elements extending past the canvas
                const offenders = [];
                document.querySelectorAll('.slide *').forEach(el => {
                    const cr = el.getBoundingClientRect();
                    if (cr.width > 0 && cr.height > 0 && (cr.right > 1281 || cr.bottom > 721 || cr.left < -1 || cr.top < -1)) {
                        offenders.push(el.tagName + '.' + String(el.className).slice(0, 40) +
                            ' r=' + Math.round(cr.right) + ' b=' + Math.round(cr.bottom));
                    }
                });
                const notes = document.querySelector('aside[data-notes]');
                return {
                    sw: b.scrollWidth, sh: b.scrollHeight,
                    slide: r ? {w: Math.round(r.width), h: Math.round(r.height)} : null,
                    imgs, offenders: offenders.slice(0, 5),
                    notesHidden: notes ? getComputedStyle(notes).display === 'none' : false,
                };
            }""")
            name = path.rsplit("/", 1)[-1]
            img_bad = [i for i in metrics["imgs"] if not i["ok"]]
            over = metrics["sw"] > 1280 or metrics["sh"] > 720
            status = "PASS" if (not over and not img_bad and metrics["notesHidden"]) else "FAIL"
            if status == "FAIL":
                ok = False
            print(f"{name}: {status} body={metrics['sw']}x{metrics['sh']} "
                  f"slide={metrics['slide']} imgs={len(metrics['imgs'])} bad={img_bad} "
                  f"notesHidden={metrics['notesHidden']}")
            if metrics["offenders"]:
                print("   offenders:", metrics["offenders"])
        await browser.close()
        print("ALL PASS" if ok else "SOME FAILED")

asyncio.run(main())
