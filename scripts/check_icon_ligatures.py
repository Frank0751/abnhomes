"""Check that every Material Icons ligature used renders as a glyph (width ~ fontsize), not raw text."""
from playwright.sync_api import sync_playwright

ICONS = ["confirmation_number", "timeline", "lock", "fact_check", "insights",
         "history", "block", "call", "chat", "mail", "place",
         "task_alt", "schedule", "cloud_upload"]

cells = "".join(
    f'<div style="display:flex;flex-direction:column;align-items:flex-start">'
    f'<i class="material-icons" style="font-size:24px">{n}</i>'
    f'<span data-name="{n}" style="font-size:24px">{n}</span></div>'
    for n in ICONS
)
html = (f'<!DOCTYPE html><html><head>'
        f'<link href="https://fonts.googleapis.com/icon?family=Material+Icons" rel="stylesheet">'
        f'</head><body style="display:flex;flex-wrap:wrap;gap:8px">{cells}</body></html>')

with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page()
    page.set_content(html, wait_until="networkidle")
    page.wait_for_timeout(600)
    bad = page.evaluate(
        """() => [...document.querySelectorAll('i.material-icons')].filter(ic => {
            const w = ic.getBoundingClientRect().width;
            return w > 34;  // ligature glyph is ~24px wide; raw underscore text is far wider
        }).map(ic => ic.textContent)"""
    )
    print("raw-text icons (ligature failed):", bad if bad else "none — all render as glyphs")
    b.close()
