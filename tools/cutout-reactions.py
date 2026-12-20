# Cut the reaction stickers out of the uploaded sheets: crop each sticker's region, then flood-fill
# the cream background (about RGB 251,247,235) from the region's edges to transparent.
import sys
from collections import deque
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
CUTS = {  # file: [(name, box)]
  '5.webp': [('devil-tick', (200, 20, 672, 378)), ('angel', (672, 20, 1150, 378)), ('cross', (200, 378, 672, 740)), ('heart', (672, 378, 1150, 740))],
  '6.webp': [('sleepy-tea', (250, 20, 672, 378)), ('boba-rage', (672, 20, 1100, 378)), ('pole', (250, 378, 672, 740)), ('cat-halo', (672, 378, 1100, 740))],
  '7.png': [('cat-hug', (0, 0, 622, 562))],
  '10.webp': [('halo-tick', (100, 40, 470, 378)), ('book-party', (500, 30, 860, 378)), ('party-cat', (880, 60, 1240, 378)),
              ('devil-paper', (130, 400, 470, 730)), ('fire-sulk', (500, 400, 860, 730)), ('rage-aura', (880, 380, 1250, 730))],
  '11.webp': [('fire-flower', (180, 40, 660, 378)), ('toddler', (690, 40, 1160, 378)), ('cat-tick', (240, 400, 650, 730)), ('fuji-cross', (720, 400, 1160, 730))],
  '13.webp': [('hatch', (110, 50, 450, 378)), ('nightcap', (520, 50, 830, 378)), ('sunrise', (890, 30, 1230, 378)),
              ('wave-heart', (150, 390, 450, 730)), ('book-nap', (480, 440, 860, 730)), ('zap', (890, 400, 1220, 730))],
  '8.webp': [('tired-tea', (0, 0, 736, 560)), ('devil-fail', (0, 560, 736, 1110))],
}
def bg(p): return abs(p[0]-251) < 12 and abs(p[1]-247) < 12 and abs(p[2]-235) < 12 and p[2] < 246
for f, cuts in CUTS.items():
    sheet = Image.open(f'{src}/{f}').convert('RGBA')
    for name, box in cuts:
        im = sheet.crop(box); w, h = im.size; px = im.load()
        seen = bytearray(w*h); q = deque([(x, 0) for x in range(w)] + [(x, h-1) for x in range(w)] + [(0, y) for y in range(h)] + [(w-1, y) for y in range(h)])
        mask = Image.new('L', (w, h), 255); mp = mask.load()
        while q:
            x, y = q.popleft()
            if x < 0 or y < 0 or x >= w or y >= h or seen[y*w+x]: continue
            seen[y*w+x] = 1
            if not bg(px[x, y]): continue
            mp[x, y] = 0
            q.extend(((x+1, y), (x-1, y), (x, y+1), (x, y-1)))
        mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))
        im.putalpha(mask); im = im.crop(im.getbbox())
        if max(im.size) > 360: im.thumbnail((360, 360), Image.LANCZOS)
        im.save(f'{out}/react-{name}.webp', quality=86, method=6)
        print(name, im.size)
