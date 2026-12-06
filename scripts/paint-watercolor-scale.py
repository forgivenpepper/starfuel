"""
Generates authentic hand-painted storybook watercolor-gouache RGBA PNG sprites
for the Vintage Brass Market Balance Scale, matching `apple.png`, `bread.png`,
`shopping-basket.png`, and `market-3d.jpg`.

Artistic fidelity details:
- Fine warm sepia ink outlines (not thick blurry borders)
- Rich watercolor pigment variation: sunlit cream-gold -> honey ochre -> burnt sienna shadow
- Crisp cream gouache specular brush highlights & subtle watercolor paper granulation
- Seamless hammered brass saucer pans (back interior + overlapping front lip)
- Hand-painted sunlit market counter backdrop with soft watercolor botanical washes
"""

import os
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT_DIR = os.path.join("public", "assets", "sprites")
os.makedirs(OUT_DIR, exist_ok=True)


def make_fbm(h: int, w: int, seed: int = 42, octaves=(4, 9, 20, 46)) -> np.ndarray:
    rng = np.random.default_rng(seed)
    acc = np.zeros((h, w), dtype=np.float32)
    weight_sum = 0.0
    for idx, freq in enumerate(octaves):
        gh = max(2, freq)
        gw = max(2, int(freq * w / h))
        grid = rng.random((gh, gw), dtype=np.float32)
        im = Image.fromarray((grid * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
        layer = np.asarray(im, dtype=np.float32) / 255.0
        amp = 0.52 ** idx
        acc += layer * amp
        weight_sum += amp
    acc /= weight_sum
    return acc


def make_paper_grain(h: int, w: int, seed: int = 77) -> np.ndarray:
    rng = np.random.default_rng(seed)
    fine = rng.normal(0.0, 1.0, (h, w)).astype(np.float32)
    im = Image.fromarray(np.clip((fine * 0.25 + 0.5) * 255, 0, 255).astype(np.uint8))
    im = im.filter(ImageFilter.GaussianBlur(0.55))
    coarse = make_fbm(h, w, seed + 13, octaves=(14, 32, 72))
    return (np.asarray(im, dtype=np.float32) / 255.0 - 0.5) * 0.62 + (coarse - 0.5) * 0.38


def watercolor_shader(
    mask_im: Image.Image,
    base_rgb: tuple,
    light_rgb: tuple,
    dark_rgb: tuple,
    warm_accent_rgb: tuple = None,
    outline_rgb: tuple = (74, 42, 18),
    seed: int = 10,
    light_dir=(-0.58, -0.62),
    spec_strength: float = 0.72,
    outline_width: float = 1.6,
    wet_edge: float = 0.36,
) -> Image.Image:
    w, h = mask_im.size
    alpha = np.asarray(mask_im.convert("L"), dtype=np.float32) / 255.0

    # Organic hand-drawn watercolor brush wobble
    fbm_x = (make_fbm(h, w, seed + 1, octaves=(6, 16, 32)) - 0.5) * 1.9
    fbm_y = (make_fbm(h, w, seed + 2, octaves=(6, 16, 32)) - 0.5) * 1.9
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    sx = np.clip(xx + fbm_x, 0, w - 1)
    sy = np.clip(yy + fbm_y, 0, h - 1)
    x0 = np.floor(sx).astype(np.int32)
    y0 = np.floor(sy).astype(np.int32)
    x1 = np.clip(x0 + 1, 0, w - 1)
    y1 = np.clip(y0 + 1, 0, h - 1)
    fx = sx - x0
    fy = sy - y0
    a = (
        alpha[y0, x0] * (1 - fx) * (1 - fy)
        + alpha[y0, x1] * fx * (1 - fy)
        + alpha[y1, x0] * (1 - fx) * fy
        + alpha[y1, x1] * fx * fy
    )
    a_im = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))

    # Multi-scale 3D height dome for lush gouache volume
    blur_near = np.asarray(a_im.filter(ImageFilter.GaussianBlur(3.5)), dtype=np.float32) / 255.0
    blur_mid = np.asarray(a_im.filter(ImageFilter.GaussianBlur(11.0)), dtype=np.float32) / 255.0
    blur_far = np.asarray(a_im.filter(ImageFilter.GaussianBlur(24.0)), dtype=np.float32) / 255.0
    height = np.clip(blur_near * 0.40 + blur_mid * 0.36 + blur_far * 0.24, 0.0, 1.0)

    gy, gx = np.gradient(height * 26.0)
    nz = np.ones_like(gx)
    norm = np.sqrt(gx * gx + gy * gy + nz * nz) + 1e-6
    nx, ny, nz = -gx / norm, -gy / norm, nz / norm

    lx, ly = light_dir
    lz = 0.70
    lnorm = math.sqrt(lx * lx + ly * ly + lz * lz)
    lx, ly, lz = lx / lnorm, ly / lnorm, lz / lnorm

    diff = np.clip(nx * lx + ny * ly + nz * lz, 0.0, 1.0)
    # Warm rim bounce light from bottom-right wooden counter
    bounce = np.clip(nx * 0.45 + ny * 0.65 + nz * 0.2, 0.0, 1.0) * 0.22

    # Crisp gouache specular sheen
    hx, hy, hz = lx, ly, lz + 1.0
    hnorm = math.sqrt(hx * hx + hy * hy + hz * hz)
    hx, hy, hz = hx / hnorm, hy / hnorm, hz / hnorm
    spec_broad = np.power(np.clip(nx * hx + ny * hy + nz * hz, 0.0, 1.0), 10.0) * (spec_strength * 0.45)
    spec_sharp = np.power(np.clip(nx * hx + ny * hy + nz * hz, 0.0, 1.0), 34.0) * (spec_strength * 0.85)

    # Authentic wet watercolor pigment blooms + paper tooth
    gran = make_fbm(h, w, seed + 5, octaves=(5, 13, 30, 68))
    wash = make_fbm(h, w, seed + 17, octaves=(3, 7, 15))
    paper = make_paper_grain(h, w, seed + 9)

    # Darkened wet-edge pigment ring just inside the contour
    edge_band = np.clip(a * (1.0 - blur_near) * 2.8, 0.0, 1.0)
    t = np.clip(
        diff * 0.88 + bounce + (gran - 0.5) * 0.28 + (wash - 0.5) * 0.18 + paper * 0.14 - edge_band * wet_edge,
        0.0,
        1.0,
    )

    base = np.array(base_rgb, dtype=np.float32)
    light = np.array(light_rgb, dtype=np.float32)
    dark = np.array(dark_rgb, dtype=np.float32)

    low_m = t < 0.50
    t_low = np.clip(t / 0.50, 0.0, 1.0)[..., None]
    t_hi = np.clip((t - 0.50) / 0.50, 0.0, 1.0)[..., None]
    rgb = np.where(low_m[..., None], dark * (1 - t_low) + base * t_low, base * (1 - t_hi) + light * t_hi)

    # Optional warm burnt-sienna watercolor undertone variation
    if warm_accent_rgb is not None:
        acc_col = np.array(warm_accent_rgb, dtype=np.float32)
        acc_w = np.clip((wash - 0.42) * 0.55 * (1.0 - diff * 0.6), 0.0, 0.35)[..., None]
        rgb = rgb * (1.0 - acc_w) + acc_col * acc_w

    # Gouache warm cream specular highlight + cold-press paper tooth
    cream = np.array([255.0, 250.0, 232.0], dtype=np.float32)
    spec_w = np.clip((spec_broad + spec_sharp) * (0.78 + 0.44 * gran), 0.0, 0.90)[..., None]
    rgb = rgb * (1.0 - spec_w) + cream * spec_w
    rgb = rgb + (paper[..., None] * 24.0)

    # Delicate hand-inked sepia pen outline (fine & crisp like apple.png & shopping-basket.png!)
    if outline_width > 0:
        dil = np.asarray(
            a_im.filter(ImageFilter.MaxFilter(max(3, int(outline_width * 2) | 1)))
            .filter(ImageFilter.GaussianBlur(0.55)),
            dtype=np.float32,
        ) / 255.0
        ero = np.asarray(
            a_im.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.55)),
            dtype=np.float32,
        ) / 255.0
        stroke = np.clip((dil - ero) * (0.78 + 0.4 * gran), 0.0, 0.95)
        out_col = np.array(outline_rgb, dtype=np.float32)
        final_alpha = np.clip(np.maximum(a, dil * 0.94), 0.0, 1.0)
        ink_w = (stroke * 0.78)[..., None]
        rgb = rgb * (1.0 - ink_w) + out_col * ink_w
    else:
        final_alpha = a

    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    rgba[..., 3] = np.clip(final_alpha * 255, 0, 255).astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def draw_beaded_chain(canvas: Image.Image, p1, p2, bead_r=3.0, seed=101):
    x1, y1 = p1
    x2, y2 = p2
    dist = math.hypot(x2 - x1, y2 - y1)
    steps = max(5, int(dist / (bead_r * 2.15)))
    w, h = canvas.size
    m = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(m)
    rng = np.random.default_rng(seed)
    for i in range(steps + 1):
        t = i / steps
        jx = float(rng.uniform(-0.45, 0.45))
        jy = float(rng.uniform(-0.45, 0.45))
        cx = x1 + (x2 - x1) * t + jx
        cy = y1 + (y2 - y1) * t + jy
        r = bead_r * (0.9 + float(rng.uniform(0, 0.16)))
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=255)
    shaded = watercolor_shader(
        m,
        base_rgb=(190, 158, 108),
        light_rgb=(254, 244, 214),
        dark_rgb=(98, 70, 38),
        outline_rgb=(68, 44, 22),
        seed=seed,
        spec_strength=0.7,
        outline_width=1.0,
    )
    canvas.alpha_composite(shaded)


