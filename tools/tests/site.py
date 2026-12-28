#!/usr/bin/env python3
"""Checks for the Detailed By Jarrad site. Needs Playwright and Google Chrome.

    python3 tools/tests/site.py            everything
    python3 tools/tests/site.py cart       one group: page, wipe, towns, reviews, cart, quote, sizes, plain

The quote group builds a copy of the site with packages switched on, so the hidden
services list and quote form stay tested while they are off.
"""
import base64, functools, http.server, io, json, pathlib, re, shutil, struct, subprocess, sys, tempfile, threading, urllib.parse, zlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
CHROME = '/usr/bin/google-chrome'
results = []


def check(name, ok, detail=''):
    results.append((name, bool(ok), str(detail)[:220]))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(folder):
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(folder)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f'http://127.0.0.1:{server.server_port}/index.html'


def fresh(browser, url, width=1440, height=900, **kw):
    ctx = browser.new_context(viewport={'width': width, 'height': height}, **kw)
    page = ctx.new_page()
    page.errors = []
    page.on('console', lambda m: page.errors.append(m.text) if m.type == 'error' and 'accounts.google' not in m.text else None)
    page.on('pageerror', lambda e: page.errors.append('pageerror: ' + str(e)))
    page.goto(url, wait_until='load')
    page.add_style_tag(content='html{scroll-behavior:auto!important}')
    return page


def sms(href):
    number, _, body = href.partition('?&body=')
    return number, urllib.parse.unquote(body)


