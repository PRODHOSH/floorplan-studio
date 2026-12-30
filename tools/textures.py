"""Makes the marble, stone and plank textures. python3 tools/textures.py <folder with the Poly Haven files lam_col4.jpg and lam_nor4.jpg>
Marble and stone are drawn by code. The planks are cut from Poly Haven's "laminate_floor_02" (CC0)."""
import sys, numpy as np
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'skills/floorplan-studio/assets/planner/public/tex'
rng = np.random.default_rng(11)
def fbm(h, w, base=3, oct=7, gain=.5, seed=0):
    r = np.random.default_rng(seed); out = np.zeros((h, w)); a = 1; tot = 0; asp = h / w
    for o in range(oct):
        n = base * 2 ** o; g = r.random((int(n * asp) + 1, n + 1)); g[-1] = g[0]; g[:, -1] = g[:, 0]
        im = Image.fromarray((g * 65535).astype(np.uint16).astype(np.float32), 'F'); ys = np.linspace(0, g.shape[0] - 1, h, endpoint=False); xs = np.linspace(0, g.shape[1] - 1, w, endpoint=False)
        y0, x0 = ys.astype(int), xs.astype(int); fy, fx = ys - y0, xs - x0; fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
        A = g[y0][:, x0] * (1 - fx) + g[y0][:, x0 + 1] * fx; B = g[y0 + 1][:, x0] * (1 - fx) + g[y0 + 1][:, x0 + 1] * fx
        out += a * (A * (1 - fy)[:, None] + B * fy[:, None]); tot += a; a *= gain
    return out / tot
save = lambda a, n, q=88: Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/{n}.webp', quality=q, method=6)
blur = lambda a, r: sum(np.roll(np.roll(a, i, 0), j, 1) for i in (-r, 0, r) for j in (-r, 0, r)) / 9
def normal(h, s):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * s; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * s; n = np.dstack([-dx, dy, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True) * .5 + .5
# marble: veins are thin lines where a warped noise crosses a level, thick in places and gone in others
h, w = 1536, 1024; yy, xx = np.mgrid[0:h, 0:w]; u, v = xx / w, yy / w
def sample(f, dx, dy): return f[(yy + dy).astype(int) % h, (xx + dx).astype(int) % w]
w1, w2 = fbm(h, w, 2, 6, .5, 1) - .5, fbm(h, w, 2, 6, .5, 2) - .5; veins = np.zeros((h, w)); soft = np.zeros((h, w))
for i, (b, lvl, th, k) in enumerate([(1, .5, .012, .75), (2, .47, .008, .45), (2, .55, .007, .40), (4, .5, .007, .20)]):
    f = sample(fbm(h, w, b, 6, .47, 20 + i), w1 * 520, w2 * 520 ); d = np.abs(f - lvl); m = np.clip(fbm(h, w, 2, 4, .5, 40 + i) * 2.6 - .85, 0, 1); veins += k * np.exp(-(d / th) ** 1.1) * m; soft += k * np.exp(-d / (th * 7)) * m
cloud = fbm(h, w, 2, 7, .55, 60) - .5; gold = np.clip(fbm(h, w, 2, 4, .5, 70) * 3 - 1.1, 0, 1)[..., None]
base = np.array([.925, .915, .895]) * (1 + cloud[..., None] * .10); grey, tan = np.array([.50, .50, .51]), np.array([.66, .55, .40]); vc = grey * (1 - gold * .75) + tan * gold * .75
a = base * (1 - soft[..., None] * .16) ; q = np.clip(veins, 0, .72)[..., None]; a = a * (1 - q) + vc * q; a += (rng.random((h, w, 1)) - .5) * .012
save(a, 'marble', 90); save(normal(blur(-veins, 1), .5), 'marble_n'); save(np.dstack([.11 + .16 * np.clip(veins, 0, 1) + .08 * (fbm(h, w, 6, 5, .5, 80) - .5)] * 3), 'marble_r')
# stone: pale and even, so one picture can be tinted grey or terracotta
n = 1024; a = .84 + (fbm(n, n, 3, 8, .62, 5) - .5) * .30 + (fbm(n, n, 40, 4, .6, 6) - .5) * .20; pits = np.clip(.31 - fbm(n, n, 60, 3, .5, 7), 0, 1) * 1.6; a = np.clip(a - pits, 0, 1); save(np.dstack([a, a * .995, a * .985]), 'slate', 86)
# planks: four whole boards out of the 4k scan, joint by joint
c, nm = (np.asarray(Image.open(f'{SRC}/lam_{k}4.jpg').convert('RGB')).astype(float) / 255 for k in ('col', 'nor')); L = c.mean(2); cols, nors = [], []
for r in (0, 2, 3, 5):
    y0 = int((66 + 128 * r) * 4) ; band = L[y0 + 60:y0 + 450]; col = band.mean(0); d = (np.roll(col, 14) + np.roll(col, -14)) / 2 - col; j = int(np.argmax(d)); x0 = (j + 40) % 4096; idx = (np.arange(3072) + x0) % 4096
    pick = lambda im: np.asarray(Image.fromarray((im[y0 + 14:y0 + 500][:, idx] * 255).astype(np.uint8)).resize((1536, 256), Image.LANCZOS)).astype(float) / 255
    p = pick(c); cols.append(p); nors.append(pick(nm))
p = np.vstack(cols); m = p.mean((0, 1)); target = np.array([.70, .565, .42]); p = np.clip((p - m) * 1.12 + target, 0, 1); save(p, 'planks', 90); save(np.vstack(nors), 'planks_n'); l = p.mean(2); save(np.dstack([.50 + .5 * (l.mean() - l) + .04 * (fbm(1024, 1536, 8, 4, .5, 9) - .5)] * 3), 'planks_r')
