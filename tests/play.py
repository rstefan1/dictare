"""Plays the game in a browser that draws on the processor. Each part takes about a minute.
Usage: python tests/play.py <careful|careless|middle|touch> [part ...] ; QA_DIR=folder keeps pictures of the scenes, GAME_LANG=en plays in English."""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(('localhost', 0), functools.partial(Quiet, directory='.')); threading.Thread(target=server.serve_forever, daemon=True).start()
LANG = os.getenv('GAME_LANG', 'ro'); URL = f'http://localhost:{server.server_port}/'
PLAIN = str.maketrans('ăâîșț', 'aaist')
ORDER = 'opening dictation yard card1 vote card2 queue bread article letter office card3 radio search supper card4 empty man nothing card5 home fence school square dawn morning class card6 lift coat question meeting desk card7 file last end'.split()
PARTS = {'1': ('cover', 'card2'), '2': ('queue', 'card3'), '3': ('radio', 'card5'), '4': ('home', 'card6'), '5': ('lift', 'card7'), '6': ('file', 'end')}
STATE = """() => { const q = s => document.querySelector(s), v = s => q(s) && !q(s).hidden, g = game.scene || {}, w = g.wall; return { scene: run()?.scene, next: v('#next'), choice: v('#choices'), panel: q('#panel').hidden ? '' : q('#panel').className, act: v('#act'), hide: v('#hide'), x: g.x, mode: g.mode, locked: g.locked, writing: g.writing, letter: g.writing && w ? w.next : g.page?.next, any: !!g.any, street: !!g.spots, spots: (g.spots || []).filter(o => !o.done).map(o => o.x), man: (g.people || []).some(p => p.here), aim: g.aim ? g.aim() : null, busy: v('#next') || v('#choices') } }"""
QUIET = """() => { let last = performance.now(), quiet = 0, name = null, old = null; window.gaps = {}; const look = () => { const now = performance.now(), here = run()?.scene, shown = ['#caption', '#next', '#choices', '#act', '#hide', '#panel', '#strip'].some(s => !document.querySelector(s).hidden) || document.querySelector('#whispers').children.length || game.scene?.page?.now || game.scene?.any || game.scene?.chalking || (game.scene?.spots && !game.scene.locked) || game.scene?.tiles?.length !== window.tiles; window.tiles = game.scene?.tiles?.length; if (here !== name) { name = here; old = game.scene; } quiet = shown ? 0 : quiet + (now - last) / 1000 * (game.scene === old ? 1 : game.rate); last = now; if (quiet > (gaps[here] || 0)) gaps[here] = Math.round(quiet * 10) / 10; requestAnimationFrame(look); }; look(); }"""       # seconds of play in which nothing is written and nothing can be pressed; the loading of the next scene is not hurried by game.rate, so it counts as it is
def play(browser, way, part):
    first, final = PARTS[part]; touch = way == 'touch'; page = browser.new_page(viewport={'width': 844, 'height': 390} if touch else {'width': 1366, 'height': 768}, has_touch=touch); page.set_default_timeout(12000); wrong = []
    page.on('pageerror', lambda e: wrong.append(str(e))); page.on('console', lambda m: wrong.append(m.text) if m.type == 'error' else None); page.on('request', lambda r: wrong.append('outside: ' + r.url) if not r.url.startswith((URL, 'data:', 'blob:')) else None)
    page.goto(f'{URL}?lang={LANG}' + ('' if first == 'cover' else f'&scene={first}')); ev = page.evaluate; seen = []; key = page.keyboard
    def press(selector): page.locator(selector).first.tap() if touch else page.locator(selector).first.click()
    if first == 'cover':
        page.wait_for_selector('#panel button.main')
        if page.locator('.gate').count(): press('.gate'); page.wait_for_selector('.gate', state='detached')
        press('#panel button.main'); page.locator('#panel .buttons button').first.click(); first = 'opening'
    page.wait_for_function(f"window.run?.()?.scene === '{first}'"); ev(QUIET); ev('game.rate = 5')
    held = None; hiding = False; chosen = 0
    def let_go():
        nonlocal held, hiding
        if touch: page.mouse.up()
        elif held: key.up(held)
        if hiding and touch: page.locator('#hide').dispatch_event('pointerup')
        if hiding and not touch: key.up(' ')
        held = None; hiding = False
    def steer(want):
        nonlocal held
        if held == want: return
        let_go(); held = want
        if not want: return
        if touch: page.mouse.move(820 if want == 'ArrowRight' else 20, 200); page.mouse.down()
        else: key.down(want)
    for turn in range(7000):
        if wrong: raise SystemExit(f'{way} {part}: {seen[-1:]} {wrong}')
        s = ev(STATE)
        if s['scene'] not in seen: let_go(); seen.append(s['scene']); print(way, s['scene'], flush=True)
        if os.getenv('QA_DIR') and turn % 25 == 0: page.screenshot(path=f"{os.environ['QA_DIR']}/{part}-{way}-{turn:04d}-{s['scene']}.png")
        if s['scene'] == final and s['panel']: break
        if s['panel'] == 'low': press('.row:nth-child(2) button:nth-of-type(3)'); press('#panel button.main')
        elif s['panel'] == 'cover': press('#panel .buttons button:nth-child(2)')
        elif s['panel'] == 'write': page.locator('#free').fill('Vreau să fie cald și să pot spune ce gândesc.'); page.wait_for_timeout(200); press('#panel button.main')
        elif s['panel']:
            if page.locator('#panel button.main').is_visible(): press('#panel button.main')
        elif s['choice']:
            let_go(); n = page.locator('.choice:not(:disabled)').count(); chosen += 1; at = chosen % n if s['scene'] == 'vote' and n == 3 else {'careful': n - 1, 'middle': n // 2}.get(way, 0); option = page.locator('.choice:not(:disabled)').nth(at); option.tap() if touch else option.click()
        elif s['next']: let_go(); page.wait_for_timeout(90); press('#next') if touch else key.press('Enter')
        elif s['hide'] and way != 'careless' and s['mode'] != 'x' and (s['man'] or s['writing'] or s['scene'] == 'square'):
            if not hiding: let_go(); hiding = True; (page.locator('#hide').dispatch_event('pointerdown') if touch else key.down(' '))
        elif hiding: let_go()
        elif s['aim']: steer('ArrowRight' if s['aim'] > 0 else 'ArrowLeft')
        elif s['act'] and s['scene'] == 'square' and s['man']: let_go(); hiding = True; key.down(' '); page.wait_for_timeout(2500)   # refused while he stands there
        elif s['act']:
            let_go()
            if s['scene'] == 'queue' and way == 'careless' and turn % 3: page.wait_for_timeout(250); continue
            if s['scene'] == 'search':
                if touch: page.touchscreen.tap(*[(470, 200), (497, 246), (713, 236)][turn % 3]); page.wait_for_timeout(120); continue
                key.press('ArrowRight')
            press('#act') if touch else key.press('e')
        elif s['letter']:
            if touch: page.mouse.move(420, 250); page.mouse.down(); page.wait_for_timeout(130); page.mouse.up()
            else:
                if way == 'careless' and turn % 9 == 0: key.press('q')
                key.press(s['letter'].lower().translate(PLAIN)); page.wait_for_timeout(35)
        elif s['any'] and s['scene'] != 'search': page.mouse.click(400, 200) if touch else key.press('m')
        elif s['street'] and not s['locked'] and not s['writing']:
            goal = min([x for x in s['spots']], default=99) if way != 'careless' or s['man'] else max(s['spots'], default=99)
            steer('ArrowRight' if goal > s['x'] else 'ArrowLeft')
        elif held: let_go()
        page.wait_for_timeout(25)
    else: raise SystemExit(f'{way}: stuck in {s}')
    r = ev('run()'); assert seen == ORDER[ORDER.index(first):ORDER.index(final) + 1], seen; by = [f['detail']['by'] for f in r['file'] if f['what'] == 'seen']
    if part == '4':
        assert all(r['walls'][w]['count'] for w in ('fence', 'school', 'square')), r
        if way == 'careless': assert {'car', 'guard'} <= set(by), by
        elif way != 'middle': assert 'car' not in by and 'guard' not in by, by
    if part == '6': assert r['before'] == 'yes' and r['after'] == 'no' and 'cald' not in str(r), r
    assert not wrong, wrong; assert ev('document.documentElement.lang') == LANG
    long = {k: v for k, v in ev('gaps').items() if v > 5}; print(way, part, 'longest silences', sorted(ev('gaps').items(), key=lambda g: -g[1])[:6]); assert not long, f'nothing happens on the screen: {long}'
    page.goto(URL); page.wait_for_selector('#panel.cover'); print(way, part, 'ok, fear', r['fear'], r['pick']); page.close()
def upright(browser):
    """A phone held upright shows only the request to turn it; the game waits, and goes on when it is turned."""
    context = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True); page = context.new_page(); wrong = []; page.on('pageerror', lambda e: wrong.append(str(e)))
    for lang in ('ro', 'en'):
        page.set_viewport_size({'width': 390, 'height': 844}); page.goto(f'{URL}?scene=fence&lang={lang}'); page.wait_for_function('window.game?.scene?.spots?.length')
        clock = lambda: (page.wait_for_timeout(600), page.evaluate('game.scene.time'))[1]
        over = "() => [[5, 5], [195, 420], [385, 839]].every(([x, y]) => document.elementFromPoint(x, y).id === 'rotate')"
        assert page.evaluate(over) and page.locator('#rotate').inner_text(), 'the game is not covered'; at = clock(); page.touchscreen.tap(195, 420); assert clock() == at, 'the game goes on behind the cover'
        page.set_viewport_size({'width': 844, 'height': 390}); page.wait_for_selector('#rotate', state='hidden'); assert clock() > at, 'the game does not go on'
        page.locator('#gear').tap(); page.wait_for_selector('#menu', state='visible'); page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_selector('#menu', state='hidden'); assert page.locator('#rotate').is_visible()
        if os.getenv('QA_DIR'): page.screenshot(path=f"{os.environ['QA_DIR']}/upright-{lang}.png")
        page.set_viewport_size({'width': 844, 'height': 390}); page.wait_for_selector('#menu', state='visible'); page.locator('#menu .main').tap(); at = page.evaluate('game.scene.time'); assert clock() > at
    page.set_viewport_size({'width': 390, 'height': 844}); page.goto(URL); page.wait_for_function("document.documentElement.classList.contains('upright')"); page.wait_for_timeout(800); page.touchscreen.tap(195, 420); page.set_viewport_size({'width': 844, 'height': 390}); page.wait_for_selector('.gate'); assert not wrong, wrong; context.close()
    page = browser.new_page(viewport={'width': 390, 'height': 844}); page.goto(URL); page.wait_for_selector('#panel button'); assert not page.evaluate('game.upright'), 'a narrow window on a computer is not a phone'; page.close(); print('held upright ok')
with sync_playwright() as p:
    b = p.chromium.launch(args=['--disable-gpu', '--mute-audio'])
    if sys.argv[1:2] in ([], ['touch']): upright(b)
    for way in sys.argv[1:2] or ['careful', 'careless', 'middle', 'touch']:
        for part in sys.argv[2:] or PARTS: play(b, way, part)
    b.close()
