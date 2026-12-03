"""Cut fish photos out of their background for the aquarium.
Usage: python scripts/cutout.py incoming/ public/photos/
Put one photo per fish in incoming/, named after the fish (red-tuxedo.jpg). Output is a transparent PNG with the same name.
Add -left to the name if the fish faces left (red-tuxedo-left.jpg). Check each result by eye; fix bad ones by hand.
Needs: pip install opencv-python pillow numpy"""
import sys, glob, os
import cv2, numpy as np
from PIL import Image

def cut(path, out):
    im = cv2.imread(path); h, w = im.shape[:2]
    s = 900 / max(h, w)
    if s < 1: im = cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_AREA); h, w = im.shape[:2]
    # Seed GrabCut from colour: pixels like the border colour and connected to the edge are background,
    # strongly different pixels are fish, the rest is decided by GrabCut. Works best on plain backgrounds.
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32)
    edge = np.concatenate([lab[:8].reshape(-1, 3), lab[-8:].reshape(-1, 3), lab[:, :8].reshape(-1, 3), lab[:, -8:].reshape(-1, 3)])
    bg = np.median(edge, axis=0)
    d = np.linalg.norm(lab - bg, axis=2)
    like_bg = (d < 9).astype(np.uint8)
    n0, lab0 = cv2.connectedComponents(like_bg)
    border_ids = set(np.unique(np.concatenate([lab0[0], lab0[-1], lab0[:, 0], lab0[:, -1]]))) - {0}
    sure_bg = np.isin(lab0, list(border_ids))
    # Floating-range flood fill from the edges follows smooth gradients and vignettes but stops at sharp fish edges.
    ff = cv2.GaussianBlur(im, (5, 5), 0)
    ffmask = np.zeros((h + 2, w + 2), np.uint8)
    for sx, sy in [(2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3), (w // 2, 2), (w // 2, h - 3), (2, h // 2), (w - 3, h // 2)]:
        if ffmask[sy + 1, sx + 1] == 0:
            cv2.floodFill(ff.copy(), ffmask, (sx, sy), 0, (2, 2, 2), (2, 2, 2), 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
    sure_bg |= ffmask[1:-1, 1:-1] > 0
    sure_fg = cv2.erode((d > 38).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    mask = np.full((h, w), cv2.GC_PR_FGD, np.uint8)
    mask[sure_bg] = cv2.GC_BGD
    mask[sure_fg & ~sure_bg] = cv2.GC_FGD
    mask[:3, :] = mask[-3:, :] = mask[:, :3] = mask[:, -3:] = cv2.GC_BGD
    cv2.grabCut(im, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    m = ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    if n > 1: m = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    m = cv2.erode(m * 255, np.ones((3, 3), np.uint8), iterations=1); m = cv2.GaussianBlur(m, (5, 5), 0)
    rgba = cv2.cvtColor(im, cv2.COLOR_BGR2BGRA); rgba[:, :, 3] = m
    pil = Image.fromarray(cv2.cvtColor(rgba, cv2.COLOR_BGRA2RGBA)); pil = pil.crop(pil.getbbox()); pil.thumbnail((700, 350))
    pil.save(out, optimize=True)

src, dst = sys.argv[1], sys.argv[2]; os.makedirs(dst, exist_ok=True)
for f in sorted(glob.glob(os.path.join(src, "*"))):
    if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
        cut(f, os.path.join(dst, os.path.splitext(os.path.basename(f))[0] + ".png")); print("done", f)