# ------------------------------------------------------------------ groups
def group_page(b, url):
    data = json.loads((ROOT / 'data.json').read_text())
    pg = fresh(b, url)
    check('page: no script errors', not pg.errors, pg.errors)
    check('page: name is the main heading', pg.inner_text('h1').replace('\n', ' ').upper() == 'DETAILED BY JARRAD', pg.inner_text('h1'))
    check('page: one h1', pg.locator('h1').count() == 1)
    check('page: text button opens a message to Jarrad', sms(pg.get_attribute('.hero .btn-primary', 'href'))[0] == 'sms:0407530046', pg.get_attribute('.hero .btn-primary', 'href'))
    check('page: call button dials Jarrad', pg.get_attribute('.hero .btn-call', 'href') == 'tel:0407530046')
    if not data.get('services_enabled', True):
        check('page: packages stay hidden', not pg.is_visible('#services') and not pg.is_visible('#quote') and not pg.is_visible('#quote-open'))
        shown = pg.evaluate("() => { const w = document.createTreeWalker(document.querySelector('main'), 4); let t = ''; while (w.nextNode()) { const e = w.currentNode.parentElement; if (e.checkVisibility()) t += ' ' + w.currentNode.data; } return t; }")
        names = [s['name'] for s in data['services'] if s['name'] not in ('Glass Ceramic',)]
        check('page: no package names on show', not any(n.lower() in shown.lower() for n in names), [n for n in names if n.lower() in shown.lower()])
        check('page: only clothing prices on show', set(re.findall(r'\$[\d.,]+', shown)) <= {'$49.99', '$79.99', '$0.00'}, set(re.findall(r'\$[\d.,]+', shown)))
        check('page: postage is not mentioned outside the cart', not re.search(r'postage|flat rate|\$12', shown, re.I))
    for mark in ('\u2013', '\u2014', '\u2192', '\u00b7', '|', '\u2022'):
        words = pg.evaluate("() => { const w = document.createTreeWalker(document.body, 4); let t = ''; while (w.nextNode()) { const e = w.currentNode.parentElement; if (!e.closest('script,style,noscript,blockquote')) t += ' ' + w.currentNode.data; } return t; }")
        check(f'page: no "{mark}" in the wording', mark not in words)
    bad = pg.evaluate("() => [...document.querySelectorAll('a[target=_blank]')].filter(a => !/noopener/.test(a.rel)).length")
    check('page: outside links are safe', bad == 0)
    dead = pg.evaluate("() => [...document.querySelectorAll('a[href^=\"#\"]')].filter(a => a.getAttribute('href').length > 1 && !document.getElementById(a.getAttribute('href').slice(1))).map(a => a.outerHTML)")
    check('page: every inside link has a target', not dead, dead)
    unlabelled = pg.evaluate("() => [...document.querySelectorAll('button, a, input:not([type=hidden]), select, textarea')].filter(e => !(e.innerText || '').trim() && !e.getAttribute('aria-label') && !(e.labels && e.labels.length) && e.type !== 'file').map(e => e.outerHTML.slice(0, 120))")
    check('page: every control has a name', not unlabelled, unlabelled)
    ids = pg.evaluate("() => { const c = {}; document.querySelectorAll('[id]').forEach(e => c[e.id] = (c[e.id] || 0) + 1); return Object.keys(c).filter(k => c[k] > 1); }")
    check('page: ids are unique', not ids, ids)
    for link in pg.evaluate("() => [...document.querySelectorAll('.site-nav > a[href^=\"#\"]')].filter(a => a.checkVisibility()).map(a => a.getAttribute('href'))"):
        pg.click(f'.site-nav > a[href="{link}"]'); pg.wait_for_timeout(350)
        top = pg.evaluate("s => document.querySelector(s).getBoundingClientRect().top", link)
        check(f'page: menu goes to {link}', abs(top) < 4, top)
        check(f'page: menu marks {link}', pg.get_attribute(f'.site-nav > a[href="{link}"]', 'aria-current') == 'true')
    pg.goto(url, wait_until='load')
    pg.keyboard.press('Tab')
    check('page: first Tab stop is the skip link', 'skip-link' in pg.evaluate('document.activeElement.className'))
    seen = []
    for _ in range(14):
        pg.keyboard.press('Tab'); seen.append(pg.evaluate("() => { const e = document.activeElement, s = getComputedStyle(e); return [e.className || e.id || e.tagName, s.outlineStyle !== 'none' || e.matches('input')]; }"))
    check('page: focus can be seen', all(s[1] for s in seen), [s for s in seen if not s[1]])
    pg.context.close()
    pg = fresh(b, url); lost = []
    pg.on('response', lambda r: lost.append(r.url) if r.status >= 400 and '127.0.0.1' in r.url and 'favicon' not in r.url else None)
    pg.evaluate("async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } }"); pg.wait_for_timeout(500)
    broken = pg.evaluate("() => [...document.images].filter(i => i.checkVisibility() && !(i.complete && i.naturalWidth)).map(i => i.src)")
    check('page: every picture loads', not broken and not lost, broken + lost)
    check('page: every picture has a description or is marked as decoration', pg.evaluate("() => [...document.images].every(i => i.hasAttribute('alt'))"))
    weight = pg.evaluate("() => performance.getEntriesByType('resource').filter(r => r.name.includes('/img/')).reduce((s, r) => s + r.encodedBodySize, 0)")
    check('page: all pictures together stay under 900 KB', 0 < weight < 900000, weight)
    moving = pg.evaluate("() => document.getAnimations().length")
    check('page: nothing moves by itself', moving == 0, moving)
    check('page: about ten screens long at most', pg.evaluate('document.documentElement.scrollHeight / innerHeight') < 10, pg.evaluate('document.documentElement.scrollHeight / innerHeight'))
    pg.context.close()


