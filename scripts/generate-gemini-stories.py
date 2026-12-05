import argparse
import base64
import json
import math
import os
import re
import struct
import time
import urllib.error
import urllib.request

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


def prepare_turkish_phonetics(text: str) -> str:
    t = text.strip()
    t = re.sub(r"\s+", " ", t)
    t = re.sub(r"Pırıltı-7’nin", "Pırıltı Yedi’nin", t, flags=re.IGNORECASE)
    t = re.sub(r"Pırıltı-7'nin", "Pırıltı Yedi’nin", t, flags=re.IGNORECASE)
    t = re.sub(r"Pırıltı-7’yi", "Pırıltı Yedi’yi", t, flags=re.IGNORECASE)
    t = re.sub(r"Pırıltı-7", "Pırıltı Yedi", t, flags=re.IGNORECASE)
    return t


def master_pcm16(pcm_bytes: bytes, sample_rate: int = 24000, target_rms_db: float = -16.5) -> bytes:
    """
    Studio PCM mastering without any destructive downsampling (keeps full native 24kHz bandwidth!):
    1. Removes DC offset
    2. Gentle RMS loudness leveling with soft peak limiter (prevents clipping while making all voices consistent)
    3. Clean 8ms anti-click fade-in and 20ms fade-out
    """
    num_samples = len(pcm_bytes) // 2
    if num_samples == 0:
        return pcm_bytes

    samples = list(struct.unpack(f"<{num_samples}h", pcm_bytes))
    mean = sum(samples) / float(num_samples)
    centered = [s - mean for s in samples]

    sq_sum = sum(s * s for s in centered)
    rms = math.sqrt(sq_sum / float(num_samples)) / 32768.0
    if rms > 1e-5:
        target_rms = 10.0 ** (target_rms_db / 20.0)
        gain = min(2.2, max(0.5, target_rms / rms))
    else:
        gain = 1.0

    # Peak-safe ceiling
    peak = max(abs(s) for s in centered) / 32768.0
    if peak * gain > 0.94:
        gain = 0.94 / max(peak, 1e-5)

    fade_in = min(int(sample_rate * 0.008), num_samples // 4)
    fade_out = min(int(sample_rate * 0.020), num_samples // 4)

    out = []
    for i, s in enumerate(centered):
        val = s * gain
        if i < fade_in:
            val *= i / float(max(1, fade_in))
        elif i >= num_samples - fade_out:
            val *= (num_samples - 1 - i) / float(max(1, fade_out))
        iv = int(round(val))
        out.append(max(-32768, min(32767, iv)))

    return struct.pack(f"<{len(out)}h", *out)


def wrap_wav(pcm_bytes: bytes, sample_rate: int = 24000) -> bytes:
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


# Priority Tier 1: Space Base Zumi + All 4 Galaxy Intros + Built-in Room/Market/Kitchen Zumi Intros & Wins + Remaining 5 Story Pages (All in Aoede!)
PRIORITY_INTRO_AND_GALAXIES = [
    (
        "gemini-zumi-base-hello",
        "zumi",
        "Merhaba! Ben Zumi! Ev İşleri, El Lezzeti, Çarşı ve Sağlık ya da Masal Galaksilerinden birine dokun, içindeki eğlenceli görevlerle yıldız yakıtı toplayalım!",
    ),
    (
        "gemini-zumi-base-ready",
        "zumi",
        "Yaşasın! Yakıtımız doldu! Haritaya dokun, Ev Gezegenime uçalım!",
    ),
    (
        "gemini-galaxy-ev-isleri",
        "zumi",
        "Ev İşleri Galaksisine hoş geldin! Odamızı toplayıp, çamaşırları ayırıp, oyuncak köşemizi pırıl pırıl yaparak yıldız yakıtı kazanacağız!",
    ),
    (
        "gemini-galaxy-el-lezzeti",
        "zumi",
        "El Lezzeti Galaksisine hoş geldin minik şef! Güneşli mutfakta nefis kahvaltılar, sağlıklı meyve tabakları ve yıldız pikniği hazırlayacağız!",
    ),
    (
        "gemini-galaxy-carsi-saglik",
        "zumi",
        "Çarşı ve Sağlık Galaksisine hoş geldin! Mahalle marketinde, çiftlik mandırasında ve sıcacık fırında en sağlıklı yiyecekleri seçeceğiz!",
    ),
    (
        "gemini-galaxy-masal-gece",
        "story",
        "Masal ve Gece Galaksisine hoş geldin! Uyku öncesi oda hazırlığı, masal kütüphanesi keşfi ve Pırıltı Yedi roketinin yıldız yolculuğu seni bekliyor!",
    ),
    (
        "gemini-zumi-room-intro",
        "zumi",
        "Odamızı üç aşamada pırıl pırıl yapalım! Birinci aşama: yerdeki kıyafetleri, oyuncakları ve çöpleri doğru kutulara sürükleyelim!",
    ),
    (
        "gemini-zumi-room-stage2",
        "zumi",
        "Yaşasın! Birinci aşama tamamlandı, yerdeki tüm eşyaları topladın! Şimdi ikinci aşamadayız: yatağın üzerindeki yorgana, bulut yastığa ve kediciğe dokun!",
    ),
    (
        "gemini-zumi-room-win",
        "zumi",
        "Muhteşem! Her üç aşamayı da tamamladın! Odamız masal kitabı gibi tertemiz oldu ve kırk yıldız yakıtı kazandık!",
    ),
    (
        "gemini-zumi-market-intro",
        "zumi",
        "Markete hoş geldin! Üç aşamada alışveriş yapacağız. Birinci aşama: sol taraftaki süt dolabının kapısını açıp sütleri ve peyniri sepete koyalım!",
    ),
    (
        "gemini-zumi-market-win",
        "zumi",
        "Yaşasın! Üç aşamalı sağlıklı market alışverişimizi tamamladık ve otuz yıldız yakıtı kazandık!",
    ),
    (
        "gemini-zumi-kitchen-intro",
        "zumi",
        "Güneşli mutfağımıza hoş geldin! Üç aşamada kahvaltı hazırlayacağız. Birinci aşama: ekmek kızartma makinesine ve tavaya ikişer kez dokunarak ekmeği kızartıp yumurtayı pişirelim!",
    ),
    (
        "gemini-zumi-kitchen-win",
        "zumi",
        "Üç aşamayı da tamamlayıp harika bir kahvaltı tepsisi hazırladın! Otuz yıldız yakıtı daha kazandık!",
    ),
    (
        "gemini-market-p2",
        "story",
        "Kırmızı elmalar parıl parıl gülümserken sarı terazi “Tıkır tıkır!” diye tartım yaparmış. “En taze meyveler ve sıcacık köy ekmeği burada!” dermiş manav amca.",
    ),
    (
        "gemini-kitchen-p1",
        "story",
        "Bir varmış, bir yokmuş... Altın güneş ışıkları mutfağa dolarken nane yeşili ekmek kızartma makinesi “Ting!” diye zıplamış! Mis gibi tereyağlı ekmek kokusu her yanı sarmış.",
    ),
    (
        "gemini-kitchen-p2",
        "story",
        "Döküm tavada cızırdayan yumurta tıpkı küçük bir sabah güneşine benziyormuş. Zumi neşeyle alkışlamış: “Harika kokuyor!” demiş.",
    ),
    (
        "gemini-kitchen-p3",
        "story",
        "Ahşap tahtada kırmızı domatesler, çıtır yeşil salatalıklar ve beyaz peynir tabağı maydanoz yapraklarıyla süslenmiş. Sofra adeta bir gökkuşağına dönüşmüş!",
    ),
    (
        "gemini-kitchen-p4",
        "story",
        "Mavi çiçekli sürahiden taze sütler bardaklara dolmuş. “Afiyet olsun!” demiş Zumi. Güne sağlıklı kahvaltıyla başlayan çocuklar tüm gün yıldız gibi parlamış!",
    ),
]

# Priority Tier 2: All 9 New Galaxy Levels' Intro & Victory Voices (Aoede!)
STORY_PAGES = [
    ("gemini-lvl-laundry-intro", "zumi", "İkinci görevimiz: Çamaşır ve Dolap Düzeni! Birinci aşamada yerdeki çorap ve tişörtü sepete atalım, sonra yastık ve yorganı düzeltelim!"),
    ("gemini-lvl-laundry-win", "zumi", "Harikasın! Çamaşırlar sepete gitti, yatağımız puf puf oldu ve otuz yıldız yakıtı kazandık!"),
    ("gemini-lvl-toy-intro", "zumi", "Ev İşleri Galaksisinin final görevi! Önce oyuncaklarımızı toplayalım, sonra kitapları ahşap kitaplığa dizip sevimli kedimizi sevelim!"),
    ("gemini-lvl-toy-win", "zumi", "Tebrikler süper kahraman! Oyuncak ve kitaplık köşemiz harika oldu, Ev İşleri Galaksisini yıldızlarla aydınlattın!"),
    ("gemini-lvl-snack-intro", "zumi", "El Lezzeti Galaksisinin ikinci görevine hoş geldin! Bugün Zumi için vitamin dolu sağlıklı bir meyve ve sandviç tabağı hazırlıyoruz!"),
    ("gemini-lvl-snack-win", "zumi", "Ellerine sağlık minik şef! Vitamin dolu sağlıklı tabağımız harika görünüyor, otuz yıldız yakıtı kazandık!"),
    ("gemini-lvl-picnic-intro", "zumi", "Yaşasın! Yıldız pikniğine gidiyoruz! Önce hasır piknik sepetimize süt ve elma koyalım, sonra köy ekmeği ile peynir tabağını ekleyelim!"),
    ("gemini-lvl-picnic-win", "zumi", "Muhteşem bir piknik sepeti hazırladın! Zumi ve Peluş Ayıcık bu lezzetlere bayılacak, otuz beş yıldız yakıtı kazandık!"),
    ("gemini-lvl-dairy-intro", "zumi", "Çiftlik Mandırasına hoş geldin! Sadece sağlıklı süt ve peynirleri seçelim. Renkli şeker ve gazoz yerine kemiklerimizi güçlendiren sütleri alalım!"),
    ("gemini-lvl-dairy-win", "zumi", "Aferin akıllı alışverişçi! En sağlıklı süt ve peynirleri seçtin, otuz yıldız yakıtı kazandık!"),
    ("gemini-lvl-bakery-intro", "zumi", "Çarşı ve Sağlık Galaksisinin üçüncü görevi: Fırın ve Manav Sepeti! Fırından sıcak köy ekmeği, manavdan taze elma ve sebzeler toplayalım!"),
    ("gemini-lvl-bakery-win", "zumi", "Bravo! Fırından ve manavdan en taze yiyecekleri topladın, Çarşı ve Sağlık Galaksisini harika tamamladın!"),
    ("gemini-lvl-bedtime-intro", "story", "Masal ve Gece Galaksisine hoş geldin! Uyku vakti yaklaşıyor. Önce bulut yastığı ve yorganı hazırlayalım, sonra kedimizi sevip mantar gece lambasını yakalım!"),
    ("gemini-lvl-bedtime-win", "story", "İyi geceler yıldız kaşifi! Odamız huzurlu bir uyku köşesine dönüştü ve otuz yıldız yakıtı kazandık!"),
    ("gemini-lvl-library-intro", "story", "Masal Kütüphanesine hoş geldin! Parlayan masal kitaplarını kitaplığa dizelim, okuma köşemize peluş ayıcığı yerleştirip sihirli ışığı yakalım!"),
    ("gemini-lvl-library-win", "story", "Harika bir kütüphaneci oldun! Tüm masal kitapları parıldıyor ve otuz beş yıldız yakıtı kazandık!"),
    ("gemini-lvl-rocket-intro", "zumi", "Büyük final görevi! Zumi’nin gemisi Pırıltı Yediyi eve yolculuk için hazırlayalım! Önce yol azığı süt ve elmayı yükleyelim, sonra ayıcık ve masal kitabını koyup rotayı başlatalım!"),
    ("gemini-lvl-rocket-win", "zumi", "Üç, iki, bir... Kalkışa hazırız! Pırıltı Yedi ışıl ışıl parlıyor, kırk yıldız yakıtı kazandık!"),
]


def build_director_prompt(text: str, role: str) -> str:
    spoken = prepare_turkish_phonetics(text)
    if role == "zumi":
        return (
            "Read aloud the following Turkish children's game line only, without adding extra commentary. "
            "Speak in a warm, friendly, joyful, natural Istanbul Turkish voice like a loving companion talking to a 5-7 year old child:\n\n"
            + spoken
        )
    return (
        "Read aloud the following Turkish children's fairy-tale page only, without adding extra commentary. "
        "Speak in a warm, loving, expressive natural Istanbul Turkish storyteller voice for a 5-7 year old child, with gentle warmth on quoted dialogues:\n\n"
        + spoken
    )


def synthesize_gemini_24k(api_key: str, text: str, role: str, voice_name: str, model: str) -> bytes:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    prompt = build_director_prompt(text, role)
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
    with urllib.request.urlopen(req, timeout=90) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        inline = data["candidates"][0]["content"]["parts"][0]["inlineData"]
        mime = inline.get("mimeType", "audio/L16;codec=pcm;rate=24000")
        raw = base64.b64decode(inline["data"])
        rate_match = re.search(r"rate=(\d+)", mime)
        src_rate = int(rate_match.group(1)) if rate_match else 24000
        # Keep FULL native 24kHz studio sample rate + gentle RMS mastering!
        mastered = master_pcm16(raw, src_rate)
        return wrap_wav(mastered, src_rate)


def main():
    parser = argparse.ArgumentParser(description="Generate 24kHz Director-Prompted Gemini TTS Turkish voices")
    parser.add_argument("--voice", default="Aoede", help="Gemini TTS voice (default Aoede, matching opening screen)")
    parser.add_argument("--model", default="gemini-2.5-flash-preview-tts", help="Gemini TTS model")
    parser.add_argument("--only-priority", action="store_true", help="Only generate Opening Intro + 4 Galaxies")
    parser.add_argument("--force", action="store_true", help="Overwrite existing WAV files with fresh 24kHz Director audio")
    parser.add_argument("--delay", type=float, default=6.5, help="Seconds to wait between API calls (respects free-tier RPM)")
    args = parser.parse_args()

    api_key = read_api_key()
    manifest = {"voice": f"Gemini-2.5-Director 24kHz ({args.voice})", "byText": {}}
    if os.path.exists(MANIFEST_PATH):
        with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
            manifest = json.load(f)

    manifest["voice"] = f"Gemini-2.5-Director 24kHz ({args.voice})"
    items = PRIORITY_INTRO_AND_GALAXIES if args.only_priority else (PRIORITY_INTRO_AND_GALAXIES + STORY_PAGES)

    generated = 0
    for file_id, role, text in items:
        wav_path = os.path.join(OUT_DIR, f"{file_id}.wav")
        key = normalize_key(text)

        if not args.force and os.path.exists(wav_path) and os.path.getsize(wav_path) > 15000:
            existing_words = manifest.get("byText", {}).get(key, {}).get("words", [])
            manifest["byText"][key] = {
                "url": f"/assets/audio/{file_id}.wav",
                "provider": "gemini",
                "words": existing_words,
            }
            print(f"[SKIP] {file_id}.wav already exists")
            continue

        wav_bytes = None
        for attempt in range(3):
            try:
                wav_bytes = synthesize_gemini_24k(api_key, text, role, args.voice, args.model)
                break
            except urllib.error.HTTPError as e:
                body = e.read().decode("utf-8", errors="ignore")
                print(f"[WARN] {file_id} attempt {attempt + 1} HTTP {e.code}: {body[:160]}")
                wait_sec = 18 if e.code == 429 else 4 * (attempt + 1)
                time.sleep(wait_sec)
            except Exception as ex:
                print(f"[WARN] {file_id} attempt {attempt + 1} err: {ex}")
                time.sleep(3 * (attempt + 1))

        if wav_bytes:
            with open(wav_path, "wb") as f:
                f.write(wav_bytes)
            existing_words = manifest.get("byText", {}).get(key, {}).get("words", [])
            manifest["byText"][key] = {
                "url": f"/assets/audio/{file_id}.wav",
                "provider": "gemini",
                "words": existing_words,
            }
            generated += 1
            print(f"[OK 24kHz] {file_id}.wav ({len(wav_bytes) // 1024} KB)")
            # Save manifest incrementally so partial runs are never lost
            with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
                json.dump(manifest, f, ensure_ascii=False, indent=2)
            time.sleep(args.delay)
        else:
            print(f"[FAIL] Skipped {file_id}")

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print(f"\nDone! Generated {generated} fresh 24kHz Director studio voice files.")


if __name__ == "__main__":
    main()