# ==============================================================================
# 1. PAINT SCULPTED WATERCOLOR PEDESTAL + COLUMN + PORCELAIN DIAL (520x440)
# ==============================================================================
def build_scale_pedestal() -> Image.Image:
    W, H = 520, 440
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cx = W // 2

    # Soft wet-on-wet watercolor puddle shadow under pedestal (matches apple.png!)
    shad = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shad)
    sd.ellipse((cx - 118, 372, cx + 118, 412), fill=(96, 68, 42, 68))
    shad = shad.filter(ImageFilter.GaussianBlur(6.5))
    canvas.alpha_composite(shad)

    # Smooth sculpted antique brass pedestal + tapered turned column
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    # Continuous smooth bell-dome base (NO notches!)
    pts_base = []
    for i in range(41):
        t = i / 40.0
        angle = math.pi * (1.0 - t)
        rx = 104
        ry = 48
        pts_base.append((cx + math.cos(angle) * rx, 378 - math.sin(angle) * ry))
    pts_base += [(cx + 104, 388), (cx - 104, 388)]
    d.polygon(pts_base, fill=255)
    d.ellipse((cx - 104, 368, cx + 104, 404), fill=255)
    # Smooth turned collar at base of column
    d.ellipse((cx - 42, 316, cx + 42, 344), fill=255)
    # Tapered antique brass column
    d.polygon([(cx - 21, 330), (cx - 14, 84), (cx + 14, 84), (cx + 21, 330)], fill=255)
    # Upper ornamental turned collar
    d.ellipse((cx - 22, 146, cx + 22, 166), fill=255)
    # Acorn finial crown
    d.ellipse((cx - 19, 44, cx + 19, 86), fill=255)
    d.ellipse((cx - 10, 30, cx + 10, 50), fill=255)

    brass_pedestal = watercolor_shader(
        m,
        base_rgb=(216, 154, 52),
        light_rgb=(255, 236, 158),
        dark_rgb=(124, 72, 18),
        warm_accent_rgb=(188, 98, 28),
        outline_rgb=(76, 44, 18),
        seed=21,
        spec_strength=0.78,
        outline_width=1.6,
        wet_edge=0.38,
    )
    canvas.alpha_composite(brass_pedestal)

    # Brass outer bezel for porcelain dial
    dial_y = 250
    bm = Image.new("L", (W, H), 0)
    bd = ImageDraw.Draw(bm)
    bd.ellipse((cx - 64, dial_y - 64, cx + 64, dial_y + 64), fill=255)
    bezel = watercolor_shader(
        bm,
        base_rgb=(214, 150, 48),
        light_rgb=(255, 238, 166),
        dark_rgb=(120, 70, 18),
        warm_accent_rgb=(184, 96, 26),
        outline_rgb=(76, 44, 18),
        seed=35,
        spec_strength=0.75,
        outline_width=1.6,
    )
    canvas.alpha_composite(bezel)

    # Ivory watercolor porcelain dial face
    fm = Image.new("L", (W, H), 0)
    fd = ImageDraw.Draw(fm)
    fd.ellipse((cx - 53, dial_y - 53, cx + 53, dial_y + 53), fill=255)
    face = watercolor_shader(
        fm,
        base_rgb=(252, 245, 228),
        light_rgb=(255, 253, 248),
        dark_rgb=(224, 204, 172),
        outline_rgb=(138, 96, 48),
        seed=44,
        spec_strength=0.40,
        outline_width=1.2,
        wet_edge=0.22,
    )
    canvas.alpha_composite(face)

    # Hand-inked sepia dial ticks & watercolor sage green arc
    ticks_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    td = ImageDraw.Draw(ticks_layer)
    for deg in range(25, 102, 2):
        rad = math.radians(deg - 90)
        x = cx + math.cos(rad) * 41
        y = dial_y + math.sin(rad) * 41
        td.ellipse((x - 4.0, y - 4.0, x + 4.0, y + 4.0), fill=(96, 182, 132, 118))
    ticks_layer = ticks_layer.filter(ImageFilter.GaussianBlur(1.4))
    td2 = ImageDraw.Draw(ticks_layer)
    for deg in (-105, -70, -35, 0, 35, 70, 105):
        rad = math.radians(deg - 90)
        x1 = cx + math.cos(rad) * 35
        y1 = dial_y + math.sin(rad) * 35
        x2 = cx + math.cos(rad) * 45
        y2 = dial_y + math.sin(rad) * 45
        td2.line((x1, y1, x2, y2), fill=(92, 58, 28, 220), width=3)
    canvas.alpha_composite(ticks_layer)

    return canvas


