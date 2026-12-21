# Cut every sticker out of a sheet of separate stickers on a plain background (no name banners).
#   python3 tools/cutout-sheet.py <sheet image> <out folder> <prefix> name1 name2 ...
# Names are given in reading order: rows top to bottom, left to right within a row.
# The background colour is read from the sheet's corner; everything joined to the edges in that
# colour becomes transparent, and each remaining island bigger than MIN_PART is one sticker.
import sys
from collections import deque
from PIL import Image, ImageFilter
sheet_path, out, prefix, names = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
MIN_PART = 4000
sheet = Image.open(sheet_path).convert('RGB'); w, h = sheet.size; px = sheet.load()
cr = [px[x, y] for x, y in ((3, 3), (w - 4, 3), (3, h - 4), (w - 4, h - 4))]
ref = tuple(sorted(c[i] for c in cr)[1] for i in range(3))
def bg(p): return max(abs(p[i] - ref[i]) for i in range(3)) < 13
fg = bytearray(b'\x01') * (w * h); seen = bytearray(w * h)
q = deque([(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)])
while q:
    x, y = q.popleft()
    if x < 0 or y < 0 or x >= w or y >= h or seen[y * w + x]: continue
    seen[y * w + x] = 1
    if not bg(px[x, y]): continue
    fg[y * w + x] = 0
    q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
# Label islands.
lab = [0] * (w * h); parts = []
for sy in range(h):
    for sx in range(w):
        i = sy * w + sx
        if not fg[i] or lab[i]: continue
        n = len(parts) + 1; lab[i] = n; q = deque([(sx, sy)]); x0 = x1 = sx; y0 = y1 = sy; size = 0
        while q:
            x, y = q.popleft(); size += 1
            x0, x1, y0, y1 = min(x0, x), max(x1, x), min(y0, y), max(y1, y)
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                j = ny * w + nx
                if 0 <= nx < w and 0 <= ny < h and fg[j] and not lab[j]: lab[j] = n; q.append((nx, ny))
        parts.append((n, size, x0, y0, x1, y1))
big = [p for p in parts if p[1] >= MIN_PART]
# Reading order: group into rows by vertical centre, then left to right.
big.sort(key=lambda p: (p[3] + p[5]) / 2)
rows = []
for p in big:
    c = (p[3] + p[5]) / 2
    if rows and abs(c - rows[-1][0]) < 120: rows[-1][1].append(p)
    else: rows.append([c, [p]])
order = [p for _, r in rows for p in sorted(r, key=lambda p: p[2])]
if len(order) != len(names): raise SystemExit(f'{sheet_path}: found {len(order)} stickers, got {len(names)} names')
for name, (n, size, x0, y0, x1, y1) in zip(names, order):
    box = (x0, y0, x1 + 1, y1 + 1)
    im = sheet.crop(box).convert('RGBA')
    mask = Image.new('L', im.size, 0); mp = mask.load()
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if lab[y * w + x] == n: mp[x - x0, y - y0] = 255
    im.putalpha(mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.9)))
    im.thumbnail((360, 360), Image.LANCZOS)
    im.save(f'{out}/{prefix}{name}.webp', quality=86, method=6)
    print(name, im.size)
