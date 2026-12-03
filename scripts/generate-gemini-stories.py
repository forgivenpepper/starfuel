import base64
import json
import os
import re
import struct
import time
import urllib.request
import urllib.error

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV_LOCAL = os.path.join(ROOT_DIR, ".env.local")
OUT_DIR = os.path.join(ROOT_DIR, "public", "assets", "audio")
MANIFEST_PATH = os.path.join(OUT_DIR, "voice-manifest.json")
os.makedirs(OUT_DIR, exist_ok=True)


def read_api_key() -> str:
    if os.environ.get("VITE_GEMINI_API_KEY"):
        return os.environ["VITE_GEMINI_API_KEY"].strip()
    if os.path.exists(ENV_LOCAL):
        with open(ENV_LOCAL, "r", encoding="utf-8") as f:
            for line in f:
                if line.strip().startswith("VITE_GEMINI_API_KEY="):
                    return line.strip().split("=", 1)[1].strip()
    raise RuntimeError("VITE_GEMINI_API_KEY .env.local dosyasında bulunamadı!")


def normalize_key(text: str) -> str:
    t = text.strip().lower()
    t = re.sub(r"\s+", " ", t)
    return t


def downsample_pcm16(pcm_bytes: bytes, src_rate: int, dst_rate: int) -> bytes:
    """Simple linear downsampling from 24kHz to 16kHz mono 16-bit PCM (cuts file size 33%, voice stays crisp)."""
    if src_rate == dst_rate:
        return pcm_bytes
    num_samples = len(pcm_bytes) // 2
    samples = struct.unpack(f"<{num_samples}h", pcm_bytes)
    ratio = src_rate / float(dst_rate)
    out_len = int(num_samples / ratio)
    out = []
    for i in range(out_len):
        pos = i * ratio
        idx = int(pos)
        frac = pos - idx
        s0 = samples[idx]
        s1 = samples[idx + 1] if idx + 1 < num_samples else s0
        val = int(s0 + (s1 - s0) * frac)
        out.append(max(-32768, min(32767, val)))
    return struct.pack(f"<{len(out)}h", *out)


def wrap_wav(pcm_bytes: bytes, sample_rate: int = 16000) -> bytes:
    channels = 1
    bits = 16
    byte_rate = sample_rate * channels * bits // 8
    block_align = channels * bits // 8
    data_size = len(pcm_bytes)
    header = struct.pack(
        "<4sI4s4sIHHIIHH4sI",
        b"RIFF",
        36 + data_size,
        b"WAVE",
        b"fmt ",
        16,
        1,
        channels,
        sample_rate,
        byte_rate,
        block_align,
        bits,
        b"data",
        data_size,
    )
    return header + pcm_bytes


STORY_PAGES = [
    ("gemini-space-p1", "Bir varmış, bir yokmuş... Pırıl pırıl yıldızların arasında, Pırıltı-7 adlı bakır gemisiyle dolaşan neşeli bir uzaylı yaşarmış! Adı Zumi’ymiş."),
    ("gemini-space-p2", "Bir akşam gemisinin ışıkları yavaşça sönmüş. “Eyvah! Yıldız yakıtım azaldı!” demiş Zumi ve mor kristallerle parlayan yumuşacık bir asteroide konmuş."),
    ("gemini-space-p3", "Çok uzaklarda, yemyeşil Zumi-Yuvası gezegeninde annesi ve babası teleskopla gökyüzüne bakıyormuş. “Acaba Zumi ne zaman gelecek?” diye fısıldamışlar."),
    ("gemini-space-p4", "Sen odanı topladıkça ve güzel alışkanlıklar kazandıkça altın yıldızlar gökyüzüne yükselmiş! Pırıltı-7 yeniden parlamış ve Zumi ailesine kavuşmuş!"),
    ("gemini-room-p1", "Bir varmış, bir yokmuş... Güneşli bir sabah kırmızı kurdeleli peluş ayıcık Pofuduk, halının üzerindeki çorapların arasında yolunu kaybetmiş! “Kimse beni duyuyor mu?” diye seslenmiş."),
    ("gemini-room-p2", "Zumi gülümseyerek gelmiş: “Hiç üzülme Pofuduk! Çizgili çorap hasır sepete, oyuncak roket ve kitaplar ahşap kitaplığa yerleşince her yer pırıl pırıl olur!” demiş."),
    ("gemini-room-p3", "Renkli yorgan özenle katlanmış, bulut yastık puf puf kabartılmış. Oda öyle ferahlamış ki yıldız tozları neşeyle dans etmiş!"),
    ("gemini-room-p4", "Mantar gece lambası sıcacık yanınca pencere kenarındaki turuncu tekir kedi gözlerini kısmış. “Mırrr... Artık en güzel rüyaları görebiliriz!” diyerek uykuya dalmış."),
    ("gemini-market-p1", "Bir varmış, bir yokmuş... Yeşil tepelerin ardındaki Bulut Çiftliği’nden gelen cam süt şişeleri, sabah erkenden mahalle marketinin serin dolabına dizilirmiş."),
    ("gemini-market-p2", "Kırmızı elmalar parıl parıl gülümserken sarı terazi “Tıkır tıkır!” diye tartım yaparmış. “En taze meyveler ve sıcacık köy ekmeği burada!” dermiş manav amca."),
    ("gemini-market-p3", "Zumi renkli şekerlemelere bakıp gülümsemiş: “Bugün listemizde süt, peynir, elma ve ekmek var! Sağlıklı yiyecekler bizi çok güçlü yapar!” demiş."),
    ("gemini-market-p4", "Hasır sepet sağlıklı yiyeceklerle dolunca kasadaki altın zil “Çın çın!” diye çalmış! Zumi’nin roketi otuz yıldız yakıtı daha kazanmış!"),
    ("gemini-kitchen-p1", "Bir varmış, bir yokmuş... Altın güneş ışıkları mutfağa dolarken nane yeşili ekmek kızartma makinesi “Ting!” diye zıplamış! Mis gibi tereyağlı ekmek kokusu her yanı sarmış."),
    ("gemini-kitchen-p2", "Döküm tavada cızırdayan yumurta tıpkı küçük bir sabah güneşine benziyormuş. Zumi neşeyle alkışlamış: “Harika kokuyor!” demiş."),
    ("gemini-kitchen-p3", "Ahşap tahtada kırmızı domatesler, çıtır yeşil salatalıklar ve beyaz peynir tabağı maydanoz yapraklarıyla süslenmiş. Sofra adeta bir gökkuşağına dönüşmüş!"),
    ("gemini-kitchen-p4", "Mavi çiçekli sürahiden taze sütler bardaklara dolmuş. “Afiyet olsun!” demiş Zumi. Güne sağlıklı kahvaltıyla başlayan çocuklar tüm gün yıldız gibi parlamış!"),
]


