"""Enhance the Telegram-compressed photos for large display slots.

The sources are ~1280px on the long side. Browsers bilinear-stretch them on
the full-width hero, which reads as blur. Resampling to 1920 on the long side
with Lanczos plus a mild unsharp mask produces a cleaner upscale than the
browser would, and gives the Next image optimizer real pixels to work with.
Kept to 1.5x — no invented detail beyond that."""
from PIL import Image, ImageFilter
import glob, os

TARGET_LONG = 1920
SHARPEN = ImageFilter.UnsharpMask(radius=1.4, percent=115, threshold=2)

paths = (
    sorted(glob.glob("public/images/slideshow/*.jpg"))
    + sorted(glob.glob("public/images/room-*/room-*.jpg"))
    + ["public/images/building/abn-apartments-front.jpg"]
)

for p in paths:
    im = Image.open(p).convert("RGB")
    w, h = im.size
    long_side = max(w, h)
    if long_side >= TARGET_LONG:
        continue
    scale = TARGET_LONG / long_side
    im = im.resize((round(w * scale), round(h * scale)), Image.LANCZOS)
    im = im.filter(SHARPEN)
    im.save(p, "JPEG", quality=92, optimize=True, progressive=True)
    print(f"{os.path.basename(p):36} {w}x{h} -> {im.size[0]}x{im.size[1]}  {os.path.getsize(p)//1024}KB")
