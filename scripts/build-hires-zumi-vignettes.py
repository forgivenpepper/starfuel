from collections import deque
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

# =============================================================================
# Yıldız Yakıtı — Museum-Grade Pure Watercolor Zumi Vignettes (860px Hi-Res)
# - Exact normalized master-sheet crops (ZERO neighboring cell slivers!)
# - Padded shadow blur (ZERO rectangular blur clipping!)
# - Connected-component stray speck cleanup
# - Tight, cohesive storybook vignette framing with soft watercolor ground pool
# =============================================================================

ROOT = Path(__file__).resolve().parent.parent
BRAIN = Path(r"C:\Users\ihsan\.gemini\antigravity\brain\0153b920-b844-45d1-afd9-c9a240efcbeb")
SPRITES = ROOT / "site" / "assets" / "sprites"

SHEET_ZUMI = BRAIN / "zumi_illustration_sheet_1796064523925.jpg"
SHEET_ROOM = BRAIN / "childrens_storybook_12_items_sheet_1796064525634.jpg"
SHEET_MARKET = BRAIN / "storybook_market_items_grid_1796064525615.jpg"
SHEET_KITCHEN = BRAIN / "breakfast_and_bedding_sheet_v3_1796064557886.jpg"


def cutout_white_bg(img: Image.Image, thresh: int = 232, soft_band: int = 28,
                    extra_seeds: list[tuple[float, float]] | None = None,
                    keep_largest_only: bool = True) -> Image.Image:
    """
    Removes pure & off-white paper background via perimeter flood-fill with
    2-pass anti-aliased edge defringing and optional stray-fragment removal.
    """
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    def is_white_bg(r, g, b):
        return r >= thresh and g >= thresh and b >= thresh and (max(r, g, b) - min(r, g, b)) <= 22

    visited = bytearray(w * h)
    q = deque()

    def seed(x, y):
        if 0 <= x < w and 0 <= y < h:
            idx = y * w + x
            if not visited[idx]:
                r, g, b, _ = px[x, y]
                if is_white_bg(r, g, b):
                    visited[idx] = 1
                    q.append((x, y))

    for x in range(w):
        seed(x, 0)
        seed(x, h - 1)
    for y in range(h):
        seed(0, y)
        seed(w - 1, y)

    if extra_seeds:
        for fx, fy in extra_seeds:
            seed(int(w * fx), int(h * fy))

    while q:
        x, y = q.popleft()
        px[x, y] = (255, 255, 255, 0)
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not visited[idx]:
                    r, g, b, _ = px[nx, ny]
                    if is_white_bg(r, g, b):
                        visited[idx] = 1
                        q.append((nx, ny))

    # Optional: drop disconnected tiny stray slivers from neighboring cells
    if keep_largest_only:
        comp_vis = bytearray(w * h)
        components = []
        for y in range(h):
            for x in range(w):
                idx = y * w + x
                if not comp_vis[idx] and px[x, y][3] > 20:
                    comp = []
                    cq = deque([(x, y)])
                    comp_vis[idx] = 1
                    while cq:
                        cx, cy = cq.popleft()
                        comp.append((cx, cy))
                        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                            if 0 <= nx < w and 0 <= ny < h:
                                nidx = ny * w + nx
                                if not comp_vis[nidx] and px[nx, ny][3] > 20:
                                    comp_vis[nidx] = 1
                                    cq.append((nx, ny))
                    components.append(comp)
        if len(components) > 1:
            components.sort(key=len, reverse=True)
            main_size = len(components[0])
            for comp in components[1:]:
                # Drop any detached fragment smaller than 18% of main subject
                if len(comp) < main_size * 0.18:
                    for cx, cy in comp:
                        px[cx, cy] = (255, 255, 255, 0)

    # 2-pass soft edge defringe so edges melt cleanly onto white/cream paper
    for _ in range(2):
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
                    sat = max(r, g, b) - min(r, g, b)
                    if lum > thresh - soft_band and sat < 30:
                        t = max(0.0, min(1.0, (thresh - lum) / float(soft_band)))
                        new_a = int(a * t * t)
                        updates.append((x, y, max(0, r - 8), max(0, g - 8), max(0, b - 8), new_a))
        for x, y, r, g, b, na in updates:
            px[x, y] = (r, g, b, na)

    bbox = rgba.getbbox()
    if bbox:
        pad = 4
        rgba = rgba.crop((max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(w, bbox[2] + pad), min(h, bbox[3] + pad)))
    return rgba


def crop_box(sheet_path: Path, box_norm: tuple[float, float, float, float],
             extra_seeds=None, thresh: int = 232, keep_largest_only: bool = True) -> Image.Image:
    im = Image.open(sheet_path).convert("RGB")
    w, h = im.size
    x1, y1, x2, y2 = box_norm
    crop = im.crop((int(w * x1), int(h * y1), int(w * x2), int(h * y2)))
    return cutout_white_bg(crop, thresh=thresh, extra_seeds=extra_seeds, keep_largest_only=keep_largest_only)


