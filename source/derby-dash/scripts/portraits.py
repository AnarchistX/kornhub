# Cleans the owner's 18 horse paintings into small portraits: drops the faint background
# boxes (low alpha), crops to the horse, and resizes with nearest-neighbour to keep the pixels.
# Usage: python3 scripts/portraits.py   (reads art/originals, writes public/portraits)
import os
from PIL import Image
import numpy as np

SRC, DST, W = 'art/originals', 'public/portraits', 288
os.makedirs(DST, exist_ok=True)
for i in range(1, 19):
    a = np.array(Image.open(f'{SRC}/{i}.png').convert('RGBA'))
    a[a[:, :, 3] < 180] = 0
    a[:, :, 3] = np.where(a[:, :, 3] > 0, 255, 0)
    ys, xs = np.nonzero(a[:, :, 3])
    pad = 12
    y0, y1 = max(0, ys.min() - pad), min(a.shape[0], ys.max() + pad)
    x0, x1 = max(0, xs.min() - pad), min(a.shape[1], xs.max() + pad)
    im = Image.fromarray(a[y0:y1, x0:x1])
    h = round(im.height * W / im.width)
    im = im.resize((W, h), Image.NEAREST)
    q = im.convert('RGBA').quantize(colors=96, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    out = f'{DST}/star-{i}.png'
    q.save(out, optimize=True)
    print(out, im.size, os.path.getsize(out) // 1024, 'KB')
