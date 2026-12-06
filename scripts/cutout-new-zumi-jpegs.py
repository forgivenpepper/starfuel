from collections import deque
from pathlib import Path
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "site" / "assets"
SPRITES = ASSETS / "sprites"
SCRATCH = Path(r"C:\Users\ihsan\.gemini\antigravity\brain\0153b920-b844-45d1-afd9-c9a240efcbeb\scratch")
SCRATCH.mkdir(parents=True, exist_ok=True)


def remove_white_bg_precision(
    src_path: Path,
    out_path: Path,
    extra_hole_seeds: list[tuple[float, float]] | None = None,
    white_thresh: int = 240,
    max_chroma: int = 14,
    soft_band: int = 34,
    max_dim: int = 860,
):
    """
    Precision perimeter + enclosed-gap flood-fill background remover tailored for
    hand-painted watercolor illustrations on pure white paper:
    - Preserves delicate golden star halos (chroma > max_chroma)
    - Preserves enclosed white objects (chef hat, cloud pillow, foam, teeth)
    - Clears pure-white gaps between limbs/boots when seeded
    - Smooth 2-pass anti-aliased alpha ramp eliminates white pixel fringe
    """
    im = Image.open(src_path).convert("RGBA")
    w, h = im.size
    px = im.load()

    def is_bg_white(r, g, b):
        return r >= white_thresh and g >= white_thresh and b >= white_thresh and (max(r, g, b) - min(r, g, b)) <= max_chroma

    visited = bytearray(w * h)
    q = deque()

    def seed(x, y):
        if 0 <= x < w and 0 <= y < h:
            idx = y * w + x
            if not visited[idx]:
                r, g, b, _ = px[x, y]
                if is_bg_white(r, g, b):
                    visited[idx] = 1
                    q.append((x, y))

    # Perimeter seeds
    for x in range(w):
        seed(x, 0)
        seed(x, h - 1)
    for y in range(h):
        seed(0, y)
        seed(w - 1, y)

    # Optional enclosed pure-white gap seeds (e.g. between arm and torso, between boots)
    if extra_hole_seeds:
        for fx, fy in extra_hole_seeds:
            sx, sy = int(w * fx), int(h * fy)
            # Search tiny 11x11 neighborhood in case exact pixel is slightly off
            for dy in range(-5, 6):
                for dx in range(-5, 6):
                    seed(sx + dx, sy + dy)

    while q:
        x, y = q.popleft()
        px[x, y] = (255, 255, 255, 0)
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not visited[idx]:
                    r, g, b, _ = px[nx, ny]
                    if is_bg_white(r, g, b):
                        visited[idx] = 1
                        q.append((nx, ny))

    # Also softly fade the outer edge of the faint warm yellow glow around the star antenna
    # by computing smooth alpha feathering on near-white boundary pixels (2 passes)
    for _ in range(3):
        updates = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                if (
                    px[x - 1, y][3] == 0
                    or px[x + 1, y][3] == 0
                    or px[x, y - 1][3] == 0
                    or px[x, y + 1][3] == 0
                ):
                    lum = (r + g + b) / 3.0
                    chroma = max(r, g, b) - min(r, g, b)
                    if lum > white_thresh - soft_band and chroma <= 28:
                        t = max(0.0, min(1.0, (white_thresh - lum) / float(soft_band)))
                        new_a = int(a * (t ** 1.6))
                        # Subtle edge defringe (prevent white premultiply halo on warm/dark BGs)
                        dr = max(0, r - 12)
                        dg = max(0, g - 12)
                        db = max(0, b - 12)
                        updates.append((x, y, dr, dg, db, new_a))
        for x, y, r, g, b, na in updates:
            px[x, y] = (r, g, b, na)

    # On kitap.jpeg, softly dissolve the faint pale cream smudge between floating stars
    # so only the crisp stars & watercolor aura remain cleanly translucent
    if src_path.name == "kitap.jpeg":
        for y in range(int(h * 0.24), int(h * 0.62)):
            for x in range(int(w * 0.56), int(w * 0.90)):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                lum = (r + g + b) / 3.0
                # Very pale warm wash pixels (>230 lum, low chroma) become softly translucent
                if lum > 228 and (max(r, g, b) - min(r, g, b)) < 38:
                    new_a = int(max(0, min(255, (246 - lum) / 18.0 * a * 0.65)))
                    px[x, y] = (r, g, b, new_a)

    # Tight crop with generous clean breathing margin
    bbox = im.getbbox()
    if bbox:
        pad = 16
        im = im.crop((
            max(0, bbox[0] - pad),
            max(0, bbox[1] - pad),
            min(w, bbox[2] + pad),
            min(h, bbox[3] + pad),
        ))

    im.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    im.save(out_path, "PNG", optimize=True)
    print(f"  [OK] {src_path.name:18s} -> {out_path.name:20s} {im.size[0]}x{im.size[1]} RGBA ({out_path.stat().st_size/1024:.0f} KB)")
    return im


def make_dark_bg_contact_sheet(images: list[tuple[str, Image.Image]], out_path: Path):
    """Renders all 6 cutouts over a dark charcoal background to inspect for any white fringe or missed holes."""
    cell = 340
    cols, rows = 3, 2
    sheet = Image.new("RGB", (cols * cell, rows * cell), (34, 34, 42))
    for i, (name, im) in enumerate(images):
        r, c = divmod(i, cols)
        thumb = im.copy()
        thumb.thumbnail((cell - 28, cell - 28), Image.Resampling.LANCZOS)
        ox = c * cell + (cell - thumb.width) // 2
        oy = r * cell + (cell - thumb.height) // 2
        sheet.paste(thumb, (ox, oy), thumb)
    sheet.save(out_path)
    print(f"  [CHECK] Saved dark-background QA sheet -> {out_path}")


def main():
    jobs = [
        # (source_name, target_sprite_name, extra_hole_seeds)
        ("kitap.jpeg", "zumi-reading.png", []),
        ("yemek.jpeg", "zumi-baking.png", [(0.54, 0.59), (0.37, 0.65)]),
        ("bulaşık.jpeg", "zumi-dishes.png", [(0.58, 0.56)]),
        ("room.jpeg", "zumi-tidying.png", [(0.45, 0.61), (0.43, 0.55)]),
        ("tooth-brush.jpeg", "zumi-brushing.png", [(0.26, 0.44), (0.64, 0.52)]),
        ("uyku.jpeg", "zumi-bedtime.png", []),
    ]

    qa_items = []
    print("Converting all 6 new Zumi JPEGs to clean transparent RGBA PNGs...")
    for src_name, out_name, seeds in jobs:
        src = ASSETS / src_name
        out = SPRITES / out_name
        im = remove_white_bg_precision(src, out, extra_hole_seeds=seeds)
        qa_items.append((out_name, im))

    make_dark_bg_contact_sheet(qa_items, SCRATCH / "zumi_cutouts_dark_qa.png")


if __name__ == "__main__":
    main()