def place_prop(canvas: Image.Image, prop: Image.Image, max_size: int, xy: tuple[int, int],
               rot: float = 0.0, shadow_opacity: int = 44, shadow_blur: int = 18):
    im = prop.copy()
    im.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)
    if abs(rot) > 0.1:
        im = im.rotate(rot, expand=True, resample=Image.Resampling.BICUBIC)

    # Pad shadow layer generously BEFORE GaussianBlur -> ZERO rectangular clip edge!
    if shadow_opacity > 0:
        pad = shadow_blur * 3
        sw, sh_h = im.width + pad * 2, im.height + pad * 2
        sh = Image.new("RGBA", (sw, sh_h), (0, 0, 0, 0))
        a = im.split()[3].point(lambda v: int(v * shadow_opacity / 255))
        solid = Image.new("RGBA", im.size, (68, 52, 38, 255))
        solid.putalpha(a)
        sh.paste(solid, (pad, pad))
        sh = sh.filter(ImageFilter.GaussianBlur(shadow_blur))
        canvas.alpha_composite(sh, (xy[0] - pad + 5, xy[1] - pad + 10))

    canvas.alpha_composite(im, xy)


def paint_ground_pool(canvas: Image.Image, cx: int, cy: int, rx: int, ry: int, rgb=(224, 206, 178), alpha=48):
    """Paints a delicate tight watercolor ground shadow pool directly beneath a cluster."""
    pool = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(pool)
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(*rgb, alpha))
    pool = pool.filter(ImageFilter.GaussianBlur(34))
    canvas.alpha_composite(pool)


def save_vignette(canvas: Image.Image, name: str, max_dim: int = 860):
    bbox = canvas.getbbox()
    if bbox:
        pad = 14
        canvas = canvas.crop((
            max(0, bbox[0] - pad),
            max(0, bbox[1] - pad),
            min(canvas.width, bbox[2] + pad),
            min(canvas.height, bbox[3] + pad),
        ))
    canvas.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    r, g, b, a = canvas.split()
    rgb = Image.merge("RGB", (r, g, b))
    rgb = ImageEnhance.Color(rgb).enhance(1.06)
    rgb = ImageEnhance.Contrast(rgb).enhance(1.03)
    rgb = ImageEnhance.Sharpness(rgb).enhance(1.10)
    r2, g2, b2 = rgb.split()
    out = Image.merge("RGBA", (r2, g2, b2, a))
    out_path = SPRITES / name
    out.save(out_path, "PNG", optimize=True)
    print(f"  [OK] {out_path.name:20s} {out.size[0]}x{out.size[1]} RGBA ({out_path.stat().st_size/1024:.0f} KB)")


