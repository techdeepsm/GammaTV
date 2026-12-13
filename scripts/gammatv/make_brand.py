"""Generate GammaTV brand assets from gamma.config.js: splash SVG, adaptive
icon, Android TV banners and bootsplash PNGs.

Usage: python3 scripts/gammatv/make_brand.py <repo_root> <preview_dir>
Needs: pip install cairosvg fonttools pillow, and the Poppins font
(Poppins-Regular.ttf and Poppins-Bold.ttf); set FONT_DIR if it is elsewhere.
"""
import io
import os
import re
import sys

import cairosvg
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont
from PIL import Image

ROOT, PREVIEW = sys.argv[1], sys.argv[2]
os.makedirs(PREVIEW, exist_ok=True)

_config = open(os.path.join(ROOT, 'gamma.config.js')).read()


def _config_value(key, fallback):
    match = re.search(key + r"\s*:\s*['\"]([^'\"]+)['\"]", _config)
    return match.group(1) if match else fallback


APP_NAME = _config_value('appName', 'GammaTV')
ACCENT = _config_value('accent', '#3D8BFF')
NAVY = _config_value('iconBackground', '#0A1022')
FONT_DIR = os.environ.get('FONT_DIR', '/usr/share/fonts/truetype/google-fonts')
# "GammaTV" -> wordmark "gamma" on the splash, "Gamma" + accent "TV" on banners.
if APP_NAME.upper().endswith('TV') and len(APP_NAME) > 2:
    NAME_MAIN, NAME_ACCENT = APP_NAME[:-2], APP_NAME[-2:]
else:
    NAME_MAIN, NAME_ACCENT = APP_NAME, ''
SPLASH_WORD = NAME_MAIN.lower()

# Banner/launcher colour variants. The plugin's ids stay the same; "white" is
# the install-time default, so it carries the GammaTV brand accent.
VARIANTS = {
    'white': ACCENT,
    'tomato': '#FF6347',
    'gray': '#9E9E9E',
    'blue': '#2196F3',
    'lavender': '#B2A4D4',
}


def text_path(text, font_file, size, x, baseline, tracking=0.0):
    """Outline `text` as an SVG path. Returns (d, bounds, advance)."""
    font = TTFont(font_file)
    glyph_set = font.getGlyphSet()
    cmap = font.getBestCmap()
    upm = font['head'].unitsPerEm
    scale = size / upm
    hmtx = font['hmtx']
    pen = SVGPathPen(glyph_set)
    bpen = BoundsPen(glyph_set)
    cursor = 0.0
    for ch in text:
        name = cmap[ord(ch)]
        t = (scale, 0, 0, -scale, x + cursor, baseline)
        glyph_set[name].draw(TransformPen(pen, t))
        glyph_set[name].draw(TransformPen(bpen, t))
        cursor += hmtx[name][0] * scale + tracking * size
    return pen.getCommands(), bpen.bounds, cursor - tracking * size


def measure(text, font_file, size, tracking=0.0):
    _, bounds, advance = text_path(text, font_file, size, 0, 0, tracking)
    return bounds, advance


def rounded_rect(x0, y0, x1, y1, r, clockwise=True):
    """Rounded rectangle as a path using arc commands."""
    if clockwise:
        return (f'M{x0 + r},{y0} H{x1 - r} A{r},{r} 0 0 1 {x1},{y0 + r} '
                f'V{y1 - r} A{r},{r} 0 0 1 {x1 - r},{y1} H{x0 + r} '
                f'A{r},{r} 0 0 1 {x0},{y1 - r} V{y0 + r} A{r},{r} 0 0 1 {x0 + r},{y0} Z')
    return (f'M{x0 + r},{y0} A{r},{r} 0 0 0 {x0},{y0 + r} V{y1 - r} '
            f'A{r},{r} 0 0 0 {x0 + r},{y1} H{x1 - r} A{r},{r} 0 0 0 {x1},{y1 - r} '
            f'V{y0 + r} A{r},{r} 0 0 0 {x1 - r},{y0} Z')


def mark_paths(x, y, w):
    """GammaTV mark in a box at (x, y) of width w (height 0.82 w).

    Returns (screen_d, play_d): the TV frame + stand + Greek capital gamma,
    and the play triangle beside the gamma.
    """
    s = w / 1000.0
    def p(v):
        return round(v * s, 2)
    X = lambda v: round(x + v * s, 2)  # noqa: E731
    Y = lambda v: round(y + v * s, 2)  # noqa: E731
    stroke = 64
    frame_outer = rounded_rect(X(0), Y(0), X(1000), Y(700), p(120), True)
    frame_inner = rounded_rect(X(stroke), Y(stroke), X(1000 - stroke), Y(700 - stroke),
                               p(120 - stroke), False)
    stand = rounded_rect(X(330), Y(756), X(670), Y(820), p(32), True)
    # Greek capital gamma: top bar and stem, with rounded outer corner feel.
    gamma = (f'M{X(250)},{Y(190)} H{X(560)} V{Y(270)} H{X(340)} V{Y(520)} '
             f'H{X(250)} Z')
    screen = ' '.join([frame_outer, frame_inner, stand, gamma])
    play = f'M{X(420)},{Y(330)} L{X(420)},{Y(520)} L{X(740)},{Y(425)} Z'
    return screen, play


