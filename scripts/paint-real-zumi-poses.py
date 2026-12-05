import importlib.util
import random
from collections import deque
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageFont

# =============================================================================
# Yıldız Yakıtı — Precision Watercolor Storybook Action Pose Painter (v2)
# Exact max_dim=900 region alignment + soft watercolor backrun + rosy cheeks +
# warm brown ink + true tucked-in sleeping Zumi!
# =============================================================================

ROOT = Path(__file__).resolve().parent.parent
BRAIN = Path(r"C:\Users\ihsan\.gemini\antigravity\brain\0153b920-b844-45d1-afd9-c9a240efcbeb")
SPRITES = ROOT / "site" / "assets" / "sprites"

P = {
    "zumi_skin": (166, 206, 174),
    "zumi_ear": (146, 190, 150),
    "zumi_scarf": (164, 98, 142),
    "zumi_scarf2": (146, 82, 126),
    "zumi_overalls": (234, 188, 110),
    "zumi_pocket": (214, 166, 90),
    "zumi_shirt": (246, 236, 212),
    "zumi_boot": (168, 124, 88),
    "zumi_sole": (124, 90, 64),
    "star_gold": (250, 214, 102),
    "moon_cream": (252, 232, 148),
    "teddy": (208, 152, 94),
    "teddy_belly": (236, 204, 156),
    "book_page": (252, 246, 228),
    "book_cover": (122, 168, 184),
    "cushion_rose": (232, 182, 188),
    "cushion_sky": (196, 216, 234),
    "rocket_body": (244, 236, 220),
    "rocket_copper": (204, 134, 88),
    "planet_lav": (196, 176, 224),
    "wood_warm": (212, 166, 116),
    "wood_dark": (182, 134, 88),
    "wicker": (216, 174, 116),
    "wicker2": (194, 150, 94),
    "toaster_mint": (168, 214, 192),
    "toast": (222, 166, 98),
    "pan_iron": (118, 122, 132),
    "egg_white": (252, 250, 244),
    "egg_yolk": (248, 184, 58),
    "milk": (248, 248, 250),
    "pitcher": (240, 244, 250),
    "flower_blue": (124, 168, 222),
    "apple_red": (224, 96, 86),
    "leaf_green": (132, 184, 114),
    "cheese": (248, 206, 94),
    "bread": (216, 158, 92),
    "quilt_blue": (180, 206, 230),
    "cloud_white": (248, 250, 254),
    "sock_pink": (232, 164, 176),
    "sock_cream": (248, 238, 222),
    "curtain_peach": (242, 204, 178),
    "sky_pale": (216, 236, 248),
    "awning_coral": (226, 126, 114),
    "awning_cream": (250, 242, 224),
    "grass": (176, 212, 148),
    "picnic_red": (236, 168, 162),
    "picnic_cream": (252, 246, 236),
    "cookie": (236, 192, 114),
    "mouth": (218, 128, 134),
    "white": (252, 252, 252),
    "counter_cream": (244, 238, 226),
}


