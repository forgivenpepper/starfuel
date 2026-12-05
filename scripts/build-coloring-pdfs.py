import os
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

# =============================================================================
# Yıldız Yakıtı — 300 DPI A4 Print-Ready Coloring Book PDF Generator
# =============================================================================

ROOT = Path(__file__).resolve().parent.parent
BRAIN_DIR = Path(r"C:\Users\ihsan\.gemini\antigravity\brain\0153b920-b844-45d1-afd9-c9a240efcbeb")
OUT_DIR = ROOT / "site" / "assets" / "pdfs"
PREVIEWS_DIR = OUT_DIR / "previews"
OUT_DIR.mkdir(parents=True, exist_ok=True)
PREVIEWS_DIR.mkdir(parents=True, exist_ok=True)

# A4 at 250 DPI (2067 x 2923 px — razor-sharp print quality & fast web download size)
DPI = 250
A4_W = int(round(210 / 25.4 * DPI))  # 2067
A4_H = int(round(297 / 25.4 * DPI))  # 2923

# Fonts (Windows Unicode fonts with full Turkish support: ğ, ü, ş, ı, İ, ö, ç)
FONT_DISPLAY = r"C:\Windows\Fonts\Candarab.ttf"
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"
FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"
FONT_SEMI = r"C:\Windows\Fonts\seguisb.ttf"
if not os.path.exists(FONT_SEMI):
    FONT_SEMI = FONT_BOLD

# Palette (Print-first: pure #FFFFFF paper, deep crisp ink, minimal subtle gold accent)
PURE_WHITE = (255, 255, 255)
INK = (24, 24, 32)
INK_SOFT = (86, 92, 108)
LINE_LIGHT = (214, 218, 226)
GOLD_ACCENT = (196, 134, 28)
GOLD_PALE = (254, 249, 236)
GOLD_BORDER = (232, 201, 132)