# --------------------------------------------------------------------------
# 1. Splash SVG, same five-path structure the splash converter expects:
#    clip, ring, wordmark, camera(mark), play.
# --------------------------------------------------------------------------
src = open(os.path.join(ROOT, 'assets/bootsplash/vega_circle.svg')).read()
paths = [dict(re.findall(r'([\w-]+)="([^"]*)"', m.group(1)))
         for m in re.finditer(r'<path\b([^>]*)>', src)]
clip_d, ring_d = paths[0]['d'], paths[1]['d']

poppins = os.path.join(FONT_DIR, 'Poppins-Regular.ttf')
# "gamma" sits where "vega" sat: x 101..651, x-height top 531, descender 720.
size = 240.0
(bx0, by0, bx1, by1), _ = measure(SPLASH_WORD, poppins, size)
# Fit the glyph run's height (x-height to descender) to 189 units.
size *= 189.0 / (by1 - by0)
(bx0, by0, bx1, by1), _ = measure(SPLASH_WORD, poppins, size)
if bx1 - bx0 > 560:
    size *= 560.0 / (bx1 - bx0)
    (bx0, by0, bx1, by1), _ = measure(SPLASH_WORD, poppins, size)
word_right = 660
word_x = word_right - bx1
word_baseline = 720 - by1
word_d, _, _ = text_path(SPLASH_WORD, poppins, size, word_x, word_baseline)

mark_w = 600
mark_x = 712
mark_y = 626 - (820 * mark_w / 1000) / 2
screen_d, play_d = mark_paths(mark_x, mark_y, mark_w)

