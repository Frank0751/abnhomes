"""Audit resolution + a rough sharpness proxy (edge-contrast stddev) for the
new photography. Telegram-exported photos are typically ~1280px on the long
side; anything under ~1600px wide will upscale on desktop hero slots."""
from PIL import Image, ImageFilter, ImageStat
import glob, os

paths = (
    sorted(glob.glob("public/images/slideshow/*.jpg"))
    + sorted(glob.glob("public/images/room-2/*.jpg"))
    + [
        "public/images/building/abn-apartments-front.jpg",
        "public/images/building/abn-apartments-tantra-hill.jpg",
        "public/images/abn-real/abn-ig-8-hd.jpg",
    ]
)

print(f"{'path':56}{'W x H':>12}{'MP':>6}{'KB':>7}{'edge-std':>9}  note")
for p in paths:
    if not os.path.exists(p):
        print(f"{p:56}  MISSING")
        continue
    im = Image.open(p)
    w, h = im.size
    edges = ImageStat.Stat(im.convert("L").filter(ImageFilter.FIND_EDGES)).stddev[0]
    note = ""
    if w < 1600:
        note = "LOW-RES for hero/desktop"
    elif edges < 15:
        note = "soft at source"
    print(f"{os.path.basename(p):56}{f'{w} x {h}':>12}{w*h/1e6:6.2f}{os.path.getsize(p)//1024:7}{edges:9.1f}  {note}")
