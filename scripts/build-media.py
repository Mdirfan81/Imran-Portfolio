"""
Optimises the source stills in src/asserts into web derivatives (PDF §12 "Export").

    python -I scripts/build-media.py            # everything
    python -I scripts/build-media.py --covers   # project covers only

Writes public/media/<id>_<size>.avif + .webp and public/og.jpg.
Masters stay untouched in src/asserts; nothing there is bundled by Vite.
Needs only Pillow (with WebP + AVIF support, Pillow >= 11).
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src" / "asserts"
OUT = ROOT / "public" / "media"
OUT.mkdir(parents=True, exist_ok=True)

# id: (source file, x-centre of the subject for the 9:16 crop, or None for no mobile crop)
STILLS = {
    "k0": ("1.jpg", 0.50),
    "k1": ("2.jpg", 0.70),
    "k2": ("k2.jpg", 0.75),
    "k4": ("k4.jpg", 0.52),
    "k5": ("k5.jpg", 0.73),
    "v1": ("v1.jpg", 0.55),
    "t1": ("t1.jpg", None),
    "j1": ("j1.jpg", 0.50),
    "o1": ("o1.jpg", None),
}
# Illustrative sector covers: card sizes only.
COVERS = {"s1": "s1.jpg", "s2": "s2.jpg"}

# Project card covers, framed to the 16:9 card.
#   ("fit", None)  whole image, centred on a blurred, darkened copy of itself
#                  (for tall towers that must not lose their top or base)
#   ("crop", y)    16:9 band centred at y (0-1 of the height)
PROJECT_COVERS = {
    "c-120-sky-height": ("120 sky.jpg", "fit", None),
    "c-m3m-crown": ("M3M crown.jpg", "crop", 0.56),
    "c-rustomjee-crescent": ("crescent.jpg", "fit", None),
    "c-elysium-stargate": ("data center.jpg", "crop", 0.52),
    "c-g2-rebar-model": ("g+2 rebar model.jpg", "crop", 0.5),
    "c-kolshet-forestville": ("kolshet.jpg", "fit", None),
    "c-lodha-marq": ("lodha.jpg", "fit", None),
}


def save(img: Image.Image, stem: str, avif_q: int = 52, webp_q: int = 78) -> None:
    img = img.convert("RGB")
    img.save(OUT / f"{stem}.avif", "AVIF", quality=avif_q, speed=6)
    img.save(OUT / f"{stem}.webp", "WEBP", quality=webp_q, method=6)
    sizes = [(OUT / f"{stem}.{e}").stat().st_size // 1024 for e in ("avif", "webp")]
    print(f"  {stem:<10} {img.size[0]}x{img.size[1]}  avif {sizes[0]} KB  webp {sizes[1]} KB")


def resize_w(img: Image.Image, width: int) -> Image.Image:
    if img.width <= width:
        return img.copy()
    return img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)


def crop_9x16(img: Image.Image, centre: float, height: int) -> Image.Image:
    w = round(img.height * 9 / 16)
    x = min(max(0, round(img.width * centre - w / 2)), img.width - w)
    part = img.crop((x, 0, x + w, img.height))
    return part.resize((round(height * 9 / 16), height), Image.LANCZOS)


def frame_16x9(img: Image.Image, mode: str, centre: float | None, width: int = 1600) -> Image.Image:
    img = img.convert("RGB")
    height = round(width * 9 / 16)
    if mode == "crop":
        w, h = img.width, round(img.width * 9 / 16)
        if h > img.height:  # wider than 16:9: trim the sides instead
            w, h = round(img.height * 16 / 9), img.height
        x = (img.width - w) // 2
        y = min(max(0, round(img.height * (centre or 0.5) - h / 2)), img.height - h)
        return img.crop((x, y, x + w, y + h)).resize((width, height), Image.LANCZOS)
    # fit: the image's own edge colour, row by row, continued out to the
    # frame edges; the sharp image sits in front with wide feathered sides.
    fg = img.resize((round(img.width * height / img.height), height), Image.LANCZOS)
    strip = max(4, fg.width // 40)
    edges = Image.new("RGB", (strip * 2, height))
    edges.paste(fg.crop((0, 0, strip, height)), (0, 0))
    edges.paste(fg.crop((fg.width - strip, 0, fg.width, height)), (strip, 0))
    column = edges.resize((1, height), Image.BOX).filter(ImageFilter.GaussianBlur(12))
    bg = column.resize((width, height), Image.NEAREST)
    # Pull toward the overall edge colour so bright ground lines don't streak.
    flat = Image.new("RGB", (width, height), edges.resize((1, 1), Image.BOX).getpixel((0, 0)))
    bg = Image.blend(bg, flat, 0.6)
    feather = max(8, fg.width // 5)
    mask = Image.new("L", fg.size, 255)
    draw = ImageDraw.Draw(mask)
    for i in range(feather):
        u = i / feather
        a = round(255 * u * u * (3 - 2 * u))
        draw.line([(i, 0), (i, fg.height)], fill=a)
        draw.line([(fg.width - 1 - i, 0), (fg.width - 1 - i, fg.height)], fill=a)
    bg.paste(fg, ((width - fg.width) // 2, 0), mask)
    return bg


for key, (name, mode, centre) in PROJECT_COVERS.items():
    src = Image.open(SRC / name)
    print(name)
    framed = frame_16x9(src, mode, centre)
    save(framed, f"{key}_1600")
    save(resize_w(framed, 800), f"{key}_800", avif_q=48, webp_q=72)

if "--covers" in sys.argv:
    sys.exit(0)

for key, (name, centre) in STILLS.items():
    src = Image.open(SRC / name)
    print(name)
    save(resize_w(src, 1920), f"{key}_1920")
    save(resize_w(src, 960), f"{key}_960")
    if centre is not None:
        save(crop_9x16(src, centre, 1280), f"{key}_m")

for key, name in COVERS.items():
    src = Image.open(SRC / name)
    print(name)
    save(resize_w(src, 1600), f"{key}_1600")
    save(resize_w(src, 800), f"{key}_800", avif_q=48, webp_q=72)

# Open Graph banner: 1200x630 JPEG (best crawler support).
o1 = Image.open(SRC / "o1.jpg").convert("RGB")
target = 1200 / 630
h = round(o1.width / target)
y = max(0, (o1.height - h) // 2)
og = o1.crop((0, y, o1.width, y + h)).resize((1200, 630), Image.LANCZOS)
og.save(ROOT / "public" / "og.jpg", "JPEG", quality=82, optimize=True, progressive=True)
print("og.jpg", (ROOT / "public" / "og.jpg").stat().st_size // 1024, "KB")