PAGES = [
    {
        "num": "01",
        "slug": "01-zumi-ve-pirilti-7",
        "title": "Zumi ve Pırıltı-7 Roketi",
        "galaxy": "Zumi & Uzay",
        "source": BRAIN_DIR / "01_zumi_pirilti_1796469879774.jpg",
        "prompt": "Pırıltı-7'nin gövdesini ve Zumi'nin yıldız antenini istediğin renklere boya! Bugün uzay yolculuğuna hazır olmak için hangi güzel alışkanlığı yaptın?",
        "badge": "Giriş Sayfası • Yıldız Yakıtı",
    },
    {
        "num": "02",
        "slug": "02-pelus-ayicik-ve-oyuncak-kosesi",
        "title": "Peluş Ayıcık ve Oyuncak Köşesi",
        "galaxy": "Ev İşleri Galaksisi",
        "source": BRAIN_DIR / "02_oyuncak_kosesi_1796469900682.jpg",
        "prompt": "Kitaplıktaki masal kitaplarını gökkuşağı renklerine boya! Boyaman bitince odandaki 3 oyuncağı kendi yerine yerleştirmeye ne dersin?",
        "badge": "Sorumluluk & Oda Düzeni",
    },
    {
        "num": "03",
        "slug": "03-camasir-sepeti-ve-bulut-yastik",
        "title": "Çamaşır Sepeti ve Bulut Yastık",
        "galaxy": "Ev İşleri Galaksisi",
        "source": BRAIN_DIR / "03_camasir_yorgan_1796469881460.jpg",
        "prompt": "Çizgili çorapları ve gezegenli tişörtü rengarenk boya! Akşam çıkardığın kıyafetleri çamaşır sepetine atarak Zumi'ye yıldız yakıtı kazandır.",
        "badge": "Öz-Bakım & Kıyafet Düzeni",
    },
    {
        "num": "04",
        "slug": "04-gunesli-sabah-kahvaltisi",
        "title": "Güneşli Sabah Kahvaltısı",
        "galaxy": "El Lezzeti Galaksisi",
        "source": BRAIN_DIR / "04_sabah_kahvaltisi_1796469962983.jpg",
        "prompt": "Taze elmaları, çiçekli süt sürahisini ve sıcacık güneşi boya! Sabah kahvaltısında en sevdiğin sağlıklı yiyecek hangisi?",
        "badge": "Sağlıklı Kahvaltı Rutini",
    },
    {
        "num": "05",
        "slug": "05-zuminin-yildiz-piknigi",
        "title": "Zumi'nin Yıldız Pikniği",
        "galaxy": "El Lezzeti Galaksisi",
        "source": BRAIN_DIR / "05_yildiz_piknigi_1796469879659.jpg",
        "prompt": "Piknik örtüsünün karelerini iki farklı renkle desenle! Meyve ve peynir gibi doğal yiyecekler vücudumuza yıldız enerjisi verir.",
        "badge": "Paylaşım & Doğal Beslenme",
    },
    {
        "num": "06",
        "slug": "06-mahalle-marketi-saglikli-sepet",
        "title": "Mahalle Marketi ve Sağlıklı Sepet",
        "galaxy": "Çarşı & Sağlık Galaksisi",
        "source": BRAIN_DIR / "06_saglikli_market_v2_1796469975692.jpg",
        "prompt": "Domatesleri kıpkırmızı, salatalıkları yemyeşil boya! Markete gittiğinde ailenle birlikte sağlıklı süt ve taze meyve seçebilir misin?",
        "badge": "Bilinçli Seçim & Alışveriş",
    },
    {
        "num": "07",
        "slug": "07-uyuyan-tekir-kedi-ve-mantar-lamba",
        "title": "Uyuyan Tekir Kedi ve Mantar Lamba",
        "galaxy": "Masal & Gece Galaksisi",
        "source": BRAIN_DIR / "07_tekir_kedi_mantar_lamba_1796469879540.jpg",
        "prompt": "Mantar gece lambasının beneklerini ve pofuduk tekir kediyi boya! Uyku saati geldiğinde ekranı kapatıp sakinleşmek uykunu güzelleştirir.",
        "badge": "Sakin Akşam & Uyku Rutini",
    },
    {
        "num": "08",
        "slug": "08-sihirli-masal-kitapcigi",
        "title": "Sihirli Masal Kitapçığı",
        "galaxy": "Masal & Gece Galaksisi",
        "source": BRAIN_DIR / "08_sihirli_masal_kitabi_1796469888258.jpg",
        "prompt": "Kitaptan yükselen yıldızları ve minik roketi parlat! Bu akşam uyumadan önce annen veya babanla birlikte kısa bir masal okumaya ne dersin?",
        "badge": "Dil Gelişimi & Okuma Sevgisi",
    },
    {
        "num": "09",
        "slug": "09-dort-galaksi-yildiz-haritasi",
        "title": "4 Galaksi Yıldız Haritası",
        "galaxy": "Zumi & Uzay",
        "source": BRAIN_DIR / "09_dort_galaksi_haritasi_v2_1796469935172.jpg",
        "prompt": "Kesikli yıldız yolunu renkli kaleminle birleştirerek Pırıltı-7'yi tüm gezegenlerden geçir ve en tepedeki Zumi-Yuvası'na ulaştır!",
        "badge": "El-Göz Koordinasyonu & Rota",
    },
    {
        "num": "10",
        "slug": "10-zumi-yuvasi-aile-kavusmasi",
        "title": "Zumi-Yuvası ve Aile Kavuşması",
        "galaxy": "Zumi & Uzay",
        "source": BRAIN_DIR / "10_zumi_yuvasi_kavusma_1796469892358.jpg",
        "prompt": "Tebrikler kaşif! Zumi topladığın yıldız yakıtlarıyla ailesine kavuştu. Mantar evleri ve gökyüzündeki kalpleri en mutlu renklerle boya!",
        "badge": "Büyük Final • Evine Kavuşma",
    },
]


def tr_upper(text: str) -> str:
    return text.replace("i", "İ").replace("ı", "I").upper()


def load_font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size=size)