splash_svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="1718" height="1252" viewBox="0 0 1718 1252" style="background:black"><rect width="1718" height="1252" fill="black"/><defs><clipPath id="circle-edge"><path d="{clip_d}"/></clipPath></defs><path clip-path="url(#circle-edge)" d="{ring_d}" fill="none" stroke="#D7DBDE" stroke-width="36" pathLength="1" stroke-dasharray="1 1"/><path d="{word_d}" fill="#D7DBDE"/><path d="{screen_d}" fill="#FFFFFF"/><path d="{play_d}" fill="#FFFFFF"/></svg>
'''
open(os.path.join(ROOT, 'assets/bootsplash/vega_circle.svg'), 'w').write(splash_svg)
cairosvg.svg2png(bytestring=splash_svg.replace('fill="#FFFFFF"', f'fill="{ACCENT}"').encode(),
                 write_to=os.path.join(PREVIEW, 'splash.png'), output_width=700)

# Bootsplash PNG logos (200x146 at 1x): same artwork, transparent background.
logo_svg = splash_svg.replace('<rect width="1718" height="1252" fill="black"/>', '') \
    .replace(' style="background:black"', '').replace('fill="#FFFFFF"', f'fill="{ACCENT}"')
for suffix, scale in [('', 1), ('@1,5x', 1.5), ('@2x', 2), ('@3x', 3), ('@4x', 4)]:
    w, h = round(200 * scale), round(146 * scale)
    cairosvg.svg2png(bytestring=logo_svg.encode(), output_width=w, output_height=h,
                     write_to=os.path.join(ROOT, f'assets/bootsplash/logo{suffix}.png'))

# --------------------------------------------------------------------------
# 2. Adaptive icon foreground: white mark (the launcher tints it), 4200 px.
# --------------------------------------------------------------------------
icon_size = 4200
iw = icon_size * 0.46
ix = (icon_size - iw) / 2
iy = (icon_size - iw * 0.82) / 2
s_d, p_d = mark_paths(ix, iy, iw)
icon_svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{icon_size}" height="{icon_size}" '
            f'viewBox="0 0 {icon_size} {icon_size}"><path d="{s_d}" fill="#FFFFFF"/>'
            f'<path d="{p_d}" fill="#FFFFFF"/></svg>')
cairosvg.svg2png(bytestring=icon_svg.encode(), write_to=os.path.join(ROOT, 'assets/adaptive_icon.png'))
# Preview: as the launcher shows it (navy background, accent tint, circle mask).
prev = icon_svg.replace('fill="#FFFFFF"', f'fill="{ACCENT}"').replace(
    '><path', f'><circle cx="{icon_size/2}" cy="{icon_size/2}" r="{icon_size*0.33}" fill="{NAVY}"/><path', 1)
cairosvg.svg2png(bytestring=prev.encode(), write_to=os.path.join(PREVIEW, 'icon.png'), output_width=320)

# iOS icon kept in step (1024 px, opaque).
ios_svg = icon_svg.replace('><path', f'><rect width="{icon_size}" height="{icon_size}" fill="{NAVY}"/><path', 1) \
    .replace('fill="#FFFFFF"', f'fill="{ACCENT}"')
ios_icon = os.path.join(ROOT, 'assets/ios/icon.png')
if os.path.exists(ios_icon):
    w = Image.open(ios_icon).size[0]
    png = cairosvg.svg2png(bytestring=ios_svg.encode(), output_width=w, output_height=w)
    Image.open(io.BytesIO(png)).convert('RGB').save(ios_icon)

# --------------------------------------------------------------------------
# 3. Android TV banners, 320x180 (xhdpi launcher banner size).
# --------------------------------------------------------------------------
bold = os.path.join(FONT_DIR, 'Poppins-Bold.ttf')


def banner_svg(color):
    W, H = 320, 180
    mw = 84
    gap = 14
    tsize = 40.0
    (_, ty0, _, ty1), adv_g = measure(NAME_MAIN, bold, tsize)
    (_, _, _, _), adv_t = measure(NAME_ACCENT or ' ', bold, tsize)
    avail = W - 2 * 22 - mw - gap
    if adv_g + 4 + adv_t > avail:
        tsize *= avail / (adv_g + 4 + adv_t)
        (_, ty0, _, ty1), adv_g = measure(NAME_MAIN, bold, tsize)
        (_, _, _, _), adv_t = measure(NAME_ACCENT or ' ', bold, tsize)
    total = mw + gap + adv_g + 4 + adv_t
    mx, my = (W - total) / 2, (H - mw * 0.82) / 2
    sd, pd = mark_paths(mx, my, mw)
    tx = mx + mw + gap
    # Centre the cap height on the banner's middle.
    baseline = H / 2 + (ty1 - ty0) / 2 - 1
    g_d, _, _ = text_path(NAME_MAIN, bold, tsize, tx, baseline)
    t_d, _, _ = text_path(NAME_ACCENT or ' ', bold, tsize, tx + adv_g + 4, baseline)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#111B38"/><stop offset="1" stop-color="{NAVY}"/></linearGradient>
<radialGradient id="glow" cx="0.22" cy="0.5" r="0.5"><stop offset="0" stop-color="{color}" stop-opacity="0.28"/><stop offset="1" stop-color="{color}" stop-opacity="0"/></radialGradient></defs>
<rect width="{W}" height="{H}" fill="url(#bg)"/><rect width="{W}" height="{H}" fill="url(#glow)"/>
<path d="{sd}" fill="{color}"/><path d="{pd}" fill="{color}"/>
<path d="{g_d}" fill="#FFFFFF"/><path d="{t_d}" fill="{color}"/>
</svg>'''


previews = []
for vid, color in VARIANTS.items():
    svg = banner_svg(color)
    out = os.path.join(ROOT, f'assets/tv-banners/tv_banner_{vid}.png')
    cairosvg.svg2png(bytestring=svg.encode(), write_to=out, output_width=320, output_height=180)
    previews.append(out)
default_svg = banner_svg(ACCENT)
open(os.path.join(ROOT, 'assets/tv-banner.svg'), 'w').write(default_svg)
cairosvg.svg2png(bytestring=default_svg.encode(), write_to=os.path.join(ROOT, 'assets/tv-banner.png'),
                 output_width=320, output_height=180)

# Contact sheet of everything for review.
tiles = [Image.open(os.path.join(PREVIEW, 'splash.png')).convert('RGB'),
         Image.open(os.path.join(PREVIEW, 'icon.png')).convert('RGB')]
tiles += [Image.open(p).convert('RGB') for p in previews]
sheet_w = 1060
rows = [tiles[:2], tiles[2:5], tiles[5:]]
y = 0
sheet = Image.new('RGB', (sheet_w, 520 + 190 * 2), '#2a2a2a')
x = 0
for t in rows[0]:
    sheet.paste(t, (x, 0)); x += t.size[0] + 10
y = 520
for row in rows[1:]:
    x = 0
    for t in row:
        sheet.paste(t, (x, y)); x += 330
    y += 190
sheet.save(os.path.join(PREVIEW, 'brand_sheet.png'))
print('word size', round(size, 1), 'bounds', round(bx0 + word_x), round(bx1 + word_x))
