"""Makes the game's fonts, pictures and sounds. Run: python3 scripts/make-assets.py
Needs: pip install fonttools brotli pillow"""
import math, random, struct, wave
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'game' / 'assets'
IMG = OUT / 'images'
IMG.mkdir(parents=True, exist_ok=True)
S = 4  # draw big, then shrink, for smooth edges

INK, PIP, YELLOW, BLUE, RED, WHITE = '#1c1718', '#fff4d6', '#ffb81c', '#143f8f', '#c42414', '#ffffff'

for name, weight, width in (('heavy', 800, 115), ('text', 600, 100)):
    font = TTFont(ROOT / 'web/fonts/archivo.woff2')
    font.flavor = None
    instantiateVariableFont(font, {'wght': weight, 'wdth': width}).save(OUT / f'{name}.ttf')

def canvas(w, h):
    im = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)

def save(im, name):
    im.resize((im.width // S, im.height // S), Image.LANCZOS).save(IMG / f'{name}.png')

SPOTS = {1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]}

def domino(name, w, h, top, bottom, face='#2b2324', side='#0c0809', pip=PIP):
    im, d = canvas(w, h)
    r = max(2, w * 0.13) * S
    d.rounded_rectangle((0, 0, w * S - 1, h * S - 1), r, fill=side)
    d.rounded_rectangle((0, 0, (w * 0.92) * S, h * S - 1), r, fill=face)
    fw = w * 0.92
    d.rectangle((fw * .12 * S, (h / 2 - .7) * S, fw * .88 * S, (h / 2 + .7) * S), fill=side)
    for count, y0 in ((top, 0), (bottom, h / 2)):
        for i in SPOTS[count]:
            x, y = fw * (.24 + .26 * (i % 3)), y0 + h / 2 * (.24 + .26 * (i // 3))
            q = max(1.15, w * .088)
            d.ellipse(((x - q) * S, (y - q) * S, (x + q) * S, (y + q) * S), fill=pip)
    save(im, name)

for i, (a, b) in enumerate([(6, 5), (3, 4), (2, 6), (5, 1), (4, 4), (1, 3)], 1):
    domino(f'domino{i}', 13, 48, a, b)
domino('last', 17, 60, 6, 6, face=RED, side='#7d150b')

im, d = canvas(64, 64); d.rounded_rectangle((0, 0, 64 * S - 1, 64 * S - 1), 10 * S, fill=WHITE); save(im, 'panel')
im, d = canvas(16, 16); d.rectangle((0, 0, 16 * S, 16 * S), fill=WHITE); save(im, 'square')

def star(name, colour):
    im, d = canvas(72, 72)
    pts = []
    for i in range(10):
        r = (34 if i % 2 == 0 else 15) * S
        a = -math.pi / 2 + i * math.pi / 5
        pts.append((36 * S + r * math.cos(a), 38 * S + r * math.sin(a)))
    d.polygon(pts, fill=colour); save(im, name)
star('star', YELLOW); star('star_off', '#d9d2ca')

def hand():
    im, d = canvas(74, 44)  # shrunk below
    skin = '#fff4d6'
    d.rounded_rectangle((0, 8 * S, 24 * S, 40 * S), 4 * S, fill=INK)
    d.rounded_rectangle((18 * S, 6 * S, 50 * S, 40 * S), 11 * S, fill=skin)
    d.rounded_rectangle((36 * S, 7 * S, 73 * S, 18 * S), 5.5 * S, fill=skin)
    for y in (18, 25, 32):
        d.line((38 * S, y * S, 50 * S, y * S), fill='#c9b78f', width=int(1.4 * S))
    im = im.resize((im.width * 5 // 8, im.height * 5 // 8), Image.LANCZOS)
    save(im, 'hand')
hand()

PEOPLE = {
    'maya': ('#8a5a3c', '#231815', '#143f8f', 'curls'), 'jordan': ('#e8b48c', '#7a3f1d', '#c42414', 'short'),
    'sam': ('#f1c9a5', '#c98b2b', '#1c1718', 'bob'), 'priya': ('#b87a50', '#1d1414', '#c42414', 'long'),
    'leo': ('#5f3d2a', '#17100e', '#143f8f', 'cap'), 'ben': ('#c98d5e', '#2a1a12', '#ffffff', 'flat'),
    'nina': ('#f3d0b3', '#1d1414', '#143f8f', 'bun'),
}
def person(name, skin, hair, shirt, style, happy):
    im, d = canvas(200, 200)
    e = lambda x0, y0, x1, y1, c: d.ellipse((x0 * S, y0 * S, x1 * S, y1 * S), fill=c)
    rr = lambda x0, y0, x1, y1, r, c: d.rounded_rectangle((x0 * S, y0 * S, x1 * S, y1 * S), r * S, fill=c)
    dark = tuple(int(int(skin[i:i + 2], 16) * .82) for i in (1, 3, 5))
    if style == 'long': rr(48, 40, 152, 172, 44, hair)
    if style == 'bob': rr(46, 34, 154, 128, 46, hair)
    if style == 'curls':
        for x, y in ((40, 60), (48, 34), (74, 18), (100, 16), (122, 32), (130, 60), (38, 86), (132, 86)): e(x, y, x + 34, y + 34, hair)
    if style == 'bun': e(76, 4, 124, 52, hair)
    rr(28, 152, 172, 260, 40, shirt)
    rr(82, 118, 118, 168, 14, dark)
    e(56, 38, 144, 140, skin)
    e(50, 82, 64, 104, skin); e(136, 82, 150, 104, skin)
    if style == 'flat': rr(56, 24, 144, 72, 12, hair); rr(56, 60, 64, 84, 3, hair); rr(136, 60, 144, 84, 3, hair)
    if style in ('short', 'long', 'bob', 'curls', 'bun'):
        d.pieslice((52 * S, 30 * S, 148 * S, 126 * S), 180, 360, fill=hair)
        d.pieslice((62 * S, 58 * S, 138 * S, 104 * S), 180, 360, fill=skin)
    if style == 'cap':
        d.pieslice((52 * S, 26 * S, 148 * S, 122 * S), 180, 360, fill=RED); rr(96, 66, 164, 78, 6, '#8f170b')
    ink = '#1c1718'
    e(78, 86, 87, 96, ink); e(113, 86, 122, 96, ink)
    w = int(3.4 * S)
    if style == 'bun':
        for x in (68, 104): d.ellipse((x * S, 77 * S, (x + 28) * S, 105 * S), outline='#c42414', width=w)
        d.line((96 * S, 90 * S, 104 * S, 90 * S), fill='#c42414', width=w)
    if happy:
        d.arc((82 * S, 96 * S, 118 * S, 124 * S), 20, 160, fill=ink, width=w)
    else:
        d.arc((86 * S, 114 * S, 114 * S, 134 * S), 205, 335, fill=ink, width=w)
        d.line((74 * S, 80 * S, 88 * S, 75 * S), fill=ink, width=w); d.line((112 * S, 75 * S, 126 * S, 80 * S), fill=ink, width=w)
    save(im, f'{name}_{"happy" if happy else "worried"}')
for n, spec in PEOPLE.items():
    for mood in (True, False): person(n, *spec, mood)

RATE = 22050
def sound(name, seconds, f):
    random.seed(4)
    with wave.open(str(OUT / f'{name}.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        n = int(RATE * seconds)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, f(i / RATE))) * 30000)) for i in range(n)))
tone = lambda t, hz: math.sin(2 * math.pi * hz * t)
sound('clack', .09, lambda t: (.5 * tone(t, 1900) + .3 * tone(t, 3100) + .35 * random.uniform(-1, 1)) * math.exp(-t * 75) * .8)
sound('thud', .28, lambda t: (tone(t, 95 - 120 * t) + .25 * random.uniform(-1, 1) * math.exp(-t * 60)) * math.exp(-t * 14) * .9)
sound('tap', .05, lambda t: tone(t, 700) * math.exp(-t * 90) * .5)
sound('win', .75, lambda t: sum(tone(t, hz) * math.exp(-(t - s) * 6) * .25 for hz, s in ((523, 0), (659, .11), (784, .22), (1047, .33)) if t >= s))
print('made', len(list(IMG.glob('*.png'))), 'pictures')
