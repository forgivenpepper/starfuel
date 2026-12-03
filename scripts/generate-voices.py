import asyncio
import hashlib
import json
import os
import re
import edge_tts

VOICE = "tr-TR-EmelNeural"
OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "assets", "audio")
os.makedirs(OUT_DIR, exist_ok=True)


def normalize_key(text: str) -> str:
    """Normalizes Turkish text for deterministic lookup matching in soundEngine.ts."""
    t = text.strip().lower()
    t = re.sub(r"\s+", " ", t)
    return t


# 1. All 16 Fairy-Tale Booklet Pages (Warm, Gentle Storyteller Cadence)
STORY_PAGES = [
    # Space Base
    (
        "story-space-p1",
        "Bir varmış, bir yokmuş... Pırıl pırıl yıldızların arasında, Pırıltı-7 adlı bakır gemisiyle dolaşan neşeli bir uzaylı yaşarmış! Adı Zumi’ymiş.",
    ),
    (
        "story-space-p2",
        "Bir akşam gemisinin ışıkları yavaşça sönmüş. “Eyvah! Yıldız yakıtım azaldı!” demiş Zumi ve mor kristallerle parlayan yumuşacık bir asteroide konmuş.",
    ),
    (
        "story-space-p3",
        "Çok uzaklarda, yemyeşil Zumi-Yuvası gezegeninde annesi ve babası teleskopla gökyüzüne bakıyormuş. “Acaba Zumi ne zaman gelecek?” diye fısıldamışlar.",
    ),
    (
        "story-space-p4",
        "Sen odanı topladıkça ve güzel alışkanlıklar kazandıkça altın yıldızlar gökyüzüne yükselmiş! Pırıltı-7 yeniden parlamış ve Zumi ailesine kavuşmuş!",
    ),
    # Room Cleanup
    (
        "story-room-p1",
        "Bir varmış, bir yokmuş... Güneşli bir sabah kırmızı kurdeleli peluş ayıcık Pofuduk, halının üzerindeki çorapların arasında yolunu kaybetmiş! “Kimse beni duyuyor mu?” diye seslenmiş.",
    ),
    (
        "story-room-p2",
        "Zumi gülümseyerek gelmiş: “Hiç üzülme Pofuduk! Çizgili çorap hasır sepete, oyuncak roket ve kitaplar ahşap kitaplığa yerleşince her yer pırıl pırıl olur!” demiş.",
    ),
    (
        "story-room-p3",
        "Renkli yorgan özenle katlanmış, bulut yastık puf puf kabartılmış. Oda öyle ferahlamış ki yıldız tozları neşeyle dans etmiş!",
    ),
    (
        "story-room-p4",
        "Mantar gece lambası sıcacık yanınca pencere kenarındaki turuncu tekir kedi gözlerini kısmış. “Mırrr... Artık en güzel rüyaları görebiliriz!” diyerek uykuya dalmış.",
    ),
    # Grocery Market
    (
        "story-market-p1",
        "Bir varmış, bir yokmuş... Yeşil tepelerin ardındaki Bulut Çiftliği’nden gelen cam süt şişeleri, sabah erkenden mahalle marketinin serin dolabına dizilirmiş.",
    ),
    (
        "story-market-p2",
        "Kırmızı elmalar parıl parıl gülümserken sarı terazi “Tıkır tıkır!” diye tartım yaparmış. “En taze meyveler ve sıcacık köy ekmeği burada!” dermiş manav amca.",
    ),
    (
        "story-market-p3",
        "Zumi renkli şekerlemelere bakıp gülümsemiş: “Bugün listemizde süt, peynir, elma ve ekmek var! Sağlıklı yiyecekler bizi çok güçlü yapar!” demiş.",
    ),
    (
        "story-market-p4",
        "Hasır sepet sağlıklı yiyeceklerle dolunca kasadaki altın zil “Çın çın!” diye çalmış! Zumi’nin roketi otuz yıldız yakıtı daha kazanmış!",
    ),
    # Kitchen Breakfast
    (
        "story-kitchen-p1",
        "Bir varmış, bir yokmuş... Altın güneş ışıkları mutfağa dolarken nane yeşili ekmek kızartma makinesi “Ting!” diye zıplamış! Mis gibi tereyağlı ekmek kokusu her yanı sarmış.",
    ),
    (
        "story-kitchen-p2",
        "Döküm tavada cızırdayan yumurta tıpkı küçük bir sabah güneşine benziyormuş. Zumi neşeyle alkışlamış: “Harika kokuyor!” demiş.",
    ),
    (
        "story-kitchen-p3",
        "Ahşap tahtada kırmızı domatesler, çıtır yeşil salatalıklar ve beyaz peynir tabağı maydanoz yapraklarıyla süslenmiş. Sofra adeta bir gökkuşağına dönüşmüş!",
    ),
    (
        "story-kitchen-p4",
        "Mavi çiçekli sürahiden taze sütler bardaklara dolmuş. “Afiyet olsun!” demiş Zumi. Güne sağlıklı kahvaltıyla başlayan çocuklar tüm gün yıldız gibi parlamış!",
    ),
    # Star Map Storyboard 3 Scenes
    (
        "map-story-1",
        "Küçük uzaylı Zumi uzayda gezerken gemisi Pırıltı Yedi nin yıldız yakıtı bitti ve küçük mor bir asteroide indi.",
    ),
    (
        "map-story-2",
        "Çok uzaktaki yemyeşil Ev Gezegeninde, Zumi nin ailesi mantar evlerinin önünde teleskopla yolunu gözlüyor.",
    ),
    (
        "map-story-3",
        "Sen odadaki eşyaları doğru kutulara topladıkça Yıldız Yakıtı kazanacaksın. Gemimiz haritada yıldız taşlarını geçerek Zumi yi evine ulaştıracak!",
    ),
]