def group_wipe(b, url):
    part = lambda pg: float(pg.evaluate("document.getElementById('wipe').style.getPropertyValue('--clean')") or 0)
    pg = fresh(b, url, 1440, 810); pg.wait_for_selector('.scene__frame canvas', state='attached', timeout=8000); check('wipe: starts dirty', part(pg) == 0)
    pg.mouse.move(150, 200); check('wipe: the cloth only shows over the ute', 'is-on' not in pg.evaluate("document.getElementById('cloth-ring').className"))
    pg.mouse.move(640, 400); pg.mouse.move(660, 400); check('wipe: the cloth follows the mouse on the ute', 'is-on' in pg.evaluate("document.getElementById('cloth-ring').className"))
    for row, y in enumerate(range(255, 600, 46)):
        xs = list(range(420, 980, 40))
        for x in (xs if row % 2 == 0 else xs[::-1]): pg.mouse.move(x, y, steps=2)
    pg.wait_for_timeout(700); check('wipe: comes clean with a mouse', pg.inner_text('#wipe-text') == 'Good as new', part(pg))
    check('wipe: no dirt left', pg.evaluate("getComputedStyle(document.querySelector('.scene__frame canvas')).opacity") == '0'); check('wipe: buttons still work over the picture', pg.evaluate("() => { const r = document.querySelector('.hero .btn-primary').getBoundingClientRect(); return document.elementFromPoint(r.x + 20, r.y + 20).closest('a') !== null; }")); check('wipe: no script errors', not pg.errors, pg.errors); pg.context.close()
    pg = fresh(b, url, 390, 844, has_touch=True, is_mobile=True); pg.wait_for_selector('.scene__frame canvas', state='attached', timeout=8000); c = pg.context.new_cdp_session(pg)
    def drag(points):
        c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': points[0][0], 'y': points[0][1]}]})
        for x, y in points[1:]: c.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y}]}); pg.wait_for_timeout(12)
        c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(100)
    drag([(40 + i * 14, 300) for i in range(23)]); check('wipe: a finger sideways wipes and does not scroll', part(pg) > .2 and pg.evaluate('scrollY') == 0, (part(pg), pg.evaluate('scrollY')))
    drag([(200, 700 - i * 16) for i in range(26)]); pg.wait_for_timeout(600); check('wipe: a finger up scrolls', pg.evaluate('scrollY') > 100, pg.evaluate('scrollY')); pg.context.close()


def group_towns(b, url):
    pg = fresh(b, url)
    towns = json.loads((ROOT / 'data.json').read_text())['suburbs']
    labels = pg.locator('[data-town]').all_inner_texts()
    check('towns: all eight listed', sorted(t.upper() for t in labels) == sorted(t.upper() for t in towns), labels)
    for t in ('Malanda', 'Millaa Millaa'):
        pg.click(f'[data-town]:has-text("{t}")')
        number, body = sms(pg.get_attribute('#town-cta', 'href'))
        check(f'towns: {t} goes into the message', number == 'sms:0407530046' and body == f"Hi Jarrad, I'd like a quote for a car detail in {t}.", body)
        check(f'towns: {t} shows on the button', pg.inner_text('#town-cta') == f'Text Jarrad from {t}', pg.inner_text('#town-cta'))
        check(f'towns: {t} carries to the message builder', pg.evaluate("document.querySelector('input[name=ask-town]:checked').value") == t)
        check(f'towns: only {t} is marked', pg.locator('[data-town][aria-pressed="true"]').count() == 1)
        gap = pg.evaluate("() => { const u = document.getElementById('map-ute').getBoundingClientRect(), b = document.querySelector('[data-town][aria-pressed=true]').getBoundingClientRect(); return [u.left - b.right, b.left - u.right, u.top - b.bottom, b.top - u.bottom]; }")
        check(f'towns: the ute parks at {t}', max(gap) < 0, gap)
    for text in ('Small car', 'Inside', 'Kuranda'):
        pg.locator('.pill').filter(has_text=re.compile(f'^{text}$')).locator('input').click()
    want = "Hi Jarrad, I'd like a quote. Small car, inside, in Kuranda."
    check('message: three taps write it', pg.inner_text('#asker-text') == want, pg.inner_text('#asker-text'))
    check('message: same words in the text', sms(pg.get_attribute('#asker-sms', 'href')) == ('sms:0407530046', want), pg.get_attribute('#asker-sms', 'href'))
    mail = urllib.parse.urlparse(pg.get_attribute('#asker-mail', 'href')); q = urllib.parse.parse_qs(mail.query)
    check('message: same words in the email', mail.path == 'detailedbyjarrad@gmail.com' and q['body'] == [want], q)
    check('message: choice goes back to the map', pg.inner_text('#town-cta') == 'Text Jarrad from Kuranda')
    pg.focus('input[name="ask-job"][value="inside"]'); pg.keyboard.press('ArrowRight')
    check('message: arrow keys work', 'outside' in pg.inner_text('#asker-text'), pg.inner_text('#asker-text'))
    check('towns: no script errors', not pg.errors, pg.errors)
    pg.context.close()