# ==============================================================================
# 2. PAINT SCULPTED ANTIQUE BRASS CROSSBEAM (520x120)
# ==============================================================================
def build_scale_beam() -> Image.Image:
    W, H = 520, 120
    cx, cy = W // 2, H // 2
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)

    pts = []
    for i in range(61):
        u = (i / 60.0) * 2.0 - 1.0
        x = cx + u * 204
        arch = -11 * math.cos(u * math.pi * 0.5) - 5 * (1 - u * u)
        half_thick = 13.5 * (1.0 - 0.38 * abs(u)) + 4.0 * math.exp(-((abs(u) - 0.96) ** 2) / 0.015)
        pts.append((x, cy + arch - half_thick))
    for i in range(60, -1, -1):
        u = (i / 60.0) * 2.0 - 1.0
        x = cx + u * 204
        arch = -11 * math.cos(u * math.pi * 0.5) - 5 * (1 - u * u)
        half_thick = 12.5 * (1.0 - 0.38 * abs(u)) + 4.0 * math.exp(-((abs(u) - 0.96) ** 2) / 0.015)
        pts.append((x, cy + arch + half_thick))
    d.polygon(pts, fill=255)

    d.ellipse((cx - 210 - 13, cy - 13, cx - 210 + 13, cy + 13), fill=255)
    d.ellipse((cx + 210 - 13, cy - 13, cx + 210 + 13, cy + 13), fill=255)
    d.ellipse((cx - 21, cy - 24, cx + 21, cy + 18), fill=255)

    return watercolor_shader(
        m,
        base_rgb=(220, 158, 54),
        light_rgb=(255, 238, 168),
        dark_rgb=(126, 74, 18),
        warm_accent_rgb=(190, 98, 28),
        outline_rgb=(76, 44, 18),
        seed=52,
        spec_strength=0.78,
        outline_width=1.6,
        wet_edge=0.36,
    )