# 2. Key Zumi In-Game Mission Intros, Victories & Helpful Prompts (Cheerful Zumi Tone)
ZUMI_LINES = [
    ("zumi-base-hello", "Merhaba! Ben Zumi! Ev Gezegenimdeki aileme kavuşmam için gezegen görevlerine dokunup yıldız yakıtı toplar mısın?"),
    ("zumi-base-ready", "Yaşasın! Yakıtımız doldu! Haritaya dokun, Ev Gezegenime uçalım!"),
    ("zumi-map-home", "İşte benim Ev Gezegenim! Mantar evimizde annem, babam ve kardeşim teleskopla beni bekliyor. Yıldız taşlarını doldurup eve uçalım!"),
    ("zumi-map-home-done", "Yaşasın! Yakıtımız tamamen doldu ve Zumi Ev Gezegenindeki ailesine kavuştu!"),
    ("zumi-room-intro", "Odamızı üç aşamada pırıl pırıl yapalım! Birinci aşama: yerdeki kıyafetleri, oyuncakları ve çöpleri doğru kutulara sürükleyelim!"),
    ("zumi-room-win", "Muhteşem! Her üç aşamayı da tamamladın! Odamız masal kitabı gibi tertemiz oldu ve kırk yıldız yakıtı kazandık!"),
    ("zumi-room-stage2", "Yaşasın! Birinci aşama tamamlandı, yerdeki tüm eşyaları topladın! Şimdi ikinci aşamadayız: yatağın üzerindeki yorgana, bulut yastığa ve kediciğe dokun!"),
    ("zumi-room-quilt", "Harika! Renkli yorganımızı düzelttik. Şimdi başucundaki bulut yastığı kabartalım!"),
    ("zumi-room-pillow", "Bulut yastığımız puf puf oldu! Şimdi minderindeki kediciğe dokunup onu sevelim!"),
    ("zumi-room-cat", "Kediciğimiz çok mutlu oldu! İkinci aşama tamamlandı! Şimdi halıdaki yıldız tozlarını süpürüp gece lambasını kontrol edelim!"),
    ("zumi-room-lamp", "Mantar gece lambamız sıcacık parlıyor!"),
    ("zumi-market-intro", "Markete hoş geldin! Üç aşamada alışveriş yapacağız. Birinci aşama: sol taraftaki süt dolabının kapısını açıp sütleri ve peyniri sepete koyalım!"),
    ("zumi-market-fridge", "Süt dolabı açıldı! Şimdi iki taze sütü ve peyniri hasır sepete sürükleyelim!"),
    ("zumi-market-weigh", "Terazide tartım tamam! Elmamız ve köy ekmeğimiz tam kıvamında. Şimdi ikisini de sepete sürükleyebilirsin!"),
    ("zumi-market-scan", "Bip! Tüm sağlıklı ürünlerimizi kasada kontrol ettik! Şimdi sağ alttaki altın kasa ziline dokun!"),
    ("zumi-market-win", "Yaşasın! Üç aşamalı sağlıklı market alışverişimizi tamamladık ve otuz yıldız yakıtı kazandık!"),
    ("zumi-kitchen-intro", "Güneşli mutfağımıza hoş geldin! Üç aşamada kahvaltı hazırlayacağız. Birinci aşama: ekmek kızartma makinesine ve tavaya ikişer kez dokunarak ekmeği kızartıp yumurtayı pişirelim!"),
    ("zumi-kitchen-win", "Üç aşamayı da tamamlayıp harika bir kahvaltı tepsisi hazırladın! Otuz yıldız yakıtı daha kazandık!"),
    ("zumi-hint-sock", "Çizgili çorap yıkanmak için Çamaşır Sepetine gitmek istiyor!"),
    ("zumi-hint-tshirt", "Uzay tişörtü kirlenmiş, onu Çamaşır Sepetine bırakalım mı?"),
    ("zumi-hint-book", "Masal kitabı rafta durmayı çok sever! Kitaplığı deneyelim."),
    ("zumi-hint-rocket", "Oyuncak roketin yeri Kitaplık rafı!"),
    ("zumi-hint-teddy", "Peluş ayıcık Kitaplıktaki arkadaşlarının yanına gitmek istiyor."),
    ("zumi-hint-banana", "Muz kabuğu bir atık, onu Çöp Kutusuna atabiliriz!"),
    ("zumi-hint-paper", "Buruşuk kağıdı Çöp Kutusuna atarak odayı tertemiz yapalım!"),
    ("zumi-hint-juice", "Boş meyve suyu kutusunun yeri Çöp Kutusu!"),
]