def group_reviews(b, url):
    items = json.loads((ROOT / 'reviews.json').read_text())['items']
    for w, h in ((1440, 900), (390, 844)):
        pg = fresh(b, url, w, h)
        pg.evaluate("document.querySelector('#reviews-track').scrollIntoView({block:'center'})"); pg.wait_for_timeout(700)
        check(f'reviews {w}: all {len(items)} are there, word for word', pg.locator('.review blockquote').all_text_contents() == [r['text'] for r in items])
        check(f'reviews {w}: starts at 1', pg.inner_text('#reviews-count') == f'1 of {len(items)}', pg.inner_text('#reviews-count'))
        check(f'reviews {w}: previous is off at the start', pg.is_disabled('#reviews-prev'))
        pg.click('#reviews-next'); pg.wait_for_timeout(900)
        check(f'reviews {w}: next shows the second', pg.inner_text('#reviews-count') == f'2 of {len(items)}', pg.inner_text('#reviews-count'))
        pg.evaluate("() => { const t = document.getElementById('reviews-track'); t.scrollLeft = t.scrollWidth; }"); pg.wait_for_timeout(700)
        check(f'reviews {w}: can reach the last', pg.inner_text('#reviews-count') == f'{len(items)} of {len(items)}' and pg.is_disabled('#reviews-next'), pg.inner_text('#reviews-count'))
        cut = pg.evaluate("() => [...document.querySelectorAll('.review')].filter(e => e.scrollWidth > e.clientWidth + 1).length")
        check(f'reviews {w}: nothing is cut off', cut == 0, cut)
        pg.context.close()


def group_cart(b, url):
    for w, h in ((1440, 900), (390, 844)):
        pg = fresh(b, url, w, h); n = f'cart {w}: '
        check(n + 'hidden while empty', not pg.is_visible('#cart-fab'))
        tee = pg.locator('[data-product="tee"]'); hoodie = pg.locator('[data-product="hoodie"]')
        tee.locator('.product__add').click(); check(n + 'asks for a size first', 'size' in tee.locator('.product__msg').inner_text().lower())
        tee.locator('input[value="L"]').check(force=True); tee.locator('.product__add').click()
        check(n + 'adds one', pg.inner_text('#cart-fab') == 'Cart (1)', pg.inner_text('#cart-fab'))
        pg.click('#cart-fab'); check(n + 'opens', pg.evaluate("document.getElementById('cart').open"))
        check(n + 'names the item and size', 'Detailed By Jarrad Tee (L)' in pg.inner_text('#cart-items'), pg.inner_text('#cart-items'))
        check(n + 'pickup is free', pg.inner_text('#cart-total') == '$49.99', pg.inner_text('#cart-total'))
        pg.check('input[name="cart-delivery"][value="post"]')
        check(n + 'postage is $12 under $100', pg.inner_text('#cart-post') == '$12.00' and pg.inner_text('#cart-total') == '$61.99', pg.inner_text('#cart-total'))
        number, body = sms(pg.get_attribute('#cart-sms', 'href'))
        check(n + 'text order is complete', number == 'sms:0407530046' and '1 x Detailed By Jarrad Tee (L) $49.99' in body and 'Total: $61.99' in body and 'Post to:' in body, body)
        check(n + 'email order goes to Jarrad', pg.get_attribute('#cart-email', 'href').startswith('mailto:detailedbyjarrad@gmail.com?subject=Clothing%20order'))
        pg.click('#cart [data-close]'); hoodie.locator('.sizes').evaluate("e => e.scrollIntoView({block: 'center'})"); hoodie.locator('input[value="XXL"]').check(force=True); hoodie.locator('.product__add').click(); pg.click('#cart-fab')
        check(n + 'postage is free over $100', pg.inner_text('#cart-post') == 'Free postage' and pg.inner_text('#cart-total') == '$129.98', pg.inner_text('#cart-total'))
        pg.click('button[aria-label="One more Detailed By Jarrad Tee (L)"]'); check(n + 'quantity goes up', pg.inner_text('#cart-sub') == '$179.97', pg.inner_text('#cart-sub'))
        pg.click('button[aria-label="Remove Detailed By Jarrad Hoodie (XXL) from cart"]'); check(n + 'remove works', pg.inner_text('#cart-sub') == '$99.98', pg.inner_text('#cart-sub'))
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100); check(n + 'Escape closes it and frees the page', not pg.evaluate("document.getElementById('cart').open") and not pg.evaluate("document.documentElement.classList.contains('is-locked')"))
        pg.reload(); check(n + 'remembers after a reload', pg.inner_text('#cart-fab') == 'Cart (2)', pg.inner_text('#cart-fab'))
        check(n + 'no script errors', not pg.errors, pg.errors); pg.context.close()