def make_paper_grain(w: int, h: int) -> Image.Image:
    rng = random.Random(101)
    small = Image.new("L", (max(2, w // 3), max(2, h // 3)))
    small.putdata([rng.randint(114, 142) for _ in range(small.width * small.height)])
    return small.resize((w, h), Image.Resampling.BILINEAR)


def segment_image(img_path: Path, max_dim: int = 900, line_thresh: int = 175):
    gray = Image.open(img_path).convert("L")
    gray.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    w, h = gray.size
    px = gray.load()

    labels = [-1] * (w * h)
    regions = {}
    rid = 0

    for y in range(h):
        for x in range(w):
            idx = y * w + x
            if labels[idx] == -1 and px[x, y] >= line_thresh:
                q = deque([(x, y)])
                labels[idx] = rid
                pixels = []
                minx = maxx = x
                miny = maxy = y
                sx = sy = 0
                border = False
                while q:
                    cx, cy = q.popleft()
                    pixels.append((cx, cy))
                    sx += cx
                    sy += cy
                    if cx < minx: minx = cx
                    if cx > maxx: maxx = cx
                    if cy < miny: miny = cy
                    if cy > maxy: maxy = cy
                    if cx == 0 or cy == 0 or cx == w - 1 or cy == h - 1:
                        border = True
                    for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                        if 0 <= nx < w and 0 <= ny < h:
                            nidx = ny * w + nx
                            if labels[nidx] == -1 and px[nx, ny] >= line_thresh:
                                labels[nidx] = rid
                                q.append((nx, ny))
                area = len(pixels)
                regions[rid] = {
                    "id": rid,
                    "area": area,
                    "cx": sx / area / w,
                    "cy": sy / area / h,
                    "box": (minx / w, miny / h, maxx / w, maxy / h),
                    "border": border,
                    "pixels": pixels,
                }
                rid += 1
    return gray, labels, regions


def paint_watercolor_scene(
    img_path: Path,
    color_fn,
    cheeks: list[tuple[float, float, float]] | None = None,
    gold_spots: list[tuple[float, float, float]] | None = None,
    crop_norm: tuple[float, float, float, float] | None = None,
    out_name: str = "out.png",
    max_out: int = 840,
):
    # IMPORTANT: max_dim=900 matches map_*.png 1-to-1!
    gray, labels, regions = segment_image(img_path, max_dim=900)
    w, h = gray.size
    gpx = gray.load()

    color_img = Image.new("RGB", (w, h), (255, 255, 255))
    cpx = color_img.load()
    fg_mask = Image.new("L", (w, h), 0)
    mpx = fg_mask.load()
    edge_img = Image.new("L", (w, h), 255)
    epx = edge_img.load()

    bg_ids = set()
    for rid, r in regions.items():
        if r["border"]:
            bg_ids.add(rid)

    for rid, r in regions.items():
        if rid in bg_ids:
            continue
        col = color_fn(r)
        if col is None:
            bg_ids.add(rid)
            continue
        cr, cg, cb = col
        bx1, by1, bx2, by2 = r["box"]
        bw = max(0.01, bx2 - bx1)
        bh = max(0.01, by2 - by1)
        for x, y in r["pixels"]:
            gx = (x / w - bx1) / bw
            gy = (y / h - by1) / bh
            shade = 1.06 - 0.13 * (0.45 * gx + 0.55 * gy)
            cpx[x, y] = (
                max(0, min(255, int(cr * shade))),
                max(0, min(255, int(cg * shade))),
                max(0, min(255, int(cb * shade))),
            )
            mpx[x, y] = 255

    ink_mask = Image.new("L", (w, h), 0)
    ipx = ink_mask.load()
    for y in range(h):
        for x in range(w):
            v = gpx[x, y]
            if v < 215:
                ink_strength = int(max(0, min(255, (215 - v) * 255 / 155)))
                ipx[x, y] = ink_strength
                if ink_strength > 24:
                    mpx[x, y] = max(mpx[x, y], ink_strength)
                    epx[x, y] = 178

    color_spread = color_img.filter(ImageFilter.ModeFilter(3))
    backrun = edge_img.filter(ImageFilter.GaussianBlur(7))
    color_shaded = ImageChops.multiply(color_spread, backrun.convert("RGB"))
    color_img = Image.blend(color_spread, color_shaded, 0.34)

    grain = make_paper_grain(w, h)
    r_ch, g_ch, b_ch = color_img.split()
    mid = Image.new("L", (w, h), 128)
    out_rgb = []
    for ch in (r_ch, g_ch, b_ch):
        g_mod = ImageChops.add(ch, ImageChops.subtract(grain, mid))
        out_rgb.append(Image.blend(ch, g_mod, 0.30))
    color_img = Image.merge("RGB", tuple(out_rgb))

    rgba = color_img.convert("RGBA")

    # Optional warm golden wash over connected antenna star tips!
    if gold_spots:
        gs = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        gd = ImageDraw.Draw(gs)
        for sx, sy, sr in gold_spots:
            px_x, px_y, px_r = sx * w, sy * h, sr * w
            gd.ellipse([px_x - px_r, px_y - px_r, px_x + px_r, px_y + px_r], fill=(252, 214, 92, 235))
        gs = gs.filter(ImageFilter.GaussianBlur(5))
        # Clip gold spot strictly inside painted foreground
        rgba = Image.composite(Image.alpha_composite(rgba, gs), rgba, fg_mask)

    # Soft rosy watercolor cheeks on Zumi!
    if cheeks:
        blush = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        bd = ImageDraw.Draw(blush)
        for cx, cy, rad in cheeks:
            px_x, px_y, px_r = cx * w, cy * h, rad * w
            bd.ellipse([px_x - px_r, px_y - px_r * 0.72, px_x + px_r, px_y + px_r * 0.72], fill=(236, 128, 132, 125))
        blush = blush.filter(ImageFilter.GaussianBlur(14))
        rgba = Image.alpha_composite(rgba, blush)

    # Warm espresso-brown storybook ink outlines
    ink_layer = Image.new("RGBA", (w, h), (75, 54, 41, 255))
    soft_ink_alpha = ink_mask.point(lambda v: int(v * 0.90))
    ink_layer.putalpha(soft_ink_alpha)
    rgba = Image.alpha_composite(rgba, ink_layer)

    final_alpha = fg_mask.filter(ImageFilter.GaussianBlur(0.6))
    rgba.putalpha(final_alpha)

    if crop_norm:
        cx1, cy1, cx2, cy2 = crop_norm
        rgba = rgba.crop((int(w * cx1), int(h * cy1), int(w * cx2), int(h * cy2)))

    bbox = rgba.getbbox()
    if bbox:
        pad = 12
        rgba = rgba.crop((
            max(0, bbox[0] - pad),
            max(0, bbox[1] - pad),
            min(rgba.width, bbox[2] + pad),
            min(rgba.height, bbox[3] + pad),
        ))

    out_w, out_h = rgba.size
    canvas = Image.new("RGBA", (out_w + 40, out_h + 44), (0, 0, 0, 0))
    sh = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([out_w * 0.12, out_h - 14, out_w * 0.92, out_h + 28], fill=(92, 74, 58, 34))
    sh = sh.filter(ImageFilter.GaussianBlur(18))
    canvas.alpha_composite(sh)
    canvas.alpha_composite(rgba, (20, 12))

    canvas.thumbnail((max_out, max_out), Image.Resampling.LANCZOS)
    out_path = SPRITES / out_name
    canvas.save(out_path, "PNG", optimize=True)
    print(f"  [OK] {out_path.name:22s} {canvas.size[0]}x{canvas.size[1]} RGBA ({out_path.stat().st_size/1024:.0f} KB)")


# =============================================================================
# 1. ZUMI SITTING & READING STORYBOOK (08)
# =============================================================================
def build_reading():
    def color_08(r):
        cx, cy, rid = r["cx"], r["cy"], r["id"]
        if rid in (1, 2, 3) or (cy < 0.22 and cx > 0.58):
            return P["star_gold"]
        if rid == 16:
            return P["moon_cream"]
        if rid in (5, 9, 12, 13):
            return P["rocket_copper"]
        if rid == 6 or (0.62 < cx < 0.72 and 0.22 < cy < 0.31):
            return P["rocket_body"]
        if rid in (24, 26, 29):
            return P["planet_lav"] if rid != 24 else P["star_gold"]
        if rid in (20, 22):
            return P["white"]
        if rid in (31, 32):
            return P["mouth"]
        if rid == 4:
            return P["zumi_skin"]
        if rid == 18 or (0.17 < cx < 0.30 and 0.35 < cy < 0.45):
            return P["zumi_ear"]
        if rid in (33, 35, 36, 38, 39, 40, 41, 42, 43, 44) or (0.28 < cx < 0.56 and 0.47 < cy < 0.55):
            return P["zumi_scarf"] if rid % 2 == 0 else P["zumi_scarf2"]
        if rid == 34:
            return P["cushion_sky"]
        if rid == 87:
            return P["cushion_rose"]
        if rid in (51, 53, 55, 60, 71, 72, 73, 90, 93, 95):
            return P["teddy_belly"] if rid in (53, 55, 60, 73, 93, 95) else P["teddy"]
        if rid in (65, 66, 67, 70):
            return P["book_page"]
        if rid == 79:
            return P["book_cover"]
        if rid in (68, 69, 61):
            return P["zumi_skin"]
        if rid in (46, 47, 50):
            return P["zumi_shirt"]
        if rid in (48, 49, 52, 58, 59, 80, 78, 92, 94):
            return P["zumi_pocket"] if rid in (58, 59, 92, 94) else P["zumi_overalls"]
        if rid in (105, 115):
            return P["zumi_sole"]
        return P["zumi_boot"]

    paint_watercolor_scene(
        BRAIN / "08_sihirli_masal_kitabi_1796469888258.jpg",
        color_fn=color_08,
        cheeks=[(0.365, 0.425, 0.044), (0.535, 0.410, 0.042)],
        gold_spots=[(0.515, 0.180, 0.055)],
        out_name="zumi-reading.png",
    )


# =============================================================================
# 2. ZUMI COOKING SUNNY BREAKFAST (04)
# =============================================================================
def build_cooking():
    def color_04(r):
        cx, cy, rid = r["cx"], r["cy"], r["id"]
        # Window & curtains & smiling sun (warm cozy background!)
        if rid in (1, 10, 15, 23):
            return P["wood_warm"]
        if rid in (27, 28, 29, 30, 31, 32, 64, 65, 67, 68):
            return P["curtain_peach"]
        if rid == 45 or (0.14 < cx < 0.30 and 0.13 < cy < 0.27 and r["area"] < 4000):
            return P["star_gold"]
        if rid in (39, 57, 66):
            return P["cloud_white"]
        if rid in (33, 34, 35):
            return P["sky_pale"]
        if rid in (51, 52, 53):
            return P["wood_warm"]
        # Star antenna
        if rid == 40:
            return P["star_gold"]
        # Zumi head, ears, hand
        if rid == 38:
            return P["zumi_skin"]
        if 0.32 < cx < 0.74 and 0.27 < cy < 0.39 and r["area"] < 1400:
            if cx < 0.42 or cx > 0.64:
                return P["zumi_ear"]
            if 0.48 < cx < 0.58 and cy > 0.35:
                return P["mouth"]
            return P["white"]
        if rid == 72:
            return P["zumi_skin"]
        if rid in (79, 83, 89, 96, 111):
            return P["zumi_shirt"]
        # Scarf
        if 0.41 < cx < 0.64 and 0.39 < cy < 0.46:
            return P["zumi_scarf"] if rid % 2 == 0 else P["zumi_scarf2"]
        # Overalls
        if rid in (107, 108, 120, 126):
            return P["zumi_pocket"] if rid == 126 else P["zumi_overalls"]
        # Mint toaster & golden toast
        if rid in (106, 109, 114) or (0.14 < cx < 0.32 and 0.44 < cy < 0.50):
            return P["toast"]
        if rid in (125, 130, 163):
            return P["toaster_mint"]
        # Frying pans & sunny egg
        if rid == 169:
            return P["egg_yolk"]
        if rid in (151, 164):
            return P["egg_white"]
        if rid in (133, 144, 186, 191):
            return P["wood_dark"]
        if rid in (146, 149, 150, 152, 177, 187):
            return P["pan_iron"]
        # Glass of milk
        if rid in (116, 129):
            return P["sky_pale"]
        if rid in (140, 147):
            return P["milk"]
        # Floral milk pitcher
        if rid == 127:
            return P["flower_blue"]
        if rid in (100, 110):
            return P["milk"]
        if rid in (121, 124, 153) or (0.74 < cx < 0.90 and 0.46 < cy < 0.59):
            return P["pitcher"]
        # Red apples on plate
        if rid == 199:
            return P["pitcher"]
        if rid in (161, 165, 173, 180, 185):
            return P["apple_red"] if rid in (161, 185, 173) else P["book_page"]
        # Counter behind Zumi
        if rid in (84, 102, 103, 104, 115, 116, 117):
            return P["counter_cream"]
        # Wooden breakfast table
        if rid == 151 or (0.04 < cx < 0.96 and 0.55 < cy < 0.70):
            return P["wood_warm"]
        return P["wood_dark"]

    paint_watercolor_scene(
        BRAIN / "04_sabah_kahvaltisi_1796469962983.jpg",
        color_fn=color_04,
        cheeks=[(0.445, 0.355, 0.036), (0.615, 0.355, 0.036)],
        crop_norm=(0.02, 0.07, 0.98, 0.74),
        out_name="zumi-baking.png",
    )


# =============================================================================
# 3. ZUMI FOLDING LAUNDRY & TIDYING BEDROOM (03)
# =============================================================================
def build_tidying():
    def color_03(r):
        cx, cy, rid = r["cx"], r["cy"], r["id"]
        if rid == 2:
            return P["star_gold"]
        if rid == 1:
            return P["zumi_skin"]
        if rid == 5 or (0.31 < cx < 0.44 and 0.29 < cy < 0.40):
            return P["zumi_ear"]
        if rid in (3, 4, 6, 10, 11, 37, 39, 52, 63, 69, 83, 86):
            return P["wood_warm"]
        if rid in (9, 54, 55):
            return P["book_page"]
        if rid == 13:
            return P["cloud_white"]
        if rid in (20, 21, 22, 23, 25, 26, 28, 29, 32, 33, 34, 35, 36, 42, 46, 48, 51, 58, 66, 74, 78, 80):
            return P["zumi_scarf"] if rid % 2 == 0 else P["zumi_scarf2"]
        if rid in (38, 47, 70, 94):
            return P["star_gold"]
        if rid in (24, 30, 31, 45, 77, 104):
            return P["quilt_blue"]
        if rid in (82, 97, 105, 110, 118):
            return P["cushion_sky"] if rid in (82, 97) else P["cushion_rose"]
        if rid in (71, 75, 79, 87, 89, 143, 148):
            return P["zumi_skin"]
        if rid in (53, 57, 61):
            return P["zumi_shirt"]
        if rid in (59, 60, 65, 72, 76, 85, 127, 129):
            return P["zumi_pocket"] if rid in (65, 72, 127, 129) else P["zumi_overalls"]
        if rid == 121:
            return None
        if 0.37 < cx < 0.62 and 0.69 < cy < 0.81:
            return P["zumi_sole"] if rid in (212, 222) else P["zumi_boot"]
        if 0.56 < cx < 0.94 and 0.58 < cy < 0.82:
            return P["wicker"] if rid % 2 == 0 else P["wicker2"]
        if cx < 0.45 and cy > 0.72:
            return P["star_gold"] if rid in (228, 234, 247) else P["quilt_blue"]
        if cx > 0.70 and cy > 0.76:
            return P["sock_pink"] if rid % 2 == 0 else P["sock_cream"]
        return P["wood_warm"]

    paint_watercolor_scene(
        BRAIN / "03_camasir_yorgan_1796469881460.jpg",
        color_fn=color_03,
        cheeks=[(0.485, 0.375, 0.038), (0.655, 0.365, 0.038)],
        out_name="zumi-tidying.png",
    )


# =============================================================================
# 4. ZUMI SHOPPING AT NEIGHBORHOOD MARKET (06)
# =============================================================================
def build_market():
    def color_06(r):
        cx, cy, rid = r["cx"], r["cy"], r["id"]
        if rid in (20, 22, 23, 25, 29, 30, 39, 42, 43, 44, 45, 46, 57, 125, 126):
            return None
        if cy < 0.27:
            return P["wood_warm"] if rid == 1 else (P["awning_coral"] if rid % 2 == 0 else P["awning_cream"])
        if rid == 40:
            return P["star_gold"]
        if rid == 41:
            return P["book_page"]
        if rid in (80, 98, 99):
            return P["apple_red"]
        if rid == 36:
            return P["zumi_skin"]
        if rid == 50 or (0.16 < cx < 0.27 and 0.43 < cy < 0.52):
            return P["zumi_ear"]
        if rid in (104, 109, 123, 127, 129, 130, 132, 250):
            return P["sky_pale"] if rid in (104, 109, 127) else P["milk"]
        if (0.24 < cx < 0.51 and 0.52 < cy < 0.61) or rid in (175, 188, 207, 216, 219, 228, 242, 248, 253, 275):
            return P["zumi_scarf"] if rid % 2 == 0 else P["zumi_scarf2"]
        if cx > 0.51 and 0.51 < cy < 0.61:
            if rid in (181, 191, 200, 209, 213):
                return P["apple_red"]
            return P["leaf_green"] if cy < 0.56 else P["wood_warm"]
        if rid in (259, 260, 271, 277):
            return P["zumi_shirt"]
        if rid in (333, 338, 352, 355):
            return P["zumi_skin"]
        if rid in (267, 268, 280, 283, 301, 311, 401, 406, 425, 430):
            return P["zumi_pocket"] if rid in (301, 311, 425, 430) else P["zumi_overalls"]
        if 0.27 < cx < 0.53 and cy > 0.84:
            return P["zumi_sole"] if rid in (477, 478) else P["zumi_boot"]
        if 0.07 < cx < 0.34 and 0.72 < cy < 0.87:
            if rid in (381, 364):
                return P["leaf_green"]
            if rid in (386, 394):
                return P["apple_red"]
            return P["wicker"] if rid % 2 == 0 else P["wicker2"]
        if 0.52 < cx < 0.67 and 0.62 < cy < 0.73:
            return P["leaf_green"]
        if 0.67 < cx < 0.88 and 0.62 < cy < 0.73:
            return P["cheese"]
        return P["wood_warm"] if cy < 0.76 else P["wood_dark"]

    paint_watercolor_scene(
        BRAIN / "06_saglikli_market_v2_1796469975692.jpg",
        color_fn=color_06,
        cheeks=[(0.295, 0.485, 0.032), (0.455, 0.480, 0.032)],
        out_name="zumi-market.png",
    )


# =============================================================================
# 5. ZUMI SITTING AT PICNIC WITH TEDDY & HEALTHY FOOD (05)
# =============================================================================
def build_picnic():
    def color_05(r):
        cx, cy, rid = r["cx"], r["cy"], r["id"]
        if cy < 0.23:
            if cx > 0.70 and cy < 0.20:
                return P["star_gold"]
            return P["cloud_white"]
        if rid == 6 or (0.55 < cx < 0.64 and 0.20 < cy < 0.27):
            return P["star_gold"]
        if (cx < 0.23 or cx > 0.68) and 0.26 < cy < 0.54:
            if cy > 0.40:
                return P["leaf_green"]
            return P["star_gold"] if r["area"] < 420 else P["cloud_white"]
        if rid == 5:
            return P["zumi_skin"]
        if 0.22 < cx < 0.62 and 0.30 < cy < 0.47 and r["area"] < 4000:
            if cx < 0.34 or cx > 0.56:
                return P["zumi_ear"]
            return P["white"]
        if 0.56 < cx < 0.69 and 0.41 < cy < 0.55:
            return P["zumi_skin"]
        if 0.34 < cx < 0.58 and 0.46 < cy < 0.54:
            return P["zumi_scarf"] if rid % 2 == 0 else P["zumi_scarf2"]
        if 0.17 < cx < 0.41 and 0.49 < cy < 0.74:
            return P["teddy_belly"] if rid == 195 else P["teddy"]
        if rid == 106:
            return P["zumi_shirt"]
        if 0.38 < cx < 0.68 and 0.52 < cy < 0.74:
            if rid == 155:
                return P["zumi_pocket"]
            if cy > 0.63 and cx > 0.52:
                return P["zumi_boot"]
            return P["zumi_overalls"]
        if cx > 0.65 and 0.46 < cy < 0.68:
            return P["wicker"] if rid % 2 == 0 else P["wicker2"]
        if rid in (326, 299) or (0.05 < cx < 0.29 and 0.68 < cy < 0.78) or (0.74 < cx < 0.95 and 0.67 < cy < 0.76):
            return P["bread"]
        if cx < 0.30 and cy > 0.78:
            return P["apple_red"]
        if 0.28 < cx < 0.48 and 0.72 < cy < 0.85:
            return P["cheese"]
        if 0.51 < cx < 0.84 and 0.75 < cy < 0.87:
            return P["cookie"] if r["area"] < 2600 else P["pitcher"]
        if cy > 0.63:
            # Clean alternating checkerboard via grid parity
            gx = int(cx * 14)
            gy = int(cy * 14)
            return P["picnic_red"] if (gx + gy) % 2 == 0 else P["picnic_cream"]
        return P["grass"]

    paint_watercolor_scene(
        BRAIN / "05_yildiz_piknigi_1796469879659.jpg",
        color_fn=color_05,
        cheeks=[(0.375, 0.415, 0.036), (0.535, 0.415, 0.036)],
        gold_spots=[(0.592, 0.235, 0.048)],
        out_name="zumi-dishes.png",
    )


# =============================================================================
# 6. ZUMI SLEEPING PEACEFULLY UNDER QUILT ON CLOUD PILLOW (zumi-bedtime.png)
# =============================================================================
def build_sleeping():
    spec = importlib.util.spec_from_file_location("hires_mod", ROOT / "scripts" / "build-hires-zumi-vignettes.py")
    hires_mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(hires_mod)
    crop_box = hires_mod.crop_box
    place_prop = hires_mod.place_prop

    zumi_wave = crop_box(hires_mod.SHEET_ZUMI, (0.04, 0.02, 0.46, 0.51))
    ginger_cat = crop_box(hires_mod.SHEET_ROOM, (0.68, 0.74, 0.98, 0.98))
    mushroom_lamp = crop_box(hires_mod.SHEET_MARKET, (0.70, 0.68, 0.97, 0.97))
    cloud_quilt = crop_box(hires_mod.SHEET_KITCHEN, (0.66, 0.55, 0.98, 0.86))

    z_sleep = zumi_wave.copy()
    zw, zh = z_sleep.size
    # Sample clean sage skin from forehead & cover BOTH eyes completely (slightly wider!)
    skin_patch = z_sleep.crop((int(zw * 0.39), int(zh * 0.21), int(zw * 0.55), int(zh * 0.27)))
    for ex, ey, erx, ery in [(0.395, 0.324, 0.088, 0.064), (0.610, 0.314, 0.088, 0.064)]:
        pw, ph = int(zw * erx * 2), int(zh * ery * 2)
        patch = skin_patch.resize((pw, ph), Image.Resampling.BICUBIC)
        mask = Image.new("L", (pw, ph), 0)
        ImageDraw.Draw(mask).ellipse([2, 2, pw - 3, ph - 3], fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(5))
        patch.putalpha(mask)
        z_sleep.alpha_composite(patch, (int(zw * ex - pw / 2), int(zh * ey - ph / 2)))

    # Soft rosy cheek refresh & delicate closed sleeping eyelids
    blush = Image.new("RGBA", z_sleep.size, (0, 0, 0, 0))
    bd = ImageDraw.Draw(blush)
    bd.ellipse([zw * 0.28, zh * 0.35, zw * 0.42, zh * 0.42], fill=(228, 128, 132, 65))
    bd.ellipse([zw * 0.58, zh * 0.34, zw * 0.72, zh * 0.41], fill=(228, 128, 132, 65))
    blush = blush.filter(ImageFilter.GaussianBlur(7))
    z_sleep = Image.alpha_composite(z_sleep, blush)

    d = ImageDraw.Draw(z_sleep)
    ink = (66, 50, 40, 230)
    for ex, ey, rx, ry in [(0.395, 0.318, 0.052, 0.032), (0.608, 0.310, 0.050, 0.032)]:
        box = [zw * (ex - rx), zh * (ey - ry), zw * (ex + rx), zh * (ey + ry)]
        d.arc(box, 18, 162, fill=ink, width=4)

    # Keep ONLY Zumi's head + ears + star antenna + plum scarf (remove waving right hand & rolled map!)
    head_mask = Image.new("L", (zw, zh), 0)
    hd = ImageDraw.Draw(head_mask)
    # Star antenna + head + both ears + scarf oval
    hd.rectangle([int(zw * 0.32), 0, int(zw * 0.65), int(zh * 0.22)], fill=255)
    hd.ellipse([int(zw * 0.14), int(zh * 0.14), int(zw * 0.84), int(zh * 0.47)], fill=255)
    hd.ellipse([int(zw * 0.24), int(zh * 0.38), int(zw * 0.74), int(zh * 0.52)], fill=255)
    # Soft feather bottom so scarf tucks smoothly under quilt
    head_mask = head_mask.filter(ImageFilter.GaussianBlur(3))
    orig_a = z_sleep.split()[3]
    z_head = z_sleep.copy()
    z_head.putalpha(ImageChops.multiply(orig_a, head_mask))
    bbox_h = z_head.getbbox()
    if bbox_h:
        z_head = z_head.crop(bbox_h)

    cw, ch = cloud_quilt.size
    cloud_only = cloud_quilt.crop((0, 0, cw, int(ch * 0.56)))
    blanket_only = cloud_quilt.crop((0, int(ch * 0.40), cw, ch))

    c = Image.new("RGBA", (960, 820), (0, 0, 0, 0))
    glow = Image.new("RGBA", c.size, (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([475, 145, 870, 545], fill=(252, 224, 148, 72))
    glow = glow.filter(ImageFilter.GaussianBlur(52))
    c.alpha_composite(glow)

    pool = Image.new("RGBA", c.size, (0, 0, 0, 0))
    ImageDraw.Draw(pool).ellipse([115, 620, 830, 720], fill=(154, 136, 176, 48))
    pool = pool.filter(ImageFilter.GaussianBlur(28))
    c.alpha_composite(pool)

    place_prop(c, mushroom_lamp, 330, (550, 200), rot=3, shadow_opacity=36)
    place_prop(c, cloud_only, 430, (92, 285), rot=-8, shadow_opacity=34)
    place_prop(c, z_head, 365, (158, 175), rot=-16, shadow_opacity=34)
    place_prop(c, blanket_only, 520, (82, 392), rot=-3, shadow_opacity=48)
    place_prop(c, ginger_cat, 365, (462, 435), rot=0, shadow_opacity=52)

    zd = ImageDraw.Draw(c)
    try:
        f1 = ImageFont.truetype(r"C:\Windows\Fonts\Candarab.ttf", 48)
        f2 = ImageFont.truetype(r"C:\Windows\Fonts\Candarab.ttf", 36)
        f3 = ImageFont.truetype(r"C:\Windows\Fonts\Candarab.ttf", 28)
    except Exception:
        f1 = f2 = f3 = ImageFont.load_default()
    zd.text((385, 170), "z", font=f3, fill=(196, 152, 72, 210))
    zd.text((425, 124), "z", font=f2, fill=(196, 152, 72, 225))
    zd.text((470, 72), "Z", font=f1, fill=(196, 152, 72, 235))

    bbox = c.getbbox()
    if bbox:
        pad = 14
        c = c.crop((max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(c.width, bbox[2] + pad), min(c.height, bbox[3] + pad)))
    c.thumbnail((840, 840), Image.Resampling.LANCZOS)
    out_path = SPRITES / "zumi-bedtime.png"
    c.save(out_path, "PNG", optimize=True)
    print(f"  [OK] {out_path.name:22s} {c.size[0]}x{c.size[1]} RGBA ({out_path.stat().st_size/1024:.0f} KB)")


if __name__ == "__main__":
    print("Polishing all 6 TRUE Zumi watercolor action poses...")
    build_reading()
    build_cooking()
    build_tidying()
    build_market()
    build_picnic()
    build_sleeping()
    print("Done!")
