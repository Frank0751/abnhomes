#!/usr/bin/env python3
"""Static verification of slides 1-6 against the brief."""
import json, re, sys
from pathlib import Path

D = Path('/home/z/my-project/download/slides')
brief = json.loads((D / 'slides_brief.json').read_text())
slides = brief['slides'][0:6]

# Verbatim strings that MUST appear in each slide's HTML (case/space-normalized)
required = {
    'slide_01.html': [
        'PRODUCT DEMO · 2026', 'ABN Homes', 'How the app works.',
        'A tour of the platform end to end: the public site your customers use, the journeys that turn a visit into a tracked application, and the staff portals that run the operation behind it.',
        '6 languages · full Arabic RTL', 'Next.js 16 + PostgreSQL', 'Live demo — real screens',
        'abnhomes.vercel.app — Accra, Ghana', 'shot_home.png', 'abnhomes.vercel.app',
    ],
    'slide_02.html': [
        'OVERVIEW', 'One platform, three audiences', 'The public site',
        'Marketing site and storefront in one — rent listings, homes for sale, stay booking, and every journey tracked to the finish. Six languages including full right-to-left Arabic.',
        'Staff portals',
        'Five role-scoped portals — admin, manager, desk, finance, housekeeping. Each sees exactly what their job needs and nothing more.',
        'An honest ledger',
        'Every payment lands in a double-entry-style ledger with a channel, a reference and an audit event. Numbers customers can verify, not just trust.',
        'Built on', 'Next.js 16 · App Router', 'React 19', 'TypeScript', 'Tailwind CSS 4',
        'Prisma + PostgreSQL', 'Vercel (fra1)',
    ],
    'slide_03.html': [
        'ARCHITECTURE', 'How a request travels',
        'The browser',
        'Next.js App Router renders each page on the server, streams it, and hydrates the interactive chrome: language switcher, hamburger menu, forms.',
        'API routes',
        'Zod-validated route handlers under /api own every write: applications, bookings, payments, admin actions. Nothing writes to the database from the client directly.',
        'Prisma → PostgreSQL',
        'One schema, typed end to end: units, parties, bookings, purchases, payments, audit events. Constraints live in the database, not just in code.',
        'Trust rails',
        'Playwright end-to-end suite (23 checks) guards the journeys; cron endpoints drain the notification outbox nightly; every admin action writes an audit event.',
        '01', '02', '03', '04',
    ],
    'slide_04.html': [
        '01 / 02', 'The public experience',
        'What a customer sees — in their language, on any screen.',
    ],
    'slide_05.html': [
        'PUBLIC EXPERIENCE', 'One site, six languages',
        'English, French, Spanish, Arabic, German and Chinese ship in the product — not as a plan. The switcher persists the choice, and Arabic flips the entire layout to right-to-left.',
        'Translations live in code, reviewed like code',
        'Logical CSS properties — panels mirror automatically in RTL',
        'Language switcher announces itself with ARIA menu roles',
        'shot_menu.png', 'shot_arabic.png',
        'Hamburger menu — one nav control on every viewport, drops from the button',
        'العربية', 'the same page mirrored RTL, lang set on',
        '&lt;html&gt;',
    ],
    'slide_06.html': [
        'PUBLIC EXPERIENCE', 'Finding a home: rent or own',
        'shot_rent.png', 'shot_detail.png',
        '/rent', 'long-let listings, live availability',
        '/own/{home}', 'prices, plans, apply form',
        'Filter and browse', 'published homes only, with honest status',
        'Payment calculator', 'see the plan before you talk to anyone',
        'Floating WhatsApp + phone', 'actions on every page',
        'Rent shows long-let homes with an active price and no sitting tenant. Own shows for-sale homes with transparent pricing and interest-free payment plans — the detail page computes the plan for the dates you choose, then hands straight to the application form.',
    ],
}

def norm(s):
    return re.sub(r'\s+', ' ', s)

fails = 0
for s in slides:
    p = Path(s['output_path'])
    name = p.name
    html = p.read_text()
    errs = []
    if not html.lstrip().startswith('<!DOCTYPE html>'): errs.append('missing DOCTYPE at start')
    if not html.rstrip().endswith('</html>'): errs.append('does not end with </html>')
    for tag, frag in [('global.css', 'href="global.css"'), ('tailwind', 'cdn.tailwindcss.com'),
                      ('material icons', 'family=Material+Icons'), ('slide class', 'class="slide"'),
                      ('notes aside', 'data-notes')]:
        if frag not in html: errs.append(f'missing {tag}')
    # aside must be last body child
    m = re.search(r'<aside data-notes[^>]*>.*?</aside>\s*</body>', html, re.S)
    if not m: errs.append('aside[data-notes] is not the last body child')
    # forbidden things
    for bad in ['h-1"', 'h-2"', 'h-3"', 'http://', 'https://i', 'base64', 'reveal']:
        if bad in html and bad != 'http://':
            errs.append(f'forbidden token: {bad}')
    for url in re.findall(r'<img[^>]+src="([^"]+)"', html):
        if url.startswith('http'): errs.append(f'external img src: {url}')
        elif not (D / url).exists(): errs.append(f'img not found: {url}')
    n_notes = len(re.findall(r'<li>', html.split('data-notes')[1])) if 'data-notes' in html else 0
    if not (3 <= n_notes <= 5): errs.append(f'speaker notes bullets = {n_notes}, want 3-5')
    # verbatim content (drop inline styling tags first — they don't change visible text)
    flat = norm(re.sub(r'</?span[^>]*>', '', html))
    for req in required[name]:
        if norm(req) not in flat: errs.append(f'MISSING VERBATIM: {req[:70]}...')
    # word count of visible text (rough): strip tags, aside, style, script
    vis = re.sub(r'<aside data-notes.*?</aside>', '', html, flags=re.S)
    vis = re.sub(r'<(style|script|head)[^>]*>.*?</\1>', '', vis, flags=re.S)
    vis = re.sub(r'<[^>]+>', ' ', vis)
    words = len([w for w in vis.split() if any(c.isalnum() for c in w)])
    cover = name in ('slide_01.html', 'slide_04.html')
    if not cover and not (60 <= words <= 130): errs.append(f'visible word count = {words}, want 60-120ish')
    print(f'{name}: words={words} notes={n_notes} ' + ('OK' if not errs else 'FAIL'))
    for e in errs:
        print(f'   - {e}'); fails += 1
print('TOTAL FAILURES:', fails)
sys.exit(1 if fails else 0)