def png(w=2400, h=1800):
    raw = b''.join(b'\0' + bytes([200, 30, 30]) * w for _ in range(h))
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 1)) + chunk(b'IEND', b'')


def group_quote(b, _):
    tmp = pathlib.Path(tempfile.mkdtemp()); copy = tmp / 'site'
    shutil.copytree(ROOT, copy, ignore=shutil.ignore_patterns('.git', 'tools', '__pycache__'))
    d = json.loads((copy / 'data.json').read_text()); d['services_enabled'] = True; (copy / 'data.json').write_text(json.dumps(d))
    subprocess.run([sys.executable, 'build.py'], cwd=copy, check=True, capture_output=True)
    server, url = serve(copy)
    for w, h in ((1440, 900), (390, 844)):
        pg = fresh(b, url, w, h); n = f'quote {w}: '
        check(n + 'services show when switched on', pg.is_visible('#services') and pg.is_visible('#quote'))
        check(n + 'hero button is an estimate again', pg.inner_text('.hero .btn-primary') == 'Get an estimate')
        check(n + 'no sideways scroll', pg.evaluate('document.documentElement.scrollWidth - innerWidth') <= 0)
        pg.click('[data-service="full"]'); check(n + 'pick marks the button', pg.get_attribute('[data-service="full"]', 'aria-pressed') == 'true' and pg.inner_text('#quote-count') == 'Quote (1)')
        pg.click('[data-service="glass"]'); pg.click('#quote-open'); check(n + 'list opens with both', pg.locator('#ql-items li').count() == 2)
        pg.locator('#ql-items .chip-remove').last.click(); pg.click('#ql-go'); pg.wait_for_timeout(300)
        check(n + 'goes to the form', abs(pg.evaluate("document.getElementById('quote').getBoundingClientRect().top")) < 6)
        pg.click('#quote-form button[type=submit]'); check(n + 'stops an empty form at the car', pg.evaluate('document.activeElement.id') == 'f-car')
        size = d['vehicle_types'][2]; pg.select_option('#f-vehicle', size['id']); full = [s for s in d['services'] if s['id'] == 'full'][0]
        want = f"${full['prices'][size['id']]:,}" if full.get('prices') else 'To be confirmed'
        check(n + 'estimate matches the price list', pg.inner_text('#est-figure').upper() == want.upper(), pg.inner_text('#est-figure'))
        pg.select_option('#f-dirt', 'heavy'); check(n + 'heavy jobs are quoted from photos', 'photos' in pg.inner_text('#est-figure').lower()); pg.select_option('#f-dirt', 'normal')
        pg.set_input_files('#f-photos', [{'name': f'p{i}.png', 'mimeType': 'image/png', 'buffer': png()} for i in range(2)]); pg.wait_for_selector('#photos li:nth-child(2)', timeout=20000)
        check(n + 'photos are shown', pg.locator('#photos img').count() == 2)
        for k, v in {'#f-car': 'Toyota Hilux 2020', '#f-name': 'Test Person', '#f-mobile': '0400 000 000', '#f-suburb': 'Malanda', '#f-email': 'test@example.com', '#f-message': 'Dog hair\nin the back'}.items(): pg.fill(k, v)
        check(n + 'steps tick off', pg.locator('#steps [data-done="true"]').count() == 4)
        got = {}
        def catch(route):
            got['type'] = route.request.headers.get('content-type', ''); got['body'] = route.request.post_data_buffer or b''; got['url'] = route.request.url; route.fulfill(status=200, content_type='text/html', body='ok')
        pg.route('https://formsubmit.co/**', catch); pg.click('#quote-form button[type=submit]'); pg.wait_for_url('https://formsubmit.co/**', timeout=15000)
        mark = got['type'].split('boundary=')[1].encode(); parts = []
        for part in got['body'].split(b'--' + mark)[1:-1]:
            head, _, val = part.strip(b'\r\n').partition(b'\r\n\r\n'); name = re.search(rb'name="([^"]*)"', head).group(1).decode(); parts.append((name, head, val))
        names = [p[0] for p in parts]; vals = {p[0]: p[2] for p in parts}
        check(n + 'goes to Jarrad', got['url'].endswith('/detailedbyjarrad@gmail.com'))
        rows = [x for x in names if not x.startswith('_')]
        check(n + 'email rows are in order', rows[:10] == ['Name', 'Mobile', 'Email', 'Suburb or postcode', 'Car', 'Vehicle size', 'Condition', 'Services', 'Estimate', 'Notes from customer'], rows)
        check(n + 'subject names the customer', vals['_subject'].decode() == 'Quote request: Test Person, Malanda', vals['_subject'])
        check(n + 'no blank rows', all(v.strip() for k, v in vals.items() if not k.startswith('_')), [k for k, v in vals.items() if not v.strip()])
        jpg = [p for p in parts if p[0].startswith('Photo ')]
        check(n + 'photos go as resized JPEGs', len(jpg) == 2 and all(p[2][:2] == b'\xff\xd8' and len(p[2]) < 900000 for p in jpg), [len(p[2]) for p in jpg])
        pg.context.close()
        pg = fresh(b, url + '?sent=1#quote', w, h); check(n + 'thank you shows on return', 'Request sent' in pg.inner_text('#form-status')); check(n + 'no script errors', not pg.errors, pg.errors); pg.context.close()
    server.shutdown(); shutil.rmtree(tmp)