def clean_line_art(img_path: Path) -> Image.Image:
    """
    Turns any subtle off-white JPEG compression haze into pure #FFFFFF paper white
    while deepening dark ink strokes to crisp print black and keeping smooth edges.
    """
    im = Image.open(img_path).convert("L")
    # Build smooth levels LUT: <=55 -> 16 (crisp print black), >=228 -> 255 (pure white)
    lut = []
    lo, hi = 52, 226
    for v in range(256):
        if v <= lo:
            lut.append(18)
        elif v >= hi:
            lut.append(255)
        else:
            t = (v - lo) / (hi - lo)
            # Slight S-curve for crisp anti-aliased ink without jaggy edges
            t = t * t * (3 - 2 * t)
            lut.append(int(round(18 + t * (255 - 18))))
    cleaned = im.point(lut)
    return cleaned.convert("RGB")


def draw_star(draw: ImageDraw.ImageDraw, cx: float, cy: float, r_outer: float, r_inner: float,
              outline=INK, fill=PURE_WHITE, width: int = 4):
    pts = []
    for i in range(10):
        angle = math.radians(-90 + i * 36)
        r = r_outer if i % 2 == 0 else r_inner
        pts.append((cx + r * math.cos(angle), cy + r * math.sin(angle)))
    draw.polygon(pts, fill=fill, outline=outline)
    # Re-stroke cleanly with rounded joins
    pts_closed = pts + [pts[0]]
    draw.line(pts_closed, fill=outline, width=width, joint="curve")


