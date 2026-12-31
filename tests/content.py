"""Checks that need no browser: sources, texts, files, and the things that must never appear in the game."""
import json, re, sys
from pathlib import Path
bad = []
def check(ok, what):
    if not ok: bad.append(what)
def load(lang): return [json.loads(Path(f'content/{lang}/{n}.json').read_text()) for n in ('creta', 'story', 'facts')]
def shape(x): return {k: shape(v) for k, v in x.items()} if isinstance(x, dict) else [shape(v) for v in x] if isinstance(x, list) else type(x).__name__
(walls, story, facts), english = load('ro'), load('en'); text = walls | story
for name, a, b in zip(('creta', 'story', 'facts'), (walls, story, facts), english): check(shape(a) == shape(b), f'the two languages differ in {name}')
def strings(x):
    if isinstance(x, str): yield x
    elif isinstance(x, dict):
        for v in x.values(): yield from strings(v)
    elif isinstance(x, list):
        for v in x: yield from strings(v)
sources = json.loads(Path('tests/sources.json').read_text())       # kept out of the game, in the same order as the facts
for name, said in [*((n, c['facts']) for n, c in facts.items()), ('oameni', text['last']['people'])]:
    known = sources.get(name, []); check(len(known) == len(said), f'facts without a source in {name}')
    for f in known: check(f.get('source') and f.get('url', '').startswith('https://'), f'incomplete source in {name}: {f}')
everything = list(strings(text)) + list(strings(facts)); translated = list(strings(english))
for s in translated:
    check(not re.search(r'cigar|smok|alcohol|\bwine\b|\bbeer\b|vodka|brandy|drunk', s, re.I), f'forbidden: {s}')
    check('—' not in s or s.startswith('— '), f'dash inside a sentence: {s}'); check('„' not in s, f'Romanian quotes: {s}')
for ro, en in zip(everything, translated): check(not ro or en or ro.startswith('Pe atunci se scria'), f'not translated: {ro}')
for s in everything:
    check(not re.search(r'țigar|tigar|fumat|fumea|scrumier|alcool|vodc|țuic|\bvin\b|\bbere\b|coniac', s, re.I), f'forbidden: {s}')
    check(not re.search('[şţŞŢ]', s), f'cedilla instead of comma: {s}')
    check('—' not in s or s.startswith('— '), f'dash inside a sentence: {s}')
for s in [s for t in (text, english[0] | english[1]) for s in strings({k: v for k, v in t.items() if k not in ('start', 'file', 'last', 'credits')})]: check(len(s) <= 105, f'longer than two lines: {s}')
def speakers(x):
    if isinstance(x, list) and len(x) == 2 and all(isinstance(v, str) for v in x): yield x[0]
    elif isinstance(x, (list, dict)):
        for v in (x.values() if isinstance(x, dict) else x): yield from speakers(v)
for t in (text, english[0] | english[1]):
    names = {c['name'] for c in t['cast'].values()}
    for key, part in t.items():
        for name in speakers({k: v for k, v in part.items() if k in ('talk', 'answers', 'given', 'nib', 'quiet', 'answer', 'who', 'order', 'all', 'ana', 'plea', 'signed', 'blank', 'story', 'door', 'father', 'whispers', 'roll', 'mine', 'home', 'ask', 'men', 'law', 'dictate', 'none', 'named', 'radu') and not all(isinstance(s, str) for s in v)} if isinstance(part, dict) else []): check(not name or name in names, f'{key}: {name} is not in the cast')
code = {p: p.read_text() for p in Path('js').rglob('*.js')}; joined = '\n'.join(code.values())
for p, s in code.items():
    for u in re.findall(r'https?://[^\'"` ]+', s): bad.append(f'{p}: address outside the project: {u}')
for name in re.findall(r"audio\.(?:play|loop)\('(\w+)'", joined): check(Path(f'assets/audio/{name}.mp3').exists(), f'missing sound {name}')
for name, n in re.findall(r"audio\.pick\('(\w+)', (\d)\)", joined):
    for i in range(int(n)): check(Path(f'assets/audio/{name}{i + 1}.mp3').exists(), f'missing sound {name}{i + 1}')
credits = Path('assets/audio/CREDITS.md').read_text()
for p in Path('assets/audio').glob('*.mp3'): check(f'`{p.name}`' in credits, f'no credit for {p.name}')
pictures = re.search(r'const PICTURES = (\{.*?\});', code[Path('js/main.js')], re.S)[1]
for name in re.findall(r"'(\w+)'", pictures): check(Path(f'assets/img/{name}.webp').exists(), f'missing picture {name}')
for name in re.findall(r"(?:enter|layer)\('(\w+)'", joined): check(Path(f'assets/img/{name}.webp').exists(), f'missing picture {name}')
for name in re.findall(r"photo: '(\w+)'", joined): check(Path(f'assets/img/photo_{name}.webp').exists(), f'missing photograph {name}')
for names in re.findall(r'audio\.ready\(\[([^\]]+)\]', joined):
    for name in re.findall(r"'(\w+)'", names): check(Path(f'assets/audio/{name}.mp3').exists(), f'missing sound {name}')
size = sum(p.stat().st_size for p in Path('assets').rglob('*') if p.is_file()) / 1e6; check(size < 20, f'assets weigh {size:.1f} MB')
print('\n'.join(bad) or f'content ok: {len(everything)} texts in two languages, assets {size:.1f} MB'); sys.exit(bool(bad))