def group_sizes(b, url):
    for w, h in ((320, 568), (360, 640), (375, 667), (390, 844), (430, 932), (600, 960), (768, 1024), (820, 1180), (844, 390), (932, 430), (1024, 768), (1024, 1366), (1180, 820), (1280, 720), (1366, 768), (1440, 900), (1920, 1080), (2560, 1440)):
        pg = fresh(b, url, w, h)
        n = f'{w}x{h}: '
        check(n + 'no sideways scroll', pg.evaluate('document.documentElement.scrollWidth - innerWidth') <= 0, pg.evaluate('document.documentElement.scrollWidth'))
        over = pg.evaluate("""() => { const out = [], W = innerWidth; document.querySelectorAll('main *, footer *, header *').forEach(e => { if (!e.checkVisibility() || e.closest('.reviews__track, .scene, .visually-hidden, svg')) return; const r = e.getBoundingClientRect(); if (r.width && (r.right > W + 1.5 || r.left < -1.5) && !e.closest('[aria-hidden=true]')) out.push((e.className || e.tagName) + ' ' + Math.round(r.left) + ' ' + Math.round(r.right)); }); return out.slice(0, 5); }""")
        check(n + 'nothing runs off the edge', not over, over)
        hero = pg.evaluate("""() => { const v = s => document.querySelector(s).getBoundingClientRect(), H = innerHeight; return { name: [v('.nameplate').left, v('.nameplate').right, v('.nameplate').bottom], btn: v('.hero .btn-primary').bottom, call: v('.hero .btn-call').bottom, head: v('.site-head').bottom, top: Math.min(v('.nameplate').top, v('.hero__say').top), H }; }""")
        check(n + 'name and both buttons are on the first screen', hero['btn'] <= hero['H'] + 1 and hero['call'] <= hero['H'] + 1 and hero['name'][2] <= hero['H'] + 1, hero)
        check(n + 'hero words clear the menu', hero['top'] >= hero['head'] - 2, hero)
        names = pg.evaluate("""() => { const r = [...document.querySelectorAll('.town span')].map(e => [e.innerText, e.getBoundingClientRect()]), bad = []; r.forEach((a, i) => r.slice(i + 1).forEach(b => { if (a[1].left < b[1].right && b[1].left < a[1].right && a[1].top < b[1].bottom && b[1].top < a[1].bottom) bad.push(a[0] + ' / ' + b[0]); })); return bad; }""")
        check(n + 'town names do not collide', not names, names)
        small = pg.evaluate("""() => [...document.querySelectorAll('main a, main button, .site-head a, footer a')].filter(e => { if (!e.checkVisibility() || e.closest('p') && !e.closest('.hero__alt') || e.closest('.skip-link')) return false; const r = e.getBoundingClientRect(); return r.width && (r.height < 43.5 || r.width < 40); }).map(e => (e.className || e.innerText).slice(0, 30) + ' ' + Math.round(e.getBoundingClientRect().height))""")
        check(n + 'touch targets are big enough', not small, small[:5])
        pg.context.close()