# ==============================================================================
# 3. PAINT SEAMLESS HAMMERED BRASS PANS (BACK+CHAINS & FRONT BOWL LIP) (240x240)
# ==============================================================================
def build_scale_pans() -> tuple[Image.Image, Image.Image]:
    W, H = 240, 240
    cx = W // 2
    hook = (cx, 16)
    pan_y = 166

    back = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw_beaded_chain(back, hook, (cx - 78, pan_y), bead_r=3.0, seed=81)
    draw_beaded_chain(back, hook, (cx + 78, pan_y), bead_r=3.0, seed=82)
    draw_beaded_chain(back, hook, (cx, pan_y - 2), bead_r=2.4, seed=83)

    # Full warm sunlit hammered brass pan interior
    im_mask = Image.new("L", (W, H), 0)
    idraw = ImageDraw.Draw(im_mask)
    idraw.ellipse((cx - 84, pan_y - 16, cx + 84, pan_y + 22), fill=255)
    inner_pan = watercolor_shader(
        im_mask,
        base_rgb=(232, 182, 74),
        light_rgb=(255, 246, 194),
        dark_rgb=(146, 92, 26),
        warm_accent_rgb=(204, 126, 38),
        outline_rgb=(78, 46, 18),
        seed=91,
        light_dir=(0.2, -0.82),
        spec_strength=0.52,
        outline_width=1.4,
    )
    back.alpha_composite(inner_pan)

    # Seamless front bowl lip (overlaps pan_y cleanly with zero gap!)
    fm = Image.new("L", (W, H), 0)
    fd = ImageDraw.Draw(fm)
    fd.pieslice((cx - 86, pan_y - 28, cx + 86, pan_y + 54), 0, 180, fill=255)
    # Soft curved cutout on upper front edge so produce nestles deep inside the saucer
    fd.ellipse((cx - 80, pan_y - 16, cx + 80, pan_y + 6), fill=0)
    front_lip = watercolor_shader(
        fm,
        base_rgb=(214, 150, 48),
        light_rgb=(255, 234, 152),
        dark_rgb=(118, 68, 16),
        warm_accent_rgb=(186, 94, 24),
        outline_rgb=(76, 44, 18),
        seed=96,
        spec_strength=0.78,
        outline_width=1.6,
        wet_edge=0.40,
    )
    return back, front_lip


