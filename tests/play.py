"""Plays the chapter from the first page to the last, in a browser that draws on the processor.
Usage: python tests/play.py [careful|careless|touch] ; QA_DIR=folder keeps a picture of each scene."""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(('localhost', 0), functools.partial(Quiet, directory='.')); threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://localhost:{server.server_port}/'
PLAIN = str.maketrans('ăâîșț', 'aaist')
def play(browser, way):
    touch = way == 'touch'; page = browser.new_page(viewport={'width': 844, 'height': 390} if touch else {'width': 1366, 'height': 768}, has_touch=touch); page.set_default_timeout(12000); wrong = []
    page.on('pageerror', lambda e: wrong.append(str(e))); page.on('console', lambda m: wrong.append(m.text) if m.type == 'error' else None); page.on('request', lambda r: wrong.append('outside: ' + r.url) if not r.url.startswith((URL, 'data:', 'blob:')) else None)
    page.goto(URL); ev = page.evaluate; seen = []; key = page.keyboard
    def press(selector): page.locator(selector).first.tap() if touch else page.locator(selector).first.click()
    press('#panel button.main'); page.get_by_text('Da', exact=True).click(); page.wait_for_function("window.run()?.scene === 'home'"); ev('game.rate = 5')
    held = None; hiding = False; still = 0
    def let_go():
        nonlocal held, hiding
        if touch: page.mouse.up()
        elif held: key.up(held)
        if hiding and not touch: key.up(' ')
        held = None; hiding = False
    for turn in range(6000):
        s = ev("""() => { const q = s => document.querySelector(s), v = s => q(s) && !q(s).hidden, g = game.scene || {}, w = g.wall; return { scene: run()?.scene, next: v('#next'), choice: v('#choices'), panel: q('#panel').hidden ? '' : q('#panel').className, act: v('#act'), hide: v('#hide'), x: g.x, mode: g.mode, locked: g.locked, writing: g.writing, letter: g.writing && w ? w.next : g.page?.next, any: !!g.any, target: !!g.target, spots: (g.spots || []).filter(o => !o.done).map(o => o.x), man: (g.people || []).some(p => p.here) } }""")
        if s['scene'] not in seen: seen.append(s['scene']); print(way, s['scene'], flush=True)
        if os.getenv('QA_DIR') and turn % 25 == 0: page.screenshot(path=f"{os.environ['QA_DIR']}/{way}-{turn:04d}-{s['scene']}.png")
        if s['panel'] == 'end': break
        if s['panel'] == 'low': press('.row:nth-child(2) button:nth-of-type(3)'); press('#panel button.main')
        elif s['panel'] == 'cover': press('#panel .buttons button:nth-child(2)')
        elif s['choice']: let_go(); press('.choice:not(:disabled)' if way != 'careful' else '.choice:last-child')
        elif s['next']: let_go(); page.wait_for_timeout(120); press('#next') if touch else key.press('Enter')
        elif s['hide'] and way != 'careless' and s['mode'] != 'x' and (s['man'] or s['writing'] or s['scene'] == 'square'):
            if not hiding: let_go(); hiding = True; (page.locator('#hide').dispatch_event('pointerdown') if touch else key.down(' '))
        elif hiding: let_go()
        elif s['act'] and s['scene'] == 'square' and s['man']: let_go(); hiding = True; key.down(' '); page.wait_for_timeout(2500)   # refused while he stands there
        elif s['act']: let_go(); press('#act') if touch else key.press('e')
        elif s['letter']:
            if touch: page.mouse.move(420, 250); page.mouse.down(); page.wait_for_timeout(130); page.mouse.up()
            else:
                if way == 'careless' and turn % 9 == 0: key.press('q')
                key.press(s['letter'].lower().translate(PLAIN)); page.wait_for_timeout(35)
        elif s['any']: page.mouse.click(400, 200) if touch else key.press('m')
        elif s['x'] is not None and not s['locked'] and not s['writing']:
            goal = min([x for x in s['spots']], default=99) if way != 'careless' or s['man'] else max(s['spots'], default=99)
            want = 'ArrowRight' if goal > s['x'] else 'ArrowLeft'
            if held != want:
                let_go(); held = want
                if touch: page.mouse.move(820 if want == 'ArrowRight' else 20, 200); page.mouse.down()
                else: key.down(want)
        page.wait_for_timeout(25)
    else: raise SystemExit(f'{way}: stuck in {s}')
    r = ev('run()'); assert seen == ['home', 'fence', 'school', 'square', 'dawn', 'morning', 'class', 'end'], seen
    assert all(r['walls'][w]['count'] for w in ('fence', 'school', 'square')) and r['before'] == 'yes' and r['after'] == 'no', r
    marks = [f['what'] for f in r['file']]; by = [f['detail']['by'] for f in r['file'] if f['what'] == 'seen']
    if way == 'careless': assert {'car', 'guard'} <= set(by), by
    else: assert 'car' not in by and 'guard' not in by, by
    assert not wrong, wrong
    page.reload(); page.wait_for_selector('#panel.cover'); print(way, 'ok, fear', r['fear'], 'marks', len(marks)); page.close()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--disable-gpu', '--mute-audio'])
    for way in sys.argv[1:] or ['careful', 'careless', 'touch']: play(b, way)
    b.close()