def main():
    print("Extracting spotless hi-res pure watercolor cutouts...")

    # Zumi master poses (2x2 sheet)
    zumi_wave = crop_box(SHEET_ZUMI, (0.04, 0.02, 0.46, 0.51))
    zumi_cheer = crop_box(SHEET_ZUMI, (0.54, 0.02, 0.96, 0.51))

    # Room master props (exact clean bounds — zero neighbor bleed!)
    laundry = crop_box(SHEET_ROOM, (0.03, 0.03, 0.30, 0.28))
    bookshelf = crop_box(SHEET_ROOM, (0.36, 0.02, 0.64, 0.29))
    storybook = crop_box(SHEET_ROOM, (0.68, 0.29, 0.98, 0.49), keep_largest_only=False)
    toy_rocket = crop_box(SHEET_ROOM, (0.04, 0.50, 0.30, 0.74))
    teddy = crop_box(SHEET_ROOM, (0.36, 0.50, 0.64, 0.74))
    ginger_cat = crop_box(SHEET_ROOM, (0.68, 0.74, 0.98, 0.98))

    # Market master props (3x3 sheet)
    milk_pink = crop_box(SHEET_MARKET, (0.06, 0.02, 0.28, 0.34))
    milk_blue = crop_box(SHEET_MARKET, (0.39, 0.02, 0.61, 0.34))
    cheese = crop_box(SHEET_MARKET, (0.67, 0.05, 0.96, 0.30))
    apple = crop_box(SHEET_MARKET, (0.05, 0.35, 0.29, 0.63))
    bread = crop_box(SHEET_MARKET, (0.34, 0.38, 0.66, 0.62))
    basket = crop_box(
        SHEET_MARKET, (0.33, 0.66, 0.67, 0.98),
        extra_seeds=[(0.50, 0.34), (0.45, 0.36), (0.55, 0.36)],
    )
    mushroom_lamp = crop_box(SHEET_MARKET, (0.70, 0.68, 0.97, 0.97))

    # Kitchen & bedding master props (3x2 sheet — exact wide skillet crop so handle is intact!)
    toaster = crop_box(SHEET_KITCHEN, (0.04, 0.10, 0.32, 0.46))
    skillet = crop_box(SHEET_KITCHEN, (0.35, 0.12, 0.70, 0.44))
    pitcher = crop_box(SHEET_KITCHEN, (0.70, 0.14, 0.97, 0.46))
    cheese_plate = crop_box(SHEET_KITCHEN, (0.03, 0.56, 0.33, 0.85))
    veggie_board = crop_box(SHEET_KITCHEN, (0.35, 0.56, 0.65, 0.85))
    cloud_quilt = crop_box(SHEET_KITCHEN, (0.66, 0.55, 0.98, 0.86))

    print("Composing 6 cohesive, spotless pure-watercolor Zumi vignettes...")

    # 1. ZUMI READING A MAGICAL STORYBOOK (zumi-reading.png)
    c = Image.new("RGBA", (960, 960), (0, 0, 0, 0))
    paint_ground_pool(c, 455, 650, 275, 48, rgb=(226, 206, 168), alpha=50)
    place_prop(c, bookshelf, 350, (470, 275), rot=2, shadow_opacity=34)
    place_prop(c, zumi_wave, 600, (170, 100), rot=0, shadow_opacity=40)
    place_prop(c, storybook, 540, (165, 435), rot=-2, shadow_opacity=54)
    save_vignette(c, "zumi-reading.png")

    # 2. ZUMI IN THE SUNNY KITCHEN (zumi-baking.png — zero fake vectors!)
    c = Image.new("RGBA", (980, 960), (0, 0, 0, 0))
    paint_ground_pool(c, 495, 790, 320, 58, rgb=(232, 204, 160), alpha=54)
    place_prop(c, zumi_cheer, 600, (215, 78), rot=0, shadow_opacity=40)
    place_prop(c, toaster, 295, (115, 455), rot=-4, shadow_opacity=44)
    place_prop(c, pitcher, 290, (585, 440), rot=4, shadow_opacity=44)
    place_prop(c, bread, 325, (235, 595), rot=-3, shadow_opacity=52)
    place_prop(c, skillet, 360, (445, 525), rot=5, shadow_opacity=54)
    save_vignette(c, "zumi-baking.png")

    # 3. ZUMI PREPARING A SPARKLING FRESH TABLE (zumi-dishes.png — zero fake vectors!)
    c = Image.new("RGBA", (980, 960), (0, 0, 0, 0))
    paint_ground_pool(c, 490, 785, 315, 56, rgb=(196, 218, 228), alpha=52)
    place_prop(c, zumi_wave, 600, (205, 78), rot=0, shadow_opacity=40)
    place_prop(c, pitcher, 295, (535, 385), rot=4, shadow_opacity=44)
    place_prop(c, veggie_board, 355, (155, 540), rot=-4, shadow_opacity=52)
    place_prop(c, cheese_plate, 370, (425, 560), rot=3, shadow_opacity=54)
    save_vignette(c, "zumi-dishes.png")

    # 4. ZUMI TIDYING TOYS & BEDROOM (zumi-tidying.png — tight & cohesive!)
    c = Image.new("RGBA", (980, 960), (0, 0, 0, 0))
    paint_ground_pool(c, 475, 710, 295, 50, rgb=(228, 208, 178), alpha=50)
    place_prop(c, laundry, 355, (485, 365), rot=2, shadow_opacity=38)
    place_prop(c, zumi_wave, 600, (175, 85), rot=0, shadow_opacity=40)
    place_prop(c, teddy, 355, (415, 445), rot=-6, shadow_opacity=54)
    place_prop(c, toy_rocket, 230, (125, 545), rot=-16, shadow_opacity=48)
    save_vignette(c, "zumi-tidying.png")

    # 5. ZUMI WITH HEALTHY FARM MARKET BASKET (zumi-market.png)
    c = Image.new("RGBA", (960, 960), (0, 0, 0, 0))
    paint_ground_pool(c, 485, 795, 305, 56, rgb=(202, 224, 198), alpha=52)
    place_prop(c, zumi_cheer, 600, (185, 68), rot=0, shadow_opacity=40)
    place_prop(c, milk_pink, 275, (265, 355), rot=-7, shadow_opacity=38)
    place_prop(c, milk_blue, 270, (410, 358), rot=6, shadow_opacity=38)
    place_prop(c, apple, 215, (535, 480), rot=7, shadow_opacity=44)
    place_prop(c, basket, 500, (215, 420), rot=0, shadow_opacity=56)
    place_prop(c, cheese, 220, (565, 630), rot=4, shadow_opacity=48)
    save_vignette(c, "zumi-market.png")

    # 6. ZUMI BEDTIME ROUTINE WITH MUSHROOM LAMP & CAT (zumi-bedtime.png)
    c = Image.new("RGBA", (980, 960), (0, 0, 0, 0))
    paint_ground_pool(c, 485, 785, 315, 56, rgb=(216, 202, 232), alpha=52)
    place_prop(c, mushroom_lamp, 340, (515, 345), rot=3, shadow_opacity=40)
    place_prop(c, zumi_wave, 600, (180, 75), rot=0, shadow_opacity=40)
    place_prop(c, cloud_quilt, 345, (115, 525), rot=-4, shadow_opacity=48)
    place_prop(c, ginger_cat, 395, (385, 535), rot=0, shadow_opacity=54)
    save_vignette(c, "zumi-bedtime.png")


if __name__ == "__main__":
    main()