def wrap_text(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, max_w: int) -> list[str]:
    words = text.split()
    lines = []
    cur = ""
    for w in words:
        test = (cur + " " + w).strip()
        bbox = draw.textbbox((0, 0), test, font=font)
        if bbox[2] - bbox[0] <= max_w:
            cur = test
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def render_coloring_page(spec: dict) -> Image.Image:
    page = Image.new("RGB", (A4_W, A4_H), PURE_WHITE)
    draw = ImageDraw.Draw(page)

    margin_x = 128

    # ------------------------------------------------------------------
    # 1. MINIMAL EDITORIAL HEADER
    # ------------------------------------------------------------------
    f_brand = load_font(FONT_BOLD, 28)
    f_sub = load_font(FONT_SEMI, 24)
    f_title = load_font(FONT_DISPLAY, 58)
    f_pill = load_font(FONT_BOLD, 24)
    f_label = load_font(FONT_SEMI, 26)

    top_y = 92

    # Tiny crisp star emblem + brand name
    draw_star(draw, margin_x + 18, top_y + 16, 17, 7.5, outline=GOLD_ACCENT, fill=GOLD_PALE, width=3)
    draw.text((margin_x + 48, top_y), "YILDIZ YAKITI", font=f_brand, fill=INK)
    draw.text((margin_x + 258, top_y + 2), "•  Ücretsiz Boyama Serisi", font=f_sub, fill=INK_SOFT)

    # Top-right page badge pill
    pill_text = f"{spec['num']} / 10  •  {spec['galaxy']}"
    pb = draw.textbbox((0, 0), pill_text, font=f_pill)
    pw = (pb[2] - pb[0]) + 46
    ph = 50
    px2 = A4_W - margin_x
    px1 = px2 - pw
    py1 = top_y - 8
    draw.rounded_rectangle([px1, py1, px2, py1 + ph], radius=25, fill=GOLD_PALE, outline=GOLD_BORDER, width=3)
    draw.text((px1 + 23, py1 + 10), pill_text, font=f_pill, fill=GOLD_ACCENT)

    # Page Title & Child's Name Line
    title_y = top_y + 56
    draw.text((margin_x, title_y), f"{spec['num']}. {spec['title']}", font=f_title, fill=INK)

    # Child's name dotted line on the right of title band
    name_label = "Adım:"
    nb = draw.textbbox((0, 0), name_label, font=f_label)
    name_w = nb[2] - nb[0]
    line_len = 360
    nx = A4_W - margin_x - line_len - name_w - 16
    ny = title_y + 24
    draw.text((nx, ny), name_label, font=f_label, fill=INK_SOFT)
    lx1 = nx + name_w + 14
    lx2 = A4_W - margin_x
    ly = ny + 32
    # Dotted writing line
    x = lx1
    while x < lx2:
        draw.line([(x, ly), (min(x + 7, lx2), ly)], fill=INK_SOFT, width=3)
        x += 15

    # Clean divider rule
    div_y = title_y + 84
    draw.line([(margin_x, div_y), (A4_W - margin_x, div_y)], fill=LINE_LIGHT, width=3)

    # ------------------------------------------------------------------
    # 2. MAIN CRISP ILLUSTRATION FRAME (Clean Rounded Panel)
    # ------------------------------------------------------------------
    frame_x1 = margin_x
    frame_x2 = A4_W - margin_x
    frame_y1 = div_y + 30
    frame_y2 = A4_H - 386  # generous art height + tightly balanced habit box
    frame_w = frame_x2 - frame_x1
    frame_h = frame_y2 - frame_y1
    frame_r = 38

    art = clean_line_art(spec["source"])

    # Fit art cleanly inside frame with tiny inner breathing room
    pad = 12
    inner_w = frame_w - pad * 2
    inner_h = frame_h - pad * 2
    scale = min(inner_w / art.width, inner_h / art.height)
    new_w = int(round(art.width * scale))
    new_h = int(round(art.height * scale))
    art_resized = art.resize((new_w, new_h), Image.Resampling.LANCZOS)

    # Create masked panel so any edge-touching art clips smoothly to rounded frame
    panel = Image.new("RGB", (frame_w, frame_h), PURE_WHITE)
    paste_x = (frame_w - new_w) // 2
    paste_y = (frame_h - new_h) // 2
    panel.paste(art_resized, (paste_x, paste_y))

    mask = Image.new("L", (frame_w, frame_h), 0)
    mdraw = ImageDraw.Draw(mask)
    mdraw.rounded_rectangle([0, 0, frame_w - 1, frame_h - 1], radius=frame_r, fill=255)
    page.paste(panel, (frame_x1, frame_y1), mask)

    # Outer crisp frame border
    draw.rounded_rectangle([frame_x1, frame_y1, frame_x2, frame_y2], radius=frame_r, outline=INK, width=5)

    # ------------------------------------------------------------------
    # 3. BOTTOM MINI HABIT CHALLENGE + 3 COLORABLE STAR-FUEL STARS
    # ------------------------------------------------------------------
    box_y1 = frame_y2 + 30
    box_y2 = A4_H - 134
    draw.rounded_rectangle([margin_x, box_y1, A4_W - margin_x, box_y2], radius=28, fill=PURE_WHITE, outline=INK, width=4)

    f_kicker = load_font(FONT_BOLD, 24)
    f_prompt = load_font(FONT_REG, 29)
    f_star_lbl = load_font(FONT_BOLD, 22)

    # Left: Habit challenge copy
    left_x = margin_x + 36
    draw.text((left_x, box_y1 + 26), f"ZUMİ'NİN MİNİ GÖREVİ  •  {tr_upper(spec['badge'])}", font=f_kicker, fill=GOLD_ACCENT)

    prompt_max_w = (A4_W - 2 * margin_x) - 440
    lines = wrap_text(draw, spec["prompt"], f_prompt, prompt_max_w)
    py = box_y1 + 68
    for line in lines[:3]:
        draw.text((left_x, py), line, font=f_prompt, fill=INK)
        py += 40

    # Vertical subtle separator
    sep_x = A4_W - margin_x - 360
    draw.line([(sep_x, box_y1 + 26), (sep_x, box_y2 - 26)], fill=LINE_LIGHT, width=3)

    # Right: 3 hollow 5-point stars for kids to color in!
    stars_center_x = sep_x + 180
    lbl = "Yıldızlarını Boya!"
    lb = draw.textbbox((0, 0), lbl, font=f_star_lbl)
    draw.text((stars_center_x - (lb[2] - lb[0]) // 2, box_y1 + 28), lbl, font=f_star_lbl, fill=INK_SOFT)

    star_y = box_y1 + 122
    for dx in (-96, 0, 96):
        draw_star(draw, stars_center_x + dx, star_y, 38, 16.5, outline=INK, fill=PURE_WHITE, width=4)

    # ------------------------------------------------------------------
    # 4. SUBTLE CLEAN FOOTER
    # ------------------------------------------------------------------
    f_foot = load_font(FONT_REG, 22)
    foot_y = A4_H - 96
    draw.text((margin_x + 6, foot_y), "Yıldız Yakıtı — 5–7 Yaş Çocuklar İçin Reklamsız Türkçe Suluboya Uzay Masalı", font=f_foot, fill=INK_SOFT)
    right_foot = "Evde & Sınıfta Ücretsiz Yazdırılabilir • A4"
    rfb = draw.textbbox((0, 0), right_foot, font=f_foot)
    draw.text((A4_W - margin_x - (rfb[2] - rfb[0]) - 6, foot_y), right_foot, font=f_foot, fill=INK_SOFT)

    return page


def render_cover_page() -> Image.Image:
    """
    Boutique minimal coloring-book cover page (pure white, ink-saving, kids can color the cover too!).
    """
    page = Image.new("RGB", (A4_W, A4_H), PURE_WHITE)
    draw = ImageDraw.Draw(page)

    m = 116
    # Outer clean double storybook frame
    draw.rounded_rectangle([m, m, A4_W - m, A4_H - m], radius=48, outline=INK, width=6)
    draw.rounded_rectangle([m + 18, m + 18, A4_W - m - 18, A4_H - m - 18], radius=38, outline=GOLD_BORDER, width=3)

    # Top pill
    f_pill = load_font(FONT_BOLD, 28)
    pill = "5–7 YAŞ  •  10 SAYFALIK ÜCRETSİZ BOYAMA KİTABI"
    pb = draw.textbbox((0, 0), pill, font=f_pill)
    pw = (pb[2] - pb[0]) + 64
    px = (A4_W - pw) // 2
    py = 195
    draw.rounded_rectangle([px, py, px + pw, py + 62], radius=31, fill=GOLD_PALE, outline=GOLD_BORDER, width=3)
    draw.text((px + 32, py + 13), pill, font=f_pill, fill=GOLD_ACCENT)

    # Main Title
    f_h1 = load_font(FONT_DISPLAY, 128)
    f_h2 = load_font(FONT_DISPLAY, 54)
    h1 = "YILDIZ YAKITI"
    b1 = draw.textbbox((0, 0), h1, font=f_h1)
    draw.text(((A4_W - (b1[2] - b1[0])) // 2, 295), h1, font=f_h1, fill=INK)

    h2 = "Zumi ile Uzay ve Günlük Alışkanlıklar"
    b2 = draw.textbbox((0, 0), h2, font=f_h2)
    draw.text(((A4_W - (b2[2] - b2[0])) // 2, 445), h2, font=f_h2, fill=INK_SOFT)

    # Decorative stars beside subtitle
    draw_star(draw, 310, 476, 26, 11, outline=GOLD_ACCENT, fill=GOLD_PALE, width=3)
    draw_star(draw, A4_W - 310, 476, 26, 11, outline=GOLD_ACCENT, fill=GOLD_PALE, width=3)

    # Center Hero Coloring Artwork (Page 01 Zumi & Pırıltı-7)
    art = clean_line_art(PAGES[0]["source"])
    box_w = 1360
    box_h = 1520
    scale = min(box_w / art.width, box_h / art.height)
    nw, nh = int(round(art.width * scale)), int(round(art.height * scale))
    art_r = art.resize((nw, nh), Image.Resampling.LANCZOS)
    page.paste(art_r, ((A4_W - nw) // 2, 545))

    # 4 Galaxy Mini Pills Row
    galaxies = ["Ev İşleri", "El Lezzeti", "Çarşı & Sağlık", "Masal & Gece"]
    f_gal = load_font(FONT_BOLD, 25)
    gap = 24
    widths = [draw.textbbox((0, 0), g, font=f_gal)[2] + 54 for g in galaxies]
    total_w = sum(widths) + gap * (len(galaxies) - 1)
    gx = (A4_W - total_w) // 2
    gy = 2115
    for g, gw in zip(galaxies, widths):
        draw.rounded_rectangle([gx, gy, gx + gw, gy + 56], radius=28, fill=PURE_WHITE, outline=INK, width=3)
        gb = draw.textbbox((0, 0), g, font=f_gal)
        draw.text((gx + (gw - (gb[2] - gb[0])) // 2, gy + 11), g, font=f_gal, fill=INK)
        gx += gw + gap

    # Owner Name Box ("Bu Boyama Kitabının Kaşifi")
    bx1, bx2 = 280, A4_W - 280
    by1, by2 = 2230, 2595
    draw.rounded_rectangle([bx1, by1, bx2, by2], radius=34, fill=PURE_WHITE, outline=INK, width=4)

    f_box_t = load_font(FONT_BOLD, 30)
    f_field = load_font(FONT_SEMI, 32)
    bt = "BU BOYAMA KİTABININ UZAY KAŞİFİ"
    btb = draw.textbbox((0, 0), bt, font=f_box_t)
    draw.text(((A4_W - (btb[2] - btb[0])) // 2, by1 + 36), bt, font=f_box_t, fill=GOLD_ACCENT)

    # Adım line
    draw.text((bx1 + 64, by1 + 128), "Adım:", font=f_field, fill=INK)
    x = bx1 + 184
    while x < bx2 - 64:
        draw.line([(x, by1 + 168), (min(x + 9, bx2 - 64), by1 + 168)], fill=INK_SOFT, width=3)
        x += 18

    # Yaşım + Favori Galaksim
    draw.text((bx1 + 64, by1 + 242), "Yaşım:", font=f_field, fill=INK)
    x = bx1 + 194
    while x < bx1 + 480:
        draw.line([(x, by1 + 282), (min(x + 9, bx1 + 480), by1 + 282)], fill=INK_SOFT, width=3)
        x += 18

    draw.text((bx1 + 540, by1 + 242), "Tarih:", font=f_field, fill=INK)
    x = bx1 + 656
    while x < bx2 - 64:
        draw.line([(x, by1 + 282), (min(x + 9, bx2 - 64), by1 + 282)], fill=INK_SOFT, width=3)
        x += 18

    # Bottom footer inside cover
    f_foot = load_font(FONT_REG, 25)
    ft = "Her sayfayı boyadıktan sonra altındaki mini görevi yap ve 3 yıldızını sarıya boya!"
    ftb = draw.textbbox((0, 0), ft, font=f_foot)
    draw.text(((A4_W - (ftb[2] - ftb[0])) // 2, 2660), ft, font=f_foot, fill=INK_SOFT)

    return page


def main():
    rendered_pages = []
    print(f"Building A4 PDFs ({A4_W}x{A4_H} px @ {DPI} DPI)...")

    cover_img = render_cover_page()
    cover_preview = cover_img.resize((780, 1103), Image.Resampling.LANCZOS)
    cover_preview.save(PREVIEWS_DIR / "cover.png", optimize=True)

    for spec in PAGES:
        if not spec["source"].exists():
            raise FileNotFoundError(f"Missing source artwork: {spec['source']}")

        page_img = render_coloring_page(spec)
        rendered_pages.append(page_img)

        # Save individual print-ready A4 PDF
        pdf_path = OUT_DIR / f"{spec['slug']}.pdf"
        page_img.save(pdf_path, "PDF", resolution=float(DPI), quality=88)

        # Save crisp web preview PNG (800x1131 for cards + lightbox)
        preview = page_img.resize((800, 1131), Image.Resampling.LANCZOS)
        preview_path = PREVIEWS_DIR / f"{spec['num']}.png"
        preview.save(preview_path, optimize=True)

        kb = pdf_path.stat().st_size / 1024
        pkb = preview_path.stat().st_size / 1024
        print(f"  [OK] {pdf_path.name} ({kb:.0f} KB) | preview {preview_path.name} ({pkb:.0f} KB)")

    # Save complete 11-page coloring book bundle (Cover + 10 pages)
    bundle_path = OUT_DIR / "yildiz-yakiti-10-sayfa-boyama-kitabi.pdf"
    cover_img.save(
        bundle_path,
        "PDF",
        resolution=float(DPI),
        save_all=True,
        append_images=rendered_pages,
        quality=86,
    )
    bmb = bundle_path.stat().st_size / (1024 * 1024)
    print(f"  [OK] FULL BOOK: {bundle_path.name} ({bmb:.2f} MB, 11 pages)")


if __name__ == "__main__":
    main()
