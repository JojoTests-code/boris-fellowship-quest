import sys
from collections import deque
from PIL import Image, ImageFilter
src, names = sys.argv[1], ['love','angry','suspicious','neutral']
for i,n in enumerate(names,1):
    im = Image.open(f'{src}/{i}.png').convert('RGBA'); w,h = im.size; px = im.load()
    bg = lambda p: max(abs(p[0]-244),abs(p[1]-244),abs(p[2]-244)) < 14
    seen = bytearray(w*h); q = deque()
    for x in range(w):
        q.append((x,0)); q.append((x,h-1))
    for y in range(h):
        q.append((0,y)); q.append((w-1,y))
    mask = Image.new('L',(w,h),255); mp = mask.load()
    while q:
        x,y = q.popleft()
        if x<0 or y<0 or x>=w or y>=h or seen[y*w+x]: continue
        seen[y*w+x]=1
        if not bg(px[x,y]): continue
        mp[x,y]=0
        q.extend(((x+1,y),(x-1,y),(x,y+1),(x,y-1)))
    mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    im.putalpha(mask)
    im = im.crop(im.getbbox())
    im.save(f'img/chick-{n}.webp', quality=88, method=6)
    im.save(f'img/chick-{n}.png', optimize=True)
    print(n, im.size)
