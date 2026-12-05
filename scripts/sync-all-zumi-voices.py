import asyncio
import glob
import hashlib
import json
import os
import re
import edge_tts

VOICE = "tr-TR-EmelNeural"
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DIR = os.path.join(ROOT_DIR, "src")
OUT_DIR = os.path.join(ROOT_DIR, "public", "assets", "audio")
MANIFEST_PATH = os.path.join(OUT_DIR, "voice-manifest.json")
os.makedirs(OUT_DIR, exist_ok=True)


def normalize_key(text: str) -> str:
    t = text.strip().lower()
    t = re.sub(r"\s+", " ", t)
    return t


def prepare_for_speech(text: str) -> str:
    t = text.strip()
    t = re.sub(r"\s+", " ", t)
    t = re.sub(r"Pırıltı-7’nin", "Pırıltı Yedi’nin", t, flags=re.IGNORECASE)
    t = re.sub(r"Pırıltı-7'nin", "Pırıltı Yedi’nin", t, flags=re.IGNORECASE)
    t = re.sub(r"Pırıltı-7’yi", "Pırıltı Yedi’yi", t, flags=re.IGNORECASE)
    t = re.sub(r"Pırıltı-7", "Pırıltı Yedi", t, flags=re.IGNORECASE)
    return t


def unescape_js_str(s: str) -> str:
    return (
        s.replace("\\'", "'")
        .replace('\\"', '"')
        .replace("\\n", " ")
        .strip()
    )


def extract_all_game_texts() -> set[str]:
    """Scans src/**/*.ts, src/**/*.tsx, and src/data/missions.json for every Turkish spoken line."""
    found: set[str] = set()

    # Regexes for single/double quoted string literals following known voice keys or speakTurkish()
    patterns = [
        r"speakTurkish\(\s*'((?:[^'\\]|\\.)+)'\s*\)",
        r'speakTurkish\(\s*"((?:[^"\\]|\\.)+)"\s*\)',
        r"(?:introVoice|victoryVoice|voiceHint|gentleHint|introSpeech|completionSpeech|voiceText|voice)\s*:\s*'((?:[^'\\]|\\.)+)'",
        r'(?:introVoice|victoryVoice|voiceHint|gentleHint|introSpeech|completionSpeech|voiceText|voice)\s*:\s*"((?:[^"\\]|\\.)+)"',
        r"text\s*:\s*'((?:[^'\\]|\\.)+)'",
        r'text\s*:\s*"((?:[^"\\]|\\.)+)"',
        r"speechText\s*:\s*'((?:[^'\\]|\\.)+)'",
        r'speechText\s*:\s*"((?:[^"\\]|\\.)+)"',
        # STOP_VOICE_LINES in StarJourneyMap.tsx
        r"'(?:base-asteroid|room-cleanup|grocery-milk|breakfast-prep|home-planet)'\s*:\s*'((?:[^'\\]|\\.)+)'",
    ]

    files = (
        glob.glob(os.path.join(SRC_DIR, "**", "*.ts"), recursive=True)
        + glob.glob(os.path.join(SRC_DIR, "**", "*.tsx"), recursive=True)
        + glob.glob(os.path.join(SRC_DIR, "**", "*.json"), recursive=True)
    )

    for path in files:
        if "LevelDesignStudio.tsx" in path or "geminiTts.ts" in path or "elevenLabsTts.ts" in path:
            continue
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()

        # Also check JSON keys
        if path.endswith(".json"):
            for m in re.finditer(r'"(?:introSpeech|completionSpeech|gentleHint)"\s*:\s*"((?:[^"\\]|\\.)+)"', content):
                txt = unescape_js_str(m.group(1))
                if len(txt) >= 8:
                    found.add(txt)
            continue

        for pat in patterns:
            for m in re.finditer(pat, content, flags=re.DOTALL):
                txt = unescape_js_str(m.group(1))
                # Skip template variables or code snippets
                if "${" in txt or len(txt) < 8:
                    continue
                if "Read aloud" in txt or "Speak " in txt:
                    continue
                found.add(txt)

    # Also add common fallback strings from CustomSceneMission & RoomCleanupMission
    extras = [
        "Bu bugün listemizde yok, parlayan sağlıklı eşyalara dokunalım!",
        "Harikasın! Tüm görevleri tamamladın!",
        "Yaşasın! Yakıtımız doldu! Haritaya dokun, Ev Gezegenime uçalım!",
        "Odamızı 3 aşamada toplayalım: önce eşyalar, sonra yatak ve kedicik, en son halı ve gece lambası!",
        "Merhaba! Ben Zumi! Ev İşleri, El Lezzeti, Çarşı ve Sağlık ya da Masal Galaksilerinden birine dokun, içindeki eğlenceli görevlerle yıldız yakıtı toplayalım!",
    ]
    for e in extras:
        found.add(e)

    return found


