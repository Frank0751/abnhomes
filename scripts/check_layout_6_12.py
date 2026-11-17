#!/usr/bin/env python3
"""Headless layout check: each slide renders at 1280x720 with no content overflowing .slide,
and every img loads. Prints per-slide diagnostics."""
import asyncio, sys
from playwright.async_api import async_playwright

SLIDES = [f"/home/z/my-project/download/slides/slide_{n:02d}.html" for n in range(7, 13)]

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={"width": 1280, "height": 720})
        fail = 0
        for path in SLIDES:
            errors = []
            await page.goto("file://" + path, wait_until="networkidle")
            await page.wait_for_timeout(400)
            dims = await page.evaluate("""() => {
                const s = document.querySelector('.slide');
                const r = s.getBoundingClientRect();
                // deep scroll-size of the slide content
                const overflowKids = [];
                for (const el of s.querySelectorAll('*')) {
                    const b = el.getBoundingClientRect();
                    if (b.width === 0 && b.height === 0) continue;
                    if (b.bottom > r.bottom + 1 || b.right > r.right + 1 || b.top < r.top - 1 || b.left < r.left - 1) {
                        const cs = getComputedStyle(el);
                        // ignore elements clipped by an overflow:hidden ancestor chain (e.g. bg-glow inset 0 is fine)
                        overflowKids.push(el.tagName + '.' + (el.className.baseVal || el.className || '').toString().split(' ')[0] +
                            ' -> ' + JSON.stringify({t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), rt: Math.round(b.right)}));
                    }
                }
                const imgs = [...s.querySelectorAll('img')].map(i => ({src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0}));
                const pad = document.querySelector('.pad');
                const pr = pad ? pad.getBoundingClientRect() : null;
                const contentBottom = Math.max(...[...s.querySelectorAll('.pad > *')].map(c => c.getBoundingClientRect().bottom), 0);
                return {w: r.width, h: r.height, overflowKids, imgs,
                        padBottom: pr ? Math.round(pr.bottom) : null,
                        contentBottom: Math.round(contentBottom),
                        scrollW: s.scrollWidth, scrollH: s.scrollHeight};
            }""")
            if dims["w"] != 1280 or dims["h"] != 720: errors.append(f"slide box {dims['w']}x{dims['h']}")
            if dims["scrollW"] > 1280 or dims["scrollH"] > 720: errors.append(f"scroll size {dims['scrollW']}x{dims['scrollH']}")
            bad_imgs = [i for i in dims["imgs"] if not i["ok"]]
            if bad_imgs: errors.append(f"broken imgs: {bad_imgs}")
            if dims["overflowKids"]: errors.append(f"overflowing els: {dims['overflowKids'][:6]}")
            # bottom breathing room inside 64px padding box (720-64=656)
            slack = 656 - dims["contentBottom"]
            status = "OK" if not errors else "FAIL"
            if errors: fail += 1
            print(f"{path.split('/')[-1]}: {status} | contentBottom={dims['contentBottom']} bottom-slack={round(slack)}px imgs={len(dims['imgs'])}")
            for e in errors: print("   -", e)
        await browser.close()
        sys.exit(1 if fail else 0)

asyncio.run(main())
