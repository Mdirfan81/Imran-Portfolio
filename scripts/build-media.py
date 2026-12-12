"""
Optimises the source stills in src/asserts into web derivatives (PDF §12 "Export").

    python -I scripts/build-media.py

Writes public/media/<id>_<size>.avif + .webp and public/og.jpg.
Masters stay untouched in src/asserts; nothing there is bundled by Vite.
Needs only Pillow (with WebP + AVIF support, Pillow >= 11).
"""
from pathlib import Path
from PIL import Image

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