# ==============================================================================
# 4. PAINT ANTIQUE CAST-IRON / BRONZE SHOPKEEPER WEIGHT (160x180)
# ==============================================================================
def build_scale_weight() -> Image.Image:
    W, H = 160, 180
    cx = W // 2
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    d.rounded_rectangle((cx - 42, 68, cx + 42, 154), radius=16, fill=255)
    d.ellipse((cx - 42, 56, cx + 42, 82), fill=255)
    d.ellipse((cx - 42, 136, cx + 42, 162), fill=255)
    d.rectangle((cx - 13, 42, cx + 13, 62), fill=255)
    d.ellipse((cx - 17, 22, cx + 17, 50), fill=255)

    return watercolor_shader(
        m,
        base_rgb=(104, 90, 84),
        light_rgb=(214, 202, 190),
        dark_rgb=(50, 40, 38),
        warm_accent_rgb=(120, 86, 62),
        outline_rgb=(44, 32, 28),
        seed=112,
        spec_strength=0.65,
        outline_width=1.6,
        wet_edge=0.36,
    )


# ==============================================================================
# 5. PAINT COMPLETE WATERCOLOR BRASS SCALE ICON (512x512, ZERO CLIPPING!)
# ==============================================================================
def build_full_scale_icon(pedestal, beam, pan_back, pan_front, weight) -> Image.Image:
    W, H = 680, 520
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cx = W // 2

    # Pedestal centered
    px = cx - pedestal.width // 2
    py = 46
    canvas.alpha_composite(pedestal, (px, py))

    # Beam centered at pivot (cx, 118)
    bx = cx - beam.width // 2
    by = 58
    canvas.alpha_composite(beam, (bx, by))

    # Hanging pans centered cleanly under beam end knobs (cx +/- 204)
    l_pan_x = (cx - 204) - pan_back.width // 2
    r_pan_x = (cx + 204) - pan_back.width // 2
    pan_top_y = 108

    # Left pan slightly dipped with antique weight nestled inside!
    canvas.alpha_composite(pan_back, (l_pan_x, pan_top_y + 10))
    w_small = weight.resize((68, 78), Image.LANCZOS)
    canvas.alpha_composite(w_small, ((cx - 204) - 34, pan_top_y + 10 + 96))
    canvas.alpha_composite(pan_front, (l_pan_x, pan_top_y + 10))

    # Right pan gently raised
    canvas.alpha_composite(pan_back, (r_pan_x, pan_top_y - 4))
    canvas.alpha_composite(pan_front, (r_pan_x, pan_top_y - 4))

    # Painterly vermilion dial needle
    needle = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    nd = ImageDraw.Draw(needle)
    ny = py + 250
    nd.line((cx, ny, cx - 22, ny - 26), fill=(208, 70, 78, 240), width=6)
    nd.ellipse((cx - 8, ny - 8, cx + 8, ny + 8), fill=(102, 60, 24, 255))
    nd.ellipse((cx - 3, ny - 3, cx + 2, ny + 2), fill=(255, 244, 210, 230))
    canvas.alpha_composite(needle)

    bbox = canvas.getbbox()
    cropped = canvas.crop(bbox)
    out = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    scale = min(472 / cropped.width, 472 / cropped.height)
    nw, nh = int(cropped.width * scale), int(cropped.height * scale)
    resized = cropped.resize((nw, nh), Image.LANCZOS)
    out.alpha_composite(resized, ((512 - nw) // 2, (512 - nh) // 2))
    return out


# ==============================================================================
# 6. PAINT SUNLIT STORYBOOK WATERCOLOR MARKET COUNTER BACKDROP (640x480)
# ==============================================================================
def build_stage_backdrop() -> Image.Image:
    W, H = 640, 480
    paper = make_paper_grain(H, W, seed=205)
    fbm1 = make_fbm(H, W, seed=206, octaves=(4, 10, 24))
    fbm2 = make_fbm(H, W, seed=207, octaves=(5, 14, 34))

    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    nx = xx / W
    ny = yy / H

    # Soft sunlit Arches paper + layered honey-cream & peach watercolor washes
    r = 253 - ny * 16 + (fbm1 - 0.5) * 24 - (nx - 0.25) ** 2 * 16
    g = 243 - ny * 24 + (fbm1 - 0.5) * 20 + (fbm2 - 0.5) * 14
    b = 218 - ny * 38 + (fbm2 - 0.5) * 24

    # Soft pastel watercolor blooms (warm ochre left, gentle sage-mint top-right, rosy peach mid)
    bloom_gold = np.exp(-(((nx - 0.18) / 0.26) ** 2 + ((ny - 0.24) / 0.28) ** 2))
    bloom_sage = np.exp(-(((nx - 0.86) / 0.24) ** 2 + ((ny - 0.22) / 0.26) ** 2))
    bloom_peach = np.exp(-(((nx - 0.52) / 0.34) ** 2 + ((ny - 0.56) / 0.24) ** 2))

    r += bloom_gold * 12 - bloom_sage * 18 + bloom_peach * 10
    g += bloom_gold * 6 + bloom_sage * 10 - bloom_peach * 4
    b -= bloom_gold * 16 - bloom_sage * 4 - bloom_peach * 8

    # Warm sunlight streaming diagonally from top-left
    beam_dist = np.abs((nx * 1.15 - ny * 0.52) - 0.10)
    sunbeam = np.exp(-(beam_dist ** 2) / 0.042) * 26.0
    r += sunbeam
    g += sunbeam * 0.92
    b += sunbeam * 0.62

    # Hand-painted warm wooden market counter across bottom (ny > 0.78)
    wood_y = 0.785 + (fbm2 - 0.5) * 0.011
    wood_mask = np.clip((ny - wood_y) / 0.014, 0.0, 1.0)
    # Horizontal brushed woodgrain streaks
    plank_streaks = make_fbm(H, W, seed=221, octaves=(4, 24, 60))
    wr = 220 - (ny - 0.785) * 150 + (plank_streaks - 0.5) * 34
    wg = 160 - (ny - 0.785) * 135 + (plank_streaks - 0.5) * 26
    wb = 98 - (ny - 0.785) * 95 + (plank_streaks - 0.5) * 18

    r = r * (1 - wood_mask) + wr * wood_mask
    g = g * (1 - wood_mask) + wg * wood_mask
    b = b * (1 - wood_mask) + wb * wood_mask

    # Soft hand-inked sepia edge line on counter lip + top specular edge
    lip = np.exp(-((ny - wood_y) ** 2) / 0.000038) * 0.52
    r = r * (1 - lip) + 86 * lip
    g = g * (1 - lip) + 52 * lip
    b = b * (1 - lip) + 26 * lip

    hi_lip = np.exp(-((ny - (wood_y + 0.015)) ** 2) / 0.00005) * 0.25
    r = r * (1 - hi_lip) + 255 * hi_lip
    g = g * (1 - hi_lip) + 236 * hi_lip
    b = b * (1 - hi_lip) + 196 * hi_lip

    # Cold-press cotton watercolor paper texture across entire canvas
    r += paper * 28.0
    g += paper * 25.0
    b += paper * 21.0

    # Gentle warm watercolor edge vignette
    vig = np.clip(((nx - 0.5) ** 2 + (ny - 0.44) ** 2) * 0.58, 0.0, 0.26)
    r *= (1 - vig * 0.30)
    g *= (1 - vig * 0.42)
    b *= (1 - vig * 0.52)

    arr = np.stack([np.clip(r, 0, 255), np.clip(g, 0, 255), np.clip(b, 0, 255)], axis=-1).astype(np.uint8)
    return Image.fromarray(arr, mode="RGB")


def main():
    pedestal = build_scale_pedestal()
    beam = build_scale_beam()
    pan_back, pan_front = build_scale_pans()
    weight = build_scale_weight()
    full_icon = build_full_scale_icon(pedestal, beam, pan_back, pan_front, weight)
    backdrop = build_stage_backdrop()

    pedestal.save(os.path.join(OUT_DIR, "scale-pedestal.png"))
    beam.save(os.path.join(OUT_DIR, "scale-beam.png"))
    pan_back.save(os.path.join(OUT_DIR, "scale-pan-back.png"))
    pan_front.save(os.path.join(OUT_DIR, "scale-pan-front.png"))
    weight.save(os.path.join(OUT_DIR, "scale-weight.png"))
    full_icon.save(os.path.join(OUT_DIR, "brass-scale.png"))
    backdrop.save(os.path.join(OUT_DIR, "scale-stage-bg.jpg"), quality=93)
    print("Saved refined watercolor brass scale sprites cleanly!")


if __name__ == "__main__":
    main()
