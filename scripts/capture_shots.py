"""Capture real app screenshots for the demo deck (1440x900 @1.5x, crisp)."""
import re
from playwright.sync_api import sync_playwright

BASE = "http://localhost:3000"
OUT = "/home/z/my-project/download/slides"
ADMIN_EMAIL = "admin@abnhomes.com.gh"
ADMIN_PASSWORD = "AbnHomes2026!"

with sync_playwright() as p:
    b = p.chromium.launch()

    def shot(pg, path, full=False):
        pg.screenshot(path=f"{OUT}/{path}", full_page=full)
        print("saved", path)

    # --- public site ---
    pg = b.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1.5).new_page()
    pg.goto(f"{BASE}/", wait_until="load"); pg.wait_for_timeout(3000)
    shot(pg, "shot_home.png")
    # hamburger dropdown open
    pg.get_by_role("button", name="Open menu").click(); pg.wait_for_timeout(1000)
    shot(pg, "shot_menu.png")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(500)
    # Arabic (RTL) homepage via the language switcher
    pg.click("button[aria-haspopup='menu']"); pg.wait_for_timeout(500)
    pg.click("[role=menuitem] >> text=العربية"); pg.wait_for_timeout(1500)
    shot(pg, "shot_arabic.png")
    pg.click("button[aria-haspopup='menu']"); pg.wait_for_timeout(400)
    pg.click("[role=menuitem] >> text=English"); pg.wait_for_timeout(1000)

    pg.goto(f"{BASE}/rent", wait_until="load"); pg.wait_for_timeout(2500)
    shot(pg, "shot_rent.png")
    href = pg.eval_on_selector_all("a[href^='/rent/']", "els => els.map(e => e.getAttribute('href'))")[0]
    pg.goto(f"{BASE}{href}", wait_until="load"); pg.wait_for_timeout(2500)
    shot(pg, "shot_detail.png")

    pg.goto(f"{BASE}/book", wait_until="load"); pg.wait_for_timeout(2500)
    shot(pg, "shot_book.png")

    # real apply flow → fresh tracking code → live tracking page
    pg.goto(f"{BASE}/own", wait_until="load"); pg.wait_for_timeout(2500)
    href = pg.eval_on_selector_all("a[href^='/own/']", "els => els.map(e => e.getAttribute('href'))")[0]
    pg.goto(f"{BASE}{href}", wait_until="load"); pg.wait_for_timeout(2500)
    pg.fill("#buy-name", "Ama Serwaa")
    pg.fill("#buy-phone", "024 170 4048")
    pg.fill("#buy-email", "ama.serwaa@example.com")
    pg.get_by_role("button", name=re.compile("apply to buy", re.I)).click()
    pg.wait_for_selector("text=Track your application", timeout=30000)
    pg.wait_for_timeout(1500)
    m = re.search(r"OWN-[0-9A-Z]{6}", pg.locator("body").inner_text())
    code = m.group(0) if m else ""
    print("application code:", code)
    shot(pg, "shot_confirm.png")
    pg.goto(f"{BASE}/track/{code}", wait_until="load"); pg.wait_for_timeout(2500)
    shot(pg, "shot_track.png")

    # --- admin ---
    pg.goto(f"{BASE}/signin", wait_until="load"); pg.wait_for_timeout(1500)
    pg.fill("#email", ADMIN_EMAIL)
    pg.fill("#password", ADMIN_PASSWORD)
    pg.get_by_role("button", name=re.compile("sign in", re.I)).last.click()
    pg.wait_for_timeout(3500)
    for path, url in [("shot_admin_apps.png", "/admin/applications"),
                      ("shot_admin_analytics.png", "/admin/analytics"),
                      ("shot_admin_audit.png", "/admin/audit")]:
        pg.goto(f"{BASE}{url}", wait_until="load"); pg.wait_for_timeout(3000)
        shot(pg, path)
    b.close()
print("done")
