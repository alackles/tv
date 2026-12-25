# /// script
# dependencies = ["pillow", "numpy"]
# ///
"""Bake a picture into the hearth's flicker frames (scene.js, "hearth").

    uv run tools/hearth.py PICTURE OUT.png [--top N]

Crops the picture to the hearth's opening, shrinks it to the scene's pixel
grid, and writes a sheet of FRAMES copies (COLS across), each lit a little
differently and ordered-dithered onto one small palette. The light loops.
OUT belongs in web/posters/local/ (gitignored): it's somebody's artwork.
"""
import argparse
import numpy as np
from PIL import Image, ImageFilter

W, H, FRAMES, COLS, COLORS = 288, 166, 24, 4, 24   # W, H, FRAMES, COLS must agree with HEARTH in scene.js

ap = argparse.ArgumentParser()
ap.add_argument("picture"); ap.add_argument("out")
ap.add_argument("--top", type=int, default=0, help="first row of the picture to keep")
a = ap.parse_args()

im = Image.open(a.picture).convert("RGB")
ch = round(im.width * H / W)
im = im.crop((0, a.top, im.width, a.top + ch)).filter(ImageFilter.MedianFilter(3)).resize((W, H), Image.LANCZOS)
base = np.asarray(im, float)

y, x = np.mgrid[0:H, 0:W]
lum = base @ [0.3, 0.59, 0.11] / 255
warm = np.clip((base[..., 0] - base[..., 2]) / 255, 0, 1) * np.clip(lum * 2, 0, 1)   # how much a pixel is fire

def lit(f):
    p = 2 * np.pi * f / FRAMES   # whole cycles per loop, so it joins up
    room = 0.5 * np.sin(3 * p) + 0.3 * np.sin(7 * p + 1) + 0.2 * np.sin(5 * p + 2)
    lick = (np.sin(y * 0.16 + 3 * p + 1.6 * np.sin(x * 0.07 + p)) +
            np.sin(y * 0.27 + 5 * p + x * 0.09) * 0.7) / 1.7        # bands of light travelling up
    k = 1 + 0.07 * room + warm * (0.07 * room + 0.17 * lick)
    return np.clip(base * k[..., None] ** np.array([0.7, 1.25, 1.1]), 0, 255)

frames = [lit(f) for f in range(FRAMES)]
sample = Image.fromarray(np.vstack(frames[::6]).astype("uint8"))
q = sample.quantize(COLORS, Image.MEDIANCUT, kmeans=3)
pal = np.array(q.getpalette()[:COLORS * 3], float).reshape(-1, 3)

bayer = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + 0.5) / 16 - 0.5
off = np.tile(bayer, (H // 4 + 1, W // 4 + 1))[:H, :W, None] * 44

sheet = np.zeros((H * (FRAMES // COLS), W * COLS), "uint8")
for f, fr in enumerate(frames):
    d = ((fr + off)[:, :, None, :] - pal) ** 2 @ [0.3, 0.59, 0.11]
    r, c = divmod(f, COLS)
    sheet[r * H:(r + 1) * H, c * W:(c + 1) * W] = d.argmin(-1)
out = Image.fromarray(sheet, "P"); out.putpalette(pal.round().astype("uint8").ravel().tolist())
out.save(a.out, optimize=True)
print(a.out, out.size)
