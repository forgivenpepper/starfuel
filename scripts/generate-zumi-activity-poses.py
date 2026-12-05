import base64
import json
import os
import urllib.request
import urllib.error
from pathlib import Path
from collections import deque
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ENV_FILE = ROOT / ".env.local"
REF_IMG = ROOT / "site" / "assets" / "sprites" / "zumi-normal.png"
OUT_RAW = ROOT / "scripts" / "zumi_poses_sheet.png"
SPRITES_DIR = ROOT / "site" / "assets" / "sprites"


def read_api_key() -> str:
    if not ENV_FILE.exists():
        raise RuntimeError(".env.local not found")
    for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line.startswith("VITE_GEMINI_API_KEY="):
            return line.split("=", 1)[1].strip().strip('"').strip("'")
    raise RuntimeError("VITE_GEMINI_API_KEY not found in .env.local")


def list_image_models(api_key: str) -> list[str]:
    url = f"https://generativelanguage.googleapis.com/v1beta/models?key={api_key}"
    req = urllib.request.Request(url, method="GET")
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    models = []
    for m in data.get("models", []):
        name = m.get("name", "")
        if any(k in name.lower() for k in ("image", "imagen")):
            models.append(name)
    return models


def generate_sheet(api_key: str, model_name: str) -> bytes:
    if not model_name.startswith("models/"):
        model_name = f"models/{model_name}"
    url = f"https://generativelanguage.googleapis.com/v1beta/{model_name}:generateContent?key={api_key}"

    ref_b64 = base64.b64encode(REF_IMG.read_bytes()).decode("ascii")
    prompt = (
        "Using the attached character Zumi as an EXACT visual reference (same soft sage-green round alien child, "
        "curved single star-tipped antenna, pointed leaf ears, big dark eyes, rosy cheeks, chunky plum-purple knitted scarf, "
        "warm mustard-ochre overalls with star pocket, brown laced boots, soft hand-painted watercolor & gouache storybook style "
        "with fine brown ink outlines), paint a clean 2x2 character sprite sheet on a PURE SOLID WHITE (#FFFFFF) background "
        "with generous empty white space between the 4 poses, NO grid lines, NO borders, NO text, NO labels:\n"
        "- TOP-LEFT: Zumi sitting cozily reading an open illustrated picture book with tiny golden stars floating above the pages.\n"
        "- TOP-RIGHT: Zumi wearing cute yellow dishwashing gloves holding a soapy sponge and a sparkling clean plate with floating soap bubbles.\n"
        "- BOTTOM-LEFT: Zumi wearing a cute little white chef hat (with star antenna poking out!) happily whisking cake batter in a ceramic mixing bowl with a wooden whisk.\n"
        "- BOTTOM-RIGHT: Zumi playfully leaning out sideways hugging a cute brown plush teddy bear with one arm and waving cheerfully with the other hand.\n"
        "Pure solid #FFFFFF white background around each of the 4 poses so they can be cut out cleanly as transparent PNG sprites."
    )

    payload = {
        "contents": [
            {
                "parts": [
                    {"inlineData": {"mimeType": "image/png", "data": ref_b64}},
                    {"text": prompt},
                ]
            }
        ],
        "generationConfig": {
            "responseModalities": ["IMAGE", "TEXT"],
        },
    }

    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=90) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    for cand in data.get("candidates", []):
        for part in cand.get("content", {}).get("parts", []):
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                return base64.b64decode(inline["data"])
    raise RuntimeError(f"No image returned from {model_name}")


def remove_white_bg_floodfill(img: Image.Image, threshold: int = 236, feather: int = 26) -> Image.Image:
    """
    Flood-fills connected near-white background from all 4 borders so white highlights
    inside eyes, chef hat, bubbles, and plate stay 100% OPAQUE!
    """
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    def is_bg_like(r, g, b):
        return r >= threshold and g >= threshold and b >= threshold and (max(r, g, b) - min(r, g, b)) <= 22

    visited = bytearray(w * h)
    q = deque()

    # Seed from all edges
    for x in range(w):
        for y in (0, h - 1):
            r, g, b, _ = px[x, y]
            if is_bg_like(r, g, b):
                idx = y * w + x
                if not visited[idx]:
                    visited[idx] = 1
                    q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            r, g, b, _ = px[x, y]
            if is_bg_like(r, g, b):
                idx = y * w + x
                if not visited[idx]:
                    visited[idx] = 1
                    q.append((x, y))

    while q:
        x, y = q.popleft()
        px[x, y] = (255, 255, 255, 0)
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not visited[idx]:
                    r, g, b, _ = px[nx, ny]
                    if is_bg_like(r, g, b):
                        visited[idx] = 1
                        q.append((nx, ny))

    # Gentle 1px edge anti-alias feathering on pixels adjacent to transparent background
    edge_adjust = []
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
                if lum > threshold - feather:
                    new_a = int(max(0, min(255, (threshold - lum) / float(feather) * 255)))
                    edge_adjust.append((x, y, r, g, b, new_a))
    for x, y, r, g, b, na in edge_adjust:
        px[x, y] = (r, g, b, na)

    # Tight crop with small breathing padding
    bbox = rgba.getbbox()
    if bbox:
        pad = 12
        x1 = max(0, bbox[0] - pad)
        y1 = max(0, bbox[1] - pad)
        x2 = min(w, bbox[2] + pad)
        y2 = min(h, bbox[3] + pad)
        rgba = rgba.crop((x1, y1, x2, y2))

    # Resize cleanly to max 540px for crisp Retina display & fast loading
    rgba.thumbnail((540, 540), Image.Resampling.LANCZOS)
    return rgba


def slice_and_save(sheet_path: Path):
    im = Image.open(sheet_path).convert("RGB")
    w, h = im.size
    mx, my = w // 2, h // 2
    quads = {
        "zumi-reading.png": (0, 0, mx, my),
        "zumi-dishes.png": (mx, 0, w, my),
        "zumi-baking.png": (0, my, mx, h),
        "zumi-teddy-peek.png": (mx, my, w, h),
    }
    for fname, box in quads.items():
        crop = im.crop(box)
        cutout = remove_white_bg_floodfill(crop)
        out_path = SPRITES_DIR / fname
        cutout.save(out_path, "PNG", optimize=True)
        print(f"  [OK] {out_path.name} ({cutout.size[0]}x{cutout.size[1]}, {out_path.stat().st_size/1024:.0f} KB)")


def main():
    api_key = read_api_key()
    models = list_image_models(api_key)
    print("Available image models:", models)

    preferred = [
        "models/gemini-2.5-flash-image",
        "models/gemini-2.5-flash-image-preview",
        "models/gemini-2.0-flash-exp-image-generation",
        "models/gemini-2.0-flash-preview-image-generation",
    ]
    candidates = [m for m in preferred if m in models] + [m for m in models if "gemini" in m.lower() and m not in preferred]

    last_err = None
    for m in candidates:
        print(f"Trying {m}...")
        try:
            img_bytes = generate_sheet(api_key, m)
            OUT_RAW.write_bytes(img_bytes)
            print(f"Generated raw sheet via {m} ({len(img_bytes)/1024:.0f} KB)")
            slice_and_save(OUT_RAW)
            return
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", errors="ignore")[:300]
            print(f"  HTTP {e.code} on {m}: {err_body}")
            last_err = f"HTTP {e.code}"
        except Exception as e:
            print(f"  Error on {m}: {e}")
            last_err = str(e)

    raise SystemExit(f"Could not generate image sheet: {last_err}")


if __name__ == "__main__":
    main()
