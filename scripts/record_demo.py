"""Record the ABN Homes demo video: 5 real-interaction screencast segments
(Playwright video capture) + 7 brand title cards (HTML -> PNG)."""
import re
from playwright.sync_api import sync_playwright

BASE = "http://localhost:3000"
WORK = "/home/z/my-project/scripts/video_work"
ADMIN_EMAIL = "admin@abnhomes.com.gh"
ADMIN_PASSWORD = "AbnHomes2026!"

import os
os.makedirs(WORK, exist_ok=True)

CARD_TMPL = """<!DOCTYPE html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;1,500&family=Inter:wght@400;500&family=JetBrains+Mono:wght@400;500&display=swap">
<style>
  html,body {{ margin:0; width:1280px; height:720px; overflow:hidden; }}
  body {{ position:relative; background:#0A0E1A; color:#F5F1E8; font-family:Inter,sans-serif;
         display:flex; flex-direction:column; justify-content:center; padding:0 120px; }}
  body::before {{ content:''; position:absolute; inset:0;
    background:radial-gradient(900px 420px at 85% -10%, rgba(13,148,136,.16), transparent 60%),
               radial-gradient(700px 380px at -5% 105%, rgba(13,148,136,.10), transparent 55%); }}
  .k {{ font-family:'JetBrains Mono',monospace; font-size:13px; letter-spacing:.32em;
       color:#14B8A6; text-transform:uppercase; }}
  .ch {{ font-family:'JetBrains Mono',monospace; font-size:13px; color:rgba(245,241,232,.4); margin-top:10px; }}
  h1 {{ font-family:'Playfair Display',Georgia,serif; font-size:74px; font-weight:600; margin:26px 0 0; }}
  .rule {{ width:90px; height:2px; background:#14B8A6; margin:30px 0; }}
  p {{ font-size:19px; line-height:1.6; color:rgba(245,241,232,.66); max-width:760px; }}
</style></head><body>
  <div class="k">ABN Homes — Product Demo</div>
  {chapter}
  <h1>{title}</h1>
  <div class="rule"></div>
  <p>{subtitle}</p>
</body></html>"""

CARDS = [
    ("card_intro",  "", "How the app works.",
     "A guided tour of ABN Homes — the public site, the tracked customer journeys, and the staff portals behind them."),
    ("card_c1",     "<div class='ch'>01 / 05</div>", "The public experience.",
     "Six languages, one navigation control on every viewport — and the whole site mirrored for right-to-left Arabic."),
    ("card_c2",     "<div class='ch'>02 / 05</div>", "Finding a home.",
     "Long-let rentals with live availability, and homes for sale with transparent, interest-free payment plans."),
    ("card_c3",     "<div class='ch'>03 / 05</div>", "Apply in three fields.",
     "The application lands through a validated API route — and the app mints a reference code on screen."),
    ("card_c4",     "<div class='ch'>04 / 05</div>", "Track every step.",
     "The public tracker shows the same timeline the staff see — progress, not paperwork."),
    ("card_c5",     "<div class='ch'>05 / 05</div>", "Inside the operation.",
     "Five role-scoped portals, one admin command center, and an audit event behind every action."),
    ("card_outro",  "", "Try it yourself.",
     "abnhomes.vercel.app — sign in as admin@abnhomes.com.gh · AbnHomes2026! — 054 170 4048 · Tantra Hill, Accra."),
]

def record(context_factory, name, steps):
    """steps: callable(page). Records one webm segment, renamed deterministically."""
    ctx = context_factory()
    pg = ctx.new_page()
    steps(pg)
    ctx.close()  # flushes the video file
    src = pg.video.path()
    dst = f"{WORK}/{name}.webm"
    os.rename(src, dst)
    print("recorded", name, "->", dst)
    return pg

