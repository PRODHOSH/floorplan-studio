# python3 tools/film.py <film frames> <stills>   makes docs/tour.gif and the README pictures. Needs Pillow.
import sys, glob, os
import numpy as np
from PIL import Image
F, S = sys.argv[1:3]; os.makedirs('docs', exist_ok=True); W, H = 700, 438
frames = [Image.open(f).convert('RGB').resize((W, H), Image.LANCZOS) for f in sorted(glob.glob(F + '/*.png'))]
scenes = [(0, 20), (20, 44), (44, 60), (60, 76)]; out, wait = [], []
for n, (a, b) in enumerate(scenes):
    sheet = Image.new('RGB', (W, H * 4)); [sheet.paste(frames[min(b - 1, a + (b - a) * i // 4)], (0, H * i)) for i in range(4)]
    a4 = np.asarray(sheet).reshape(-1, 3); v = a4[(a4.max(1).astype(int) - a4.min(1)) > 90]; v = v[np.linspace(0, len(v) - 1, W * 700).astype(int)].reshape(700, W, 3)  # strong colours count extra, or a small yellow cushion turns brown
    pal = Image.fromarray(np.vstack([np.asarray(sheet), v])).quantize(150, method=Image.Quantize.MEDIANCUT)
    for i in range(a, b):
        out.append(frames[i].quantize(200) if i in range(40, 44) else frames[i].quantize(palette=pal, dither=Image.Dither.NONE)); wait.append(850 if i in (40, 41, 42) else 1500 if i == 43 else 900 if i == b - 1 else 90)
out[0].save('docs/tour.gif', save_all=True, append_images=out[1:], duration=wait, loop=0, optimize=True, disposal=1)
for n, w in (('planner', 1600), ('edit', 1600), ('living', 1200), ('kitchen', 1200), ('second_bed', 1200), ('ensuite', 1200), ('evening', 1200), ('dining', 1200)):
    i = Image.open(f'{S}/{n}.png').convert('RGB'); i.resize((w, round(w * i.height / i.width)), Image.LANCZOS).save(f'docs/{n}.webp', quality=84, method=6)
plan = Image.open(S + '/plan.png').convert('RGB'); plan.resize((1200, round(1200 * plan.height / plan.width)), Image.LANCZOS).save('docs/plan.webp', quality=88)
print({f: os.path.getsize('docs/' + f) // 1024 for f in sorted(os.listdir('docs'))})
