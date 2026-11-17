#!/usr/bin/env python3
"""Render slides 1-6 at 1280x720, check overflow, save screenshots."""
from playwright.sync_api import sync_playwright
from pathlib import Path

D = Path('/home/z/my-project/download/slides')
OUT = Path('/tmp/render/slides')
OUT.mkdir(parents=True, exist_ok=True)

slides = ['slide_01.html', 'slide_02.html', 'slide_03.html', 'slide_04.html', 'slide_05.html', 'slide_06.html']

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={'width': 1280, 'height': 720})
    for name in slides:
        page.goto(f'file://{D / name}')
        page.wait_for_load_state('networkidle')
        page.evaluate('document.fonts.ready')
        page.wait_for_timeout(400)
        report = page.evaluate('''() => {
            const slide = document.querySelector('.slide');
            const r = slide.getBoundingClientRect();
            const doc = document.documentElement;
            const issues = [];
            if (Math.round(r.width) !== 1280 || Math.round(r.height) !== 720)
                issues.push(`slide box ${Math.round(r.width)}x${Math.round(r.height)}`);
            if (doc.scrollWidth > 1280 || doc.scrollHeight > 720)
                issues.push(`doc scroll ${doc.scrollWidth}x${doc.scrollHeight}`);
            // elements poking outside the slide box (visible ones only)
            for (const el of slide.querySelectorAll('*')) {
                if (el.closest('[data-notes]')) continue;
                const b = el.getBoundingClientRect();
                if (b.width === 0 || b.height === 0) continue;
                const st = getComputedStyle(el);
                if (st.visibility === 'hidden' || st.display === 'none') continue;
                if (b.bottom > r.bottom + 1 || b.right > r.right + 1 || b.top < r.top - 1 || b.left < r.left - 1) {
                    issues.push(`${el.tagName.toLowerCase()}.${(el.className+'').toString().split(' ')[0]} out by b:${Math.round(b.bottom - r.bottom)} r:${Math.round(b.right - r.right)}`);
                }
            }
            const imgs = [...slide.querySelectorAll('img')].map(i => `${i.getAttribute('src')}:${i.naturalWidth>0?'ok':'BROKEN'}`);
            return { issues: issues.slice(0, 8), imgs };
        }''')
        page.screenshot(path=str(OUT / name.replace('.html', '.png')))
        status = 'OK' if not report['issues'] else 'FAIL ' + '; '.join(report['issues'])
        print(f'{name}: {status} imgs={report["imgs"]}')
    browser.close()
print('done')