with sync_playwright() as p:
    b = p.chromium.launch()

    # ---------- title cards ----------
    cc = b.new_context(viewport={"width": 1280, "height": 720})
    cpg = cc.new_page()
    for fname, chapter, title, subtitle in CARDS:
        cpg.set_content(CARD_TMPL.format(chapter=chapter, title=title, subtitle=subtitle))
        cpg.wait_for_timeout(900)
        cpg.screenshot(path=f"{WORK}/{fname}.png")
        print("card", fname)
    cc.close()

    def vctx():
        return b.new_context(viewport={"width": 1280, "height": 720},
                             record_video_dir=WORK,
                             record_video_size={"width": 1280, "height": 720})

    # ---------- segment 1: public site + i18n + hamburger ----------
    def seg1(pg):
        pg.goto(f"{BASE}/", wait_until="load"); pg.wait_for_timeout(3200)
        pg.mouse.wheel(0, 700); pg.wait_for_timeout(1200)
        pg.mouse.wheel(0, -700); pg.wait_for_timeout(900)
        pg.get_by_role("button", name="Open menu").click(); pg.wait_for_timeout(1400)
        pg.hover("[id^=site-menu] >> text=Rent"); pg.wait_for_timeout(700)
        pg.keyboard.press("Escape"); pg.wait_for_timeout(900)
        pg.click("button[aria-haspopup='menu']"); pg.wait_for_timeout(700)  # language switcher
        pg.click("[role=menuitem] >> text=Français"); pg.wait_for_timeout(1600)
        pg.click("header button[aria-controls='site-menu']"); pg.wait_for_timeout(1200)
        pg.keyboard.press("Escape"); pg.wait_for_timeout(700)
        pg.click("button[aria-haspopup='menu']"); pg.wait_for_timeout(700)  # language switcher
        pg.click("[role=menuitem] >> text=العربية"); pg.wait_for_timeout(1800)
        pg.mouse.wheel(0, 500); pg.wait_for_timeout(1500)
    record(vctx, "seg1", seg1)

    # ---------- segment 2: listings ----------
    def seg2(pg):
        pg.goto(f"{BASE}/rent", wait_until="load"); pg.wait_for_timeout(2800)
        pg.mouse.wheel(0, 600); pg.wait_for_timeout(1400)
        href = pg.eval_on_selector_all("a[href^='/rent/']", "els => els.map(e => e.getAttribute('href'))")[0]
        pg.goto(f"{BASE}{href}", wait_until="load"); pg.wait_for_timeout(2600)
        pg.mouse.wheel(0, 800); pg.wait_for_timeout(1600)
    record(vctx, "seg2", seg2)

    # ---------- segment 3: apply to own ----------
    code_holder = {}
    def seg3(pg):
        pg.goto(f"{BASE}/own", wait_until="load"); pg.wait_for_timeout(2600)
        href = pg.eval_on_selector_all("a[href^='/own/']", "els => els.map(e => e.getAttribute('href'))")[0]
        pg.goto(f"{BASE}{href}", wait_until="load"); pg.wait_for_timeout(2400)
        pg.mouse.wheel(0, 1400); pg.wait_for_timeout(1200)
        pg.fill("#buy-name", "Ama Serwaa"); pg.wait_for_timeout(600)
        pg.fill("#buy-phone", "024 170 4048"); pg.wait_for_timeout(600)
        pg.fill("#buy-email", "ama.serwaa@example.com"); pg.wait_for_timeout(700)
        pg.get_by_role("button", name=re.compile("apply to buy", re.I)).click()
        pg.wait_for_selector("text=Track your application", timeout=30000)
        pg.wait_for_timeout(2200)
        m = re.search(r"OWN-[0-9A-Z]{6}", pg.locator("body").inner_text())
        code_holder["code"] = m.group(0) if m else ""
    record(vctx, "seg3", seg3)

    # ---------- segment 4: tracking ----------
    code = code_holder.get("code", "")
    print("application code:", code)
    def seg4(pg):
        pg.goto(f"{BASE}/track/{code}", wait_until="load"); pg.wait_for_timeout(3200)
        pg.mouse.wheel(0, 500); pg.wait_for_timeout(1800)
    record(vctx, "seg4", seg4)

    # ---------- segment 5: admin ----------
    def seg5(pg):
        pg.goto(f"{BASE}/signin", wait_until="load"); pg.wait_for_timeout(2200)
        pg.fill("#email", ADMIN_EMAIL); pg.wait_for_timeout(500)
        pg.fill("#password", ADMIN_PASSWORD); pg.wait_for_timeout(600)
        pg.get_by_role("button", name=re.compile("sign in", re.I)).last.click()
        pg.wait_for_timeout(3800)
        pg.goto(f"{BASE}/admin/applications", wait_until="load"); pg.wait_for_timeout(3000)
        pg.mouse.wheel(0, 500); pg.wait_for_timeout(1200)
        pg.goto(f"{BASE}/admin/analytics", wait_until="load"); pg.wait_for_timeout(3200)
        pg.goto(f"{BASE}/admin/audit", wait_until="load"); pg.wait_for_timeout(2600)
    record(vctx, "seg5", seg5)

    b.close()

# map video files to segment names (playwright names them randomly)
import glob, json
mapping = {}
for f in glob.glob(f"{WORK}/*.webm"):
    mapping[f] = True
print("webm files:", len(mapping))
print("done")
