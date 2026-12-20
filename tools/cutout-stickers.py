# Cut the achievement stickers (name banner included) out of the uploaded sheets.
#   python3 tools/cutout-stickers.py <folder with the sheets> img
# Each sheet is saved in that folder under the name used below. For each sticker: crop its box,
# flood-fill the cream background (about RGB 251,248,236) from the edges to transparent, and drop
# small stray pieces (slivers of a neighbour's banner) so only the sticker and its own banner remain.
import sys
from collections import deque
from PIL import Image, ImageFilter, ImageChops
src, out = sys.argv[1], sys.argv[2]
SHEETS = {  # sheet: {achievement key: (x0, y0, x1, y1)}
  'common.webp': {
    'fledgling': (120, 40, 450, 402), 'night-shift': (530, 40, 820, 402), 'early-bird': (890, 30, 1222, 402),
    'back-again': (145, 403, 445, 745), 'bookworm': (485, 403, 855, 745), 'not-gentle': (900, 403, 1205, 745)},
  'rare.webp': {
    'flawless': (140, 45, 455, 402), 'on-fire': (520, 45, 825, 402), 'devoted': (890, 40, 1222, 402),
    'overconfident': (135, 403, 450, 745), 'comeback': (535, 403, 805, 745), 'phoenix': (890, 403, 1232, 745)},
  'secret.webp': {
    'knife-down': (95, 160, 465, 625), 'chaos': (500, 160, 855, 625), 'ghost': (895, 160, 1225, 625)},
  'specialty-1.webp': {
    'resus': (75, 20, 362, 390), 'cardio': (372, 20, 678, 390), 'resp': (690, 20, 932, 390), 'neuro': (1000, 20, 1282, 390),
    'trauma': (85, 392, 355, 728), 'tox': (380, 392, 642, 728), 'paeds': (692, 392, 938, 728), 'og': (972, 392, 1252, 728)},
  'specialty-2.webp': {
    'id': (58, 88, 292, 394), 'renal': (318, 88, 535, 394), 'endo': (568, 80, 778, 394), 'gi': (812, 88, 1022, 394), 'env': (1042, 88, 1302, 394),
    'msk': (62, 404, 268, 728), 'entoph': (322, 404, 518, 728), 'psych': (542, 430, 798, 728), 'proc': (802, 404, 1038, 728), 'gov': (1038, 430, 1306, 728)},
}
MIN_PART = 1500  # pixels; anything smaller that isn't attached to the sticker is a stray sliver

def bg(p): return abs(p[0] - 251) < 12 and abs(p[1] - 248) < 12 and abs(p[2] - 236) < 13 and p[2] < 247

def drop_small(mask):
    w, h = mask.size; m = mask.load(); lab = [0] * (w * h); sizes = [0]
    for sy in range(h):
        for sx in range(w):
            if not m[sx, sy] or lab[sy * w + sx]: continue
            sizes.append(0); n = len(sizes) - 1; lab[sy * w + sx] = n; q = deque([(sx, sy)])
            while q:
                x, y = q.popleft(); sizes[n] += 1
                for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= nx < w and 0 <= ny < h and m[nx, ny] and not lab[ny * w + nx]:
                        lab[ny * w + nx] = n; q.append((nx, ny))
    for y in range(h):
        for x in range(w):
            if lab[y * w + x] and sizes[lab[y * w + x]] < MIN_PART: m[x, y] = 0
    return mask

for f, cuts in SHEETS.items():
    sheet = Image.open(f'{src}/{f}').convert('RGB')
    for name, box in cuts.items():
        im = sheet.crop(box); w, h = im.size; px = im.load()
        mask = Image.new('L', (w, h), 255); mp = mask.load(); seen = bytearray(w * h)
        q = deque([(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)])
        while q:
            x, y = q.popleft()
            if x < 0 or y < 0 or x >= w or y >= h or seen[y * w + x]: continue
            seen[y * w + x] = 1
            if not bg(px[x, y]): continue
            mp[x, y] = 0
            q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
        mask = drop_small(mask.filter(ImageFilter.MinFilter(3)))
        im = im.convert('RGBA'); im.putalpha(mask.filter(ImageFilter.GaussianBlur(1)))
        im = im.crop(mask.getbbox())
        im.thumbnail((380, 380), Image.LANCZOS)
        im.save(f'{out}/ach-{name}.webp', quality=86, method=6)
        print(name, im.size)
