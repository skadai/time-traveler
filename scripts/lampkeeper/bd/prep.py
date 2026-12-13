"""Turn the generated paintings into game layers: public/lampkeeper/{sky.webp,camp.webp,city.webp,stone.jpg} + bands.json"""
import json, sys, numpy as np
from PIL import Image
OUT = sys.argv[1]
meta = {}
# sky: seamless wrap by cross-fading the two ends
sky = np.asarray(Image.open('sky.png').convert('RGB')).astype(np.float32)
H, W, _ = sky.shape; o = int(W * .06)
w = np.linspace(0, 1, o)[None, :, None]
left = sky[:, :o]; right = sky[:, W - o:]
blend = right * (1 - w) + left * w
sky2 = np.concatenate([blend, sky[:, o:W - o]], axis=1)
Image.fromarray(sky2.clip(0, 255).astype(np.uint8)).resize((4096, 1024), Image.LANCZOS).save(f'{OUT}/sky.webp', quality=86)
def keyed(name, x0, x1, keep):
    a = np.asarray(Image.open(name + '.png').convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = g - np.maximum(r, b)
    alpha = 1 - np.clip((spill - 40) / 60, 0, 1)
    a[..., 1] = np.where(spill > 0, np.maximum(r, b) + spill * .15 * alpha, g)       # despill
    rows = np.where((alpha < .5).mean(axis=1) < .5)[0]; h0 = int(rows[0])         # first mostly-opaque row = skyline
    top = max(0, h0 - int(a.shape[0] * .1)); bot = h0 + int((a.shape[0] - h0) * keep)
    rgba = np.dstack([a, alpha * 255]).clip(0, 255).astype(np.uint8)[top:bot, int(a.shape[1] * x0):int(a.shape[1] * x1)]
    im = Image.fromarray(rgba, 'RGBA'); im = im.resize((4096, int(4096 * im.height / im.width)), Image.LANCZOS)
    if name == 'city':
        px = im.load(); W0 = im.width
        # paint out an anachronistic minaret mosque (x~0.445-0.475, top rows) by cloning the skyline from the left
        xa, xb, ya, yb = int(W0 * .44), int(W0 * .48), 0, int(im.height * .34)
        patch = im.crop((xa - (xb - xa), ya, xa, yb)); im.paste(patch, (xa, ya))
    im.save(f'{OUT}/{name}.webp', quality=88)
    return {'w': im.width, 'h': im.height, 'skyline': (h0 - top) / (bot - top)}
meta['camp'] = keyed('camp', 0.09, 1.0, .62)
meta['city'] = keyed('city', .135, .895, .55)
st = Image.open('stone.png').convert('L').resize((1024, 1024), Image.LANCZOS)
st.save(f'{OUT}/stone.jpg', quality=88)
json.dump(meta, open(f'{OUT}/bands.json', 'w'))
print(meta)