async def synthesize_natural_zumi(sem: asyncio.Semaphore, file_id: str, text: str) -> tuple[str, dict]:
    async with sem:
        mp3_path = os.path.join(OUT_DIR, f"{file_id}.mp3")
        spoken = prepare_for_speech(text)

        for attempt in range(3):
            try:
                # Natural, warm, un-warped Istanbul Turkish (pitch="+0Hz" eliminates artificial chipmunk warble!)
                communicate = edge_tts.Communicate(
                    spoken,
                    voice=VOICE,
                    rate="-5%",
                    pitch="+0Hz",
                    boundary="WordBoundary",
                )
                words_timing = []
                audio_chunks = bytearray()
                async for chunk in communicate.stream():
                    if chunk["type"] == "audio":
                        audio_chunks.extend(chunk["data"])
                    elif chunk["type"] == "WordBoundary":
                        ms = int(chunk["offset"] / 10000)
                        words_timing.append({"t": ms, "w": chunk["text"]})

                if len(audio_chunks) > 500:
                    with open(mp3_path, "wb") as f:
                        f.write(audio_chunks)
                    return normalize_key(text), {
                        "url": f"/assets/audio/{file_id}.mp3",
                        "provider": "neural",
                        "words": words_timing,
                    }
            except Exception as ex:
                if attempt == 2:
                    print(f"[ERR] {file_id}: {ex}")
                await asyncio.sleep(1.5 * (attempt + 1))

        return normalize_key(text), {}


async def main():
    manifest = {"voice": "Gemini-2.5-Flash-TTS (Aoede) + EmelNeural (Natural)", "byText": {}}
    if os.path.exists(MANIFEST_PATH):
        with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
            manifest = json.load(f)

    manifest["voice"] = "Gemini-2.5-Flash-TTS (Aoede) + EmelNeural (Natural)"
    by_text = manifest.get("byText", {})

    all_texts = sorted(extract_all_game_texts())
    print(f"Found {len(all_texts)} total unique Turkish voice lines across src/!")

    tasks_to_run = []
    preserved_gemini = 0

    for txt in all_texts:
        key = normalize_key(txt)
        existing = by_text.get(key)
        # ALWAYS preserve our studio Gemini Aoede WAVs untouched!
        if existing and (existing.get("provider") == "gemini" or "gemini-" in existing.get("url", "")):
            preserved_gemini += 1
            continue

        # Reuse existing filename if already mapped to an mp3, else deterministic short hash
        if existing and existing.get("url", "").startswith("/assets/audio/") and existing["url"].endswith(".mp3"):
            file_id = os.path.splitext(os.path.basename(existing["url"]))[0]
        else:
            h = hashlib.md5(key.encode("utf-8")).hexdigest()[:8]
            file_id = f"zumi-v2-{h}"

        tasks_to_run.append((file_id, txt))

    print(f"Preserving {preserved_gemini} Gemini Aoede WAV entries.")
    print(f"Generating/upgrading {len(tasks_to_run)} Zumi & level voice files (natural pitch +0Hz, rate -5%)...")

    sem = asyncio.Semaphore(6)
    coros = [synthesize_natural_zumi(sem, fid, txt) for fid, txt in tasks_to_run]

    done_count = 0
    for coro in asyncio.as_completed(coros):
        key, entry = await coro
        if entry:
            by_text[key] = entry
            done_count += 1
            if done_count % 15 == 0 or done_count == len(tasks_to_run):
                print(f"  Progress: {done_count} / {len(tasks_to_run)} generated")

    manifest["byText"] = by_text
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print(f"\nDONE! Total entries in voice-manifest.json: {len(by_text)} (Gemini Aoede preserved: {preserved_gemini})")


if __name__ == "__main__":
    asyncio.run(main())