async def synthesize_item(file_id: str, text: str, rate: str, pitch: str):
    mp3_path = os.path.join(OUT_DIR, f"{file_id}.mp3")
    communicate = edge_tts.Communicate(
        text,
        voice=VOICE,
        rate=rate,
        pitch=pitch,
        boundary="WordBoundary",
    )

    words_timing = []
    audio_chunks = bytearray()

    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            audio_chunks.extend(chunk["data"])
        elif chunk["type"] == "WordBoundary":
            # offset is in 100-nanosecond ticks -> convert to milliseconds
            ms = int(chunk["offset"] / 10000)
            words_timing.append({"t": ms, "w": chunk["text"]})

    with open(mp3_path, "wb") as f:
        f.write(audio_chunks)

    print(f"Generated {file_id}.mp3 ({len(audio_chunks) // 1024} KB, {len(words_timing)} words)")
    return {
        "url": f"/assets/audio/{file_id}.mp3",
        "words": words_timing,
    }


async def main():
    manifest = {
        "voice": VOICE,
        "byText": {},
    }

    # Generate all 19 storytelling pages (warm gentle storyteller rate/pitch)
    for file_id, text in STORY_PAGES:
        entry = await synthesize_item(file_id, text, rate="-9%", pitch="+3Hz")
        manifest["byText"][normalize_key(text)] = entry

    # Generate all 26 Zumi mission voice lines (lively cheerful Zumi rate/pitch)
    for file_id, text in ZUMI_LINES:
        entry = await synthesize_item(file_id, text, rate="-2%", pitch="+8Hz")
        manifest["byText"][normalize_key(text)] = entry

    manifest_path = os.path.join(OUT_DIR, "voice-manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print(f"\nDone! Saved {len(manifest['byText'])} neural Turkish MP3 voices to {manifest_path}")


if __name__ == "__main__":
    asyncio.run(main())