def group_plain(b, url):
    ctx = b.new_context(viewport={'width': 1280, 'height': 800}, java_script_enabled=False); pg = ctx.new_page(); pg.goto(url, wait_until='load')
    text = pg.content()
    check('no script: reviews, towns and contact are in the page', all(t in text for t in ('Jarrod exhibited remarkable', 'Millaa Millaa', 'detailedbyjarrad', 'tel:0407530046')))
    check('no script: hero picture is there', 'hero-wide-dirty.webp' in text)
    ctx.close()
    ctx = b.new_context(viewport={'width': 1280, 'height': 800}, reduced_motion='reduce'); pg = ctx.new_page(); pg.goto(url, wait_until='load'); pg.wait_for_timeout(500)
    check('less motion: transitions are off', pg.evaluate("getComputedStyle(document.querySelector('.btn')).transitionDuration") in ('0s', ''), pg.evaluate("getComputedStyle(document.querySelector('.btn')).transitionDuration"))
    ctx.close()


GROUPS = {'page': group_page, 'wipe': group_wipe, 'towns': group_towns, 'reviews': group_reviews, 'cart': group_cart, 'quote': group_quote, 'sizes': group_sizes, 'plain': group_plain}

if __name__ == '__main__':
    pick = sys.argv[1:] or list(GROUPS); server, url = serve(ROOT)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run'])
        for g in pick:
            before = len(results)
            try: GROUPS[g](browser, url)
            except Exception as error: check(f'{g}: ran to the end', False, repr(error)[:600])
            mine = results[before:]; print(f'{g}: {sum(r[1] for r in mine)} of {len(mine)} pass', flush=True)
            for name, ok, detail in mine:
                if not ok: print('  FAIL', name, '|', detail, flush=True)
        browser.close()
    sys.exit(0 if all(r[1] for r in results) else 1)