def synthesize_gemini(api_key: str, text: str, voice_name: str = "Aoede") -> bytes:
    url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent"
    prompt = (
        "Read aloud the following Turkish children's fairy-tale page only, without adding extra commentary. "
        "Speak in a warm, loving, expressive Turkish storyteller voice for a 5-7 year old child, with playful warmth on quoted dialogues:\n\n"
        + text
    )
    payload = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {"voiceName": voice_name}
                }
            },
        },
    }).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        inline = data["candidates"][0]["content"]["parts"][0]["inlineData"]
        mime = inline.get("mimeType", "audio/L16;codec=pcm;rate=24000")
        raw = base64.b64decode(inline["data"])
        rate_match = re.search(r"rate=(\d+)", mime)
        src_rate = int(rate_match.group(1)) if rate_match else 24000
        pcm16 = downsample_pcm16(raw, src_rate, 16000)
        return wrap_wav(pcm16, 16000)


def main():
    api_key = read_api_key()
    manifest = {"voice": "Gemini-2.5-Flash-TTS (Aoede)", "byText": {}}
    if os.path.exists(MANIFEST_PATH):
        with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
            manifest = json.load(f)

    manifest["voice"] = "Gemini-2.5-Flash-TTS (Aoede) + EmelNeural"

    for file_id, text in STORY_PAGES:
        wav_path = os.path.join(OUT_DIR, f"{file_id}.wav")
        key = normalize_key(text)

        if os.path.exists(wav_path) and os.path.getsize(wav_path) > 10000:
            existing_words = manifest.get("byText", {}).get(key, {}).get("words", [])
            manifest["byText"][key] = {
                "url": f"/assets/audio/{file_id}.wav",
                "provider": "gemini",
                "words": existing_words,
            }
            print(f"[SKIP] {file_id}.wav already exists")
            continue

        # Retry up to 3 times with backoff for rate limits
        wav_bytes = None
        for attempt in range(3):
            try:
                wav_bytes = synthesize_gemini(api_key, text, voice_name="Aoede")
                break
            except urllib.error.HTTPError as e:
                body = e.read().decode("utf-8", errors="ignore")
                print(f"[WARN] {file_id} attempt {attempt+1} HTTP {e.code}: {body[:140]}")
                time.sleep(3 * (attempt + 1))
            except Exception as ex:
                print(f"[WARN] {file_id} attempt {attempt+1} err: {ex}")
                time.sleep(2 * (attempt + 1))

        if wav_bytes:
            with open(wav_path, "wb") as f:
                f.write(wav_bytes)
            existing_words = manifest.get("byText", {}).get(key, {}).get("words", [])
            manifest["byText"][key] = {
                "url": f"/assets/audio/{file_id}.wav",
                "provider": "gemini",
                "words": existing_words,
            }
            print(f"[OK] {file_id}.wav ({len(wav_bytes) // 1024} KB)")
            time.sleep(0.4)
        else:
            print(f"[FAIL] Skipped {file_id}, keeping fallback voice")

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print("\nAll Gemini TTS storybook voices saved to voice-manifest.json!")


if __name__ == "__main__":
    main()
