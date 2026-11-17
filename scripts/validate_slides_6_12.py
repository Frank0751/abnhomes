#!/usr/bin/env python3
"""Static validation for ABN deck slides 07-12: structure + verbatim content checks."""
import re, sys, json

SLIDES_DIR = "/home/z/my-project/download/slides"
brief = json.load(open(f"{SLIDES_DIR}/slides_brief.json"))
slides = brief["slides"][6:12]

REQUIRED_COMMON = [
    '<link rel="stylesheet" href="global.css">',
    'src="https://cdn.tailwindcss.com"',
    'https://fonts.googleapis.com/icon?family=Material+Icons',
    '<aside data-notes class="hidden">',
]

# Exact strings that must appear in each slide's visible HTML (verbatim from brief)
VERBATIM = {
    "slide_07.html": [
        "PUBLIC EXPERIENCE", "Booking a stay, end to end",
        "Pick your dates", "the form validates nights and availability inline",
        "Enter guest details", "phone and email captured once, reused across journeys",
        "Confirm", "the booking is written through a validated API route with an audit event",
        "Track it", "every booking gets a reference code that works on the public tracker",
        "Desk staff see the same booking instantly — same database, no reconciliation.",
        "shot_book.png", "/book", "the booking form", "01", "02", "03", "04",
    ],
    "slide_08.html": [
        "PUBLIC EXPERIENCE", "Apply to own — and watch it move",
        "Applying takes three fields. The moment it lands, the app mints a reference code and the tracker comes alive.",
        "shot_confirm.png", "shot_track.png",
        "Application accepted", "OWN-VZ4SY6", "minted on screen",
        "/track/OWN-VZ4SY6", "public status timeline",
        "Reference codes are public-safe", "customers share them, staff read them",
        "Every stage change", "stamps the timeline the customer sees",
        "Sensitive detail stays in the portal", "the tracker shows progress, not paperwork",
        "confirmation_number", "timeline", "lock",
    ],
    "slide_09.html": [
        "02 / 02", "Inside the operation",
        "The portals that turn public intent into signed agreements and paid plans.",
        "bg-glow",
    ],
    "slide_10.html": [
        "STAFF PORTALS", "Five portals, five jobs",
        "Role scoping is enforced server-side — the UI hides what the role cannot do, and the API refuses it anyway.",
        "Role", "Sign-in", "Scope",
        "Admin", "admin@abnhomes.com.gh", "Everything: applications, sales, payments, settings, audit, users.",
        "Manager", "manager@abnhomes.com.gh", "Assigned buildings and their performance — no platform settings.",
        "Desk", "desk@abnhomes.com.gh", "Bookings and taking payment at the front desk.",
        "Finance", "finance@abnhomes.com.gh", "All money and the ledger — no leases or bookings.",
        "Housekeeping", "housekeeping@abnhomes.com.gh", "The changeover board: what turns over, when, and what is done.",
    ],
    "slide_11.html": [
        "STAFF PORTALS", "The admin command center",
        "shot_admin_apps.png", "shot_admin_analytics.png",
        "Applications", "sales and tenancy tabs, approve offers, freeze plans",
        "Analytics", "period-over-period deltas, property filter, narrative reports",
        "Approve an offer, freeze a plan, convert a tenancy", "every action is one click and one audit event",
        "Analytics compare this period to the last", "filterable per property",
        "Audit log viewer", "who did what, when, replayable",
        "User suspension and promotions management", "live in the same shell",
        "fact_check", "monitoring", "history", "block",
    ],
    "slide_12.html": [
        "YOUR TURN", "Try it yourself.",
        "Live at", "https://abnhomes.vercel.app",
        "Sign in as", "admin@abnhomes.com.gh", "AbnHomes2026!",
        "Demo accounts for every role share this password — manager, desk, finance, housekeeping @abnhomes.com.gh.",
        "054 170 4048 / +233 54 170 4048", "wa.me/233541704048",
        "hello@abnhomes.com.gh", "8 Asiko Street, Tantra Hill, Accra, Ghana",
        "Playwright E2E — 23 checks green", "Nightly outbox cron", "Deploy: Vercel fra1",
        "bg-glow",
    ],
}

WORDS_MIN_BODY = 60  # body slides (07,08,10,11)

def visible_text(html):
    html = re.sub(r"<style.*?</style>", " ", html, flags=re.S)
    html = re.sub(r"<script.*?</script>", " ", html, flags=re.S)
    html = re.sub(r"<aside data-notes.*?</aside>", " ", html, flags=re.S)
    html = re.sub(r"<[^>]+>", " ", html)
    return html

fail = 0
for s in slides:
    path = s["output_path"]
    fname = path.split("/")[-1]
    html = open(path, encoding="utf-8").read()
    errs = []
    if not html.startswith("<!DOCTYPE html>"): errs.append("missing <!DOCTYPE html> start")
    if not html.rstrip().endswith("</html>"): errs.append("missing </html> end")
    for token in REQUIRED_COMMON:
        if token not in html: errs.append(f"missing common token: {token}")
    # aside must be last body child
    m = re.search(r"</aside>\s*</body>", html)
    if not m: errs.append("aside[data-notes] is not the last body child")
    n_notes = len(re.findall(r"<li>", html.split('<aside data-notes')[1])) if '<aside data-notes' in html else 0
    if not (3 <= n_notes <= 5): errs.append(f"speaker notes bullets = {n_notes}, want 3-5")
    for token in VERBATIM.get(fname, []):
        if token not in html: errs.append(f"missing verbatim: {token!r}")
    # image refs must be relative siblings only
    for img in re.findall(r'<img[^>]+src="([^"]+)"', html):
        if img.startswith(("http", "/", "data:")): errs.append(f"non-relative img src: {img}")
        elif img not in {p.split("/")[-1] for p in [
            f"{SLIDES_DIR}/shot_book.png", f"{SLIDES_DIR}/shot_confirm.png", f"{SLIDES_DIR}/shot_track.png",
            f"{SLIDES_DIR}/shot_admin_apps.png", f"{SLIDES_DIR}/shot_admin_analytics.png"]}:
            errs.append(f"img not a known sibling shot: {img}")
    # forbidden things
    if "base64" in html: errs.append("base64 found")
    if "<svg" in html.lower(): errs.append("svg found")
    if "reveal" in html.lower(): errs.append("reveal.js found")
    # word count (visible, excluding notes)
    words = len(visible_text(html).split())
    body_slide = fname in ("slide_07.html", "slide_08.html", "slide_10.html", "slide_11.html")
    if body_slide and words < WORDS_MIN_BODY: errs.append(f"visible words = {words} < {WORDS_MIN_BODY}")
    status = "OK" if not errs else "FAIL"
    if errs: fail += 1
    print(f"{fname}: {status}  (visible words: {words}, notes bullets: {n_notes})")
    for e in errs: print(f"   - {e}")

sys.exit(1 if fail else 0)
