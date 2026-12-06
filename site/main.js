// =========================================================================
// Yıldız Yakıtı — 60fps Akıcı Scrollytelling & Etkileşim Motoru
// =========================================================================

const STAGE_LABELS = [
  '1 / 4 • Sorumluluk ve Öz Bakım',
  '2 / 4 • Sağlıklı Beslenme ve Seçim',
  '3 / 4 • Dil Gelişimi ve Sesli Masal',
  '4 / 4 • Ekran Huzuru ve Güven',
];

const GALAXY_DATA = {
  'ev-isleri': {
    title: 'Ev İşleri Galaksisi',
    desc: 'Oda düzeni, çamaşır ayırma ve oyuncak köşesi görevleriyle sorumluluk bilinci.',
    bg: 'assets/bedroom-3d.jpg',
    levels: [
      {
        title: '1. Çocuk Odasını Topla',
        desc: 'Eşyaları doğru kutulara ayır, yatağı düzelt, kediyi sev ve gece lambasını yak.',
        fuel: '+40 Yıldız',
        sprite: 'assets/sprites/teddy-bear.png',
      },
      {
        title: '2. Çamaşır ve Dolap Düzeni',
        desc: 'Çizgili çorap ve uzay tişörtünü hasır sepete topla, bulut yastığı kabart.',
        fuel: '+30 Yıldız',
        sprite: 'assets/sprites/laundry.png',
      },
      {
        title: '3. Oyuncak ve Kitaplık Köşesi',
        desc: 'Peluş ayıcık, oyuncak roket ve masal kitaplarını ahşap raflara yerleştir.',
        fuel: '+35 Yıldız',
        sprite: 'assets/sprites/bookshelf.png',
      },
    ],
  },
  'el-lezzeti': {
    title: 'El Lezzeti Galaksisi',
    desc: 'Güneşli mutfakta kahvaltı hazırlama, sağlıklı meyve tabağı ve yıldız pikniği sepeti.',
    bg: 'assets/kitchen-3d.jpg',
    levels: [
      {
        title: '1. Güneşli Sabah Kahvaltısı',
        desc: 'Ekmeği kızart, yumurtayı pişir, sebzeleri doğra ve kahvaltı tepsisini hazırla.',
        fuel: '+35 Yıldız',
        sprite: 'assets/sprites/skillet-egg.png',
      },
      {
        title: '2. Sağlıklı Meyve ve Sandviç',
        desc: 'Köy ekmeği, kırmızı elma, sebze ve peynir tabağını çiçekli sürahiyle tamamla.',
        fuel: '+30 Yıldız',
        sprite: 'assets/sprites/tomato-cucumber.png',
      },
      {
        title: '3. Zumi’nin Yıldız Pikniği',
        desc: 'Hasır piknik sepetini çiftlik sütü, elma, ekmek ve peynirle doldur.',
        fuel: '+35 Yıldız',
        sprite: 'assets/sprites/shopping-basket.png',
      },
    ],
  },
  'carsi-saglik': {
    title: 'Çarşı ve Sağlık Galaksisi',
    desc: 'Mahalle marketi, çiftlik mandırası ve fırında şekerli ürünler yerine sağlıklı seçimler.',
    bg: 'assets/market-3d.jpg',
    levels: [
      {
        title: '1. Mahalle Marketinden Süt Al',
        desc: 'Süt dolabını aç, pirinç terazide meyveleri tart ve altın kasa zilini çal.',
        fuel: '+30 Yıldız',
        sprite: 'assets/sprites/milk-1.png',
      },
      {
        title: '2. Çiftlik Mandırası ve Peynir',
        desc: 'Gazoz ve lolipop yerine kemikleri güçlendiren taze süt ve peynirleri seç.',
        fuel: '+30 Yıldız',
        sprite: 'assets/sprites/cheese.png',
      },
      {
        title: '3. Fırın ve Manav Sepeti',
        desc: 'Fırından sıcak köy ekmeği, manavdan kırmızı elma ve sebzeleri topla.',
        fuel: '+35 Yıldız',
        sprite: 'assets/sprites/bread.png',
      },
    ],
  },
  'masal-gece': {
    title: 'Masal ve Gece Galaksisi',
    desc: 'Uyku öncesi oda hazırlığı, masal kütüphanesi keşfi ve Pırıltı-7 kalkış görevi.',
    bg: 'assets/space-base-3d.jpg',
    levels: [
      {
        title: '1. Uyku Öncesi Oda Hazırlığı',
        desc: 'Bulut yastığı kabart, kediciğe iyi geceler de ve mantar gece lambasını yak.',
        fuel: '+30 Yıldız',
        sprite: 'assets/sprites/pillow-blanket.png',
      },
      {
        title: '2. Masal Kütüphanesi Keşfi',
        desc: 'Masal kitaplarını kitaplığa diz, okuma köşesini kur ve ışığı aç.',
        fuel: '+35 Yıldız',
        sprite: 'assets/sprites/storybook.png',
      },
      {
        title: '3. Yıldız Gemisi Hazırlığı',
        desc: 'Yol azığını ve kabin eşyalarını yükle, Zumi-Yuvası rotasını başlat.',
        fuel: '+40 Yıldız',
        sprite: 'assets/sprites/pirilti-spaceship.png',
      },
    ],
  },
};

// =========================================================================
// 1. LERPED 60FPS SCROLL ENGINE (Fuel Bar + Parallax PNGs + Sticky Chapters)
// =========================================================================
const fuelFill = document.getElementById('scrollFuelFill');
const fuelVal = document.getElementById('navFuelVal');
const parallaxNodes = Array.from(document.querySelectorAll('[data-parallax]'));
const bgZumiNodes = Array.from(document.querySelectorAll('[data-bg-zumi]'));
const chapters = Array.from(document.querySelectorAll('.benefit-chapter'));
const stageSlides = Array.from(document.querySelectorAll('.stage-slide'));
const stickyDots = Array.from(document.querySelectorAll('.sticky-dot'));
const stickyStageLabel = document.getElementById('stickyStageLabel');

let targetScroll = window.scrollY;
let smoothScroll = window.scrollY;
let activeStepIdx = 0;

function setActiveStep(idx) {
  if (idx === activeStepIdx) return;
  activeStepIdx = idx;

  chapters.forEach((ch, i) => ch.classList.toggle('is-active', i === idx));
  stageSlides.forEach((sl, i) => sl.classList.toggle('is-active', i === idx));
  stickyDots.forEach((dt, i) => dt.classList.toggle('is-active', i === idx));
  if (stickyStageLabel) {
    stickyStageLabel.textContent = STAGE_LABELS[idx] || STAGE_LABELS[0];
  }
}

stickyDots.forEach((dot) => {
  dot.addEventListener('click', () => {
    const idx = parseInt(dot.dataset.gotoStep, 10);
    if (chapters[idx]) {
      chapters[idx].scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });
});

function scrollEngineLoop() {
  targetScroll = window.scrollY;
  smoothScroll += (targetScroll - smoothScroll) * 0.14;

  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const progress = Math.min(1, Math.max(0, smoothScroll / maxScroll));

  if (fuelFill) {
    fuelFill.style.width = `${(progress * 100).toFixed(2)}%`;
  }
  if (fuelVal) {
    fuelVal.textContent = `%${Math.round(progress * 100)}`;
  }

  // GPU-accelerated parallax for floating hand-painted PNGs
  const vh = window.innerHeight;
  parallaxNodes.forEach((el) => {
    const speed = parseFloat(el.dataset.parallax) || 0;
    const rect = el.getBoundingClientRect();
    const centerOffset = (rect.top + rect.height / 2 - vh / 2) / vh;
    const ty = centerOffset * speed * -1.4;
    el.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
  });

  // Large editorial background Zumi illustrations gliding smoothly from left/right edges
  const vw = window.innerWidth;
  const maxOp = vw > 1520 ? 0.88 : vw > 960 ? 0.42 : 0.2;
  bgZumiNodes.forEach((el) => {
    const side = el.dataset.bgZumi; // 'left' or 'right'
    const dir = side === 'left' ? -1 : 1;
    const rect = el.getBoundingClientRect();
    // 0 when far from viewport, smoothly reaches 1 when comfortably in view
    const centerDist = Math.abs(rect.top + rect.height / 2 - vh * 0.52) / (vh * 0.9);
    const presence = Math.max(0, Math.min(1, 1 - centerDist));
    // Smooth cubic ease-out curve
    const eased = 1 - Math.pow(1 - presence, 2.4);

    const tx = dir * (1 - eased) * 145;
    const ty = ((rect.top + rect.height / 2 - vh / 2) / vh) * -44;
    const rot = dir * (-3 - (1 - eased) * 7);

    el.style.opacity = (eased * maxOp).toFixed(3);
    el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
  });

  // Determine which benefit chapter is closest to vertical center
  if (chapters.length > 0 && window.innerWidth > 960) {
    const viewportMid = vh * 0.5;
    let bestIdx = activeStepIdx;
    let bestDist = Infinity;
    chapters.forEach((ch, i) => {
      const r = ch.getBoundingClientRect();
      const chMid = r.top + r.height / 2;
      const dist = Math.abs(chMid - viewportMid);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    });
    setActiveStep(bestIdx);
  }

  requestAnimationFrame(scrollEngineLoop);
}

requestAnimationFrame(scrollEngineLoop);

// =========================================================================
// 2. GALAXY SEGMENTED EXPLORER WITH SMOOTH TRANSITION
// =========================================================================
function renderGalaxy(galaxyId, animate = true) {
  const data = GALAXY_DATA[galaxyId];
  if (!data) return;

  const panel = document.getElementById('galaxyPanel');
  const apply = () => {
    const bgEl = document.getElementById('galaxyStageBg');
    const titleEl = document.getElementById('galaxyStageTitle');
    const descEl = document.getElementById('galaxyStageDesc');
    const levelsEl = document.getElementById('galaxyStageLevels');

    if (bgEl) {
      bgEl.src = data.bg;
      bgEl.alt = data.title;
    }
    if (titleEl) titleEl.textContent = data.title;
    if (descEl) descEl.textContent = data.desc;

    if (levelsEl) {
      levelsEl.innerHTML = data.levels
        .map(
          (lvl) => `
        <div class="level-item">
          <div class="level-icon">
            <img src="${lvl.sprite}" alt="${lvl.title}" loading="lazy" />
          </div>
          <div class="level-copy">
            <div class="level-top">
              <h4>${lvl.title}</h4>
              <span class="level-reward">${lvl.fuel}</span>
            </div>
            <p>${lvl.desc}</p>
          </div>
        </div>`
        )
        .join('');
    }
  };

  document.querySelectorAll('.seg-btn').forEach((btn) => {
    const isActive = btn.dataset.galaxy === galaxyId;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });

  if (animate && panel) {
    panel.classList.add('is-switching');
    setTimeout(() => {
      apply();
      panel.classList.remove('is-switching');
    }, 140);
  } else {
    apply();
  }
}

document.querySelectorAll('.seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => renderGalaxy(btn.dataset.galaxy, true));
});

renderGalaxy('ev-isleri', false);

// =========================================================================
// 3. LIVE 24KHZ GEMINI AOEDE AUDIO PREVIEW PLAYER
// =========================================================================
let currentAudio = null;
let currentBtn = null;
let audioRaf = null;

function stopAudio() {
  if (audioRaf) {
    cancelAnimationFrame(audioRaf);
    audioRaf = null;
  }
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (currentBtn) {
    currentBtn.classList.remove('is-playing');
    const txt = currentBtn.querySelector('.voice-btn-text');
    if (txt && currentBtn.dataset.originalLabel) {
      txt.textContent = currentBtn.dataset.originalLabel;
    }
    const playIcon = currentBtn.querySelector('.icon-play');
    const pauseIcon = currentBtn.querySelector('.icon-pause');
    if (playIcon) playIcon.style.display = 'block';
    if (pauseIcon) pauseIcon.style.display = 'none';

    const targetId = currentBtn.dataset.progressTarget;
    if (targetId) {
      const fill = document.getElementById(targetId);
      if (fill) fill.style.width = '0%';
      const status = document.getElementById('storyAudioStatus');
      if (status) status.textContent = '24 kHz Türkçe Masalcı Anlatımı';
    }
    currentBtn = null;
  }
}

document.querySelectorAll('[data-audio]').forEach((btn) => {
  const txtEl = btn.querySelector('.voice-btn-text');
  if (txtEl) btn.dataset.originalLabel = txtEl.textContent;

  btn.addEventListener('click', () => {
    const same = currentBtn === btn;
    stopAudio();
    if (same) return;

    const audio = new Audio(btn.dataset.audio);
    audio.volume = 0.96;
    currentAudio = audio;
    currentBtn = btn;

    btn.classList.add('is-playing');
    if (txtEl) txtEl.textContent = 'Durdur';

    const playIcon = btn.querySelector('.icon-play');
    const pauseIcon = btn.querySelector('.icon-pause');
    if (playIcon) playIcon.style.display = 'none';
    if (pauseIcon) pauseIcon.style.display = 'block';

    const targetId = btn.dataset.progressTarget;
    const fill = targetId ? document.getElementById(targetId) : null;
    const status = targetId ? document.getElementById('storyAudioStatus') : null;
    if (status) status.textContent = 'Oynatılıyor…';

    const tick = () => {
      if (!currentAudio || currentAudio !== audio) return;
      if (fill && isFinite(audio.duration) && audio.duration > 0) {
        fill.style.width = `${(audio.currentTime / audio.duration) * 100}%`;
      }
      if (!audio.paused && !audio.ended) {
        audioRaf = requestAnimationFrame(tick);
      }
    };

    audio.addEventListener('play', () => {
      audioRaf = requestAnimationFrame(tick);
    });
    audio.addEventListener('ended', stopAudio);
    audio.addEventListener('error', stopAudio);
    audio.play().catch(stopAudio);
  });
});

// =========================================================================
// 4. FAQ ACCORDION, MOBILE MENU & SCROLL REVEAL
// =========================================================================
document.querySelectorAll('.faq-q').forEach((qBtn) => {
  qBtn.addEventListener('click', () => {
    const item = qBtn.closest('.faq-item');
    const answer = item.querySelector('.faq-a');
    const wasOpen = item.classList.contains('open');

    document.querySelectorAll('.faq-item').forEach((other) => {
      other.classList.remove('open');
      other.querySelector('.faq-a').style.maxHeight = null;
    });

    if (!wasOpen) {
      item.classList.add('open');
      answer.style.maxHeight = `${answer.scrollHeight + 16}px`;
    }
  });
});

const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const navLinks = document.getElementById('navLinks');
if (mobileMenuBtn && navLinks) {
  mobileMenuBtn.addEventListener('click', () => navLinks.classList.toggle('open'));
  navLinks.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => navLinks.classList.remove('open'));
  });
}

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        revealObserver.unobserve(e.target);
      }
    });
  },
  { threshold: 0.1 }
);

document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

// =========================================================================
// 5. FREE PRINTABLE COLORING BOOK (10 A4 PDFs + FILTER + LIGHTBOX MODAL)
// =========================================================================
const COLORING_PAGES = [
  {
    num: '01',
    category: 'uzay',
    galaxyLabel: 'Zumi ve Uzay',
    title: 'Zumi ve Pırıltı-7 Roketi',
    habitTag: 'Giriş Sayfası • Yıldız Yakıtı',
    prompt: 'Pırıltı-7’nin gövdesini ve Zumi’nin yıldız antenini istediğin renklere boya! Bugün uzay yolculuğuna hazır olmak için hangi güzel alışkanlığı yaptın?',
    pdf: 'assets/pdfs/01-zumi-ve-pirilti-7.pdf',
    fileName: '01-Zumi-ve-Pirilti-7-Roketi.pdf',
    preview: 'assets/pdfs/previews/01.png',
  },
  {
    num: '02',
    category: 'ev-isleri',
    galaxyLabel: 'Ev İşleri',
    title: 'Peluş Ayıcık ve Oyuncak Köşesi',
    habitTag: 'Sorumluluk ve Oda Düzeni',
    prompt: 'Kitaplıktaki masal kitaplarını gökkuşağı renklerine boya! Boyaman bitince odandaki 3 oyuncağı kendi yerine yerleştirmeye ne dersin?',
    pdf: 'assets/pdfs/02-pelus-ayicik-ve-oyuncak-kosesi.pdf',
    fileName: '02-Pelus-Ayicik-ve-Oyuncak-Kosesi.pdf',
    preview: 'assets/pdfs/previews/02.png',
  },
  {
    num: '03',
    category: 'ev-isleri',
    galaxyLabel: 'Ev İşleri',
    title: 'Çamaşır Sepeti ve Bulut Yastık',
    habitTag: 'Öz Bakım ve Kıyafet Düzeni',
    prompt: 'Çizgili çorapları ve gezegenli tişörtü rengârenk boya! Akşam çıkardığın kıyafetleri çamaşır sepetine atarak Zumi’ye yıldız yakıtı kazandır.',
    pdf: 'assets/pdfs/03-camasir-sepeti-ve-bulut-yastik.pdf',
    fileName: '03-Camasir-Sepeti-ve-Bulut-Yastik.pdf',
    preview: 'assets/pdfs/previews/03.png',
  },
  {
    num: '04',
    category: 'el-lezzeti',
    galaxyLabel: 'El Lezzeti',
    title: 'Güneşli Sabah Kahvaltısı',
    habitTag: 'Sağlıklı Kahvaltı Rutini',
    prompt: 'Taze elmaları, çiçekli süt sürahisini ve sıcacık güneşi boya! Sabah kahvaltısında en sevdiğin sağlıklı yiyecek hangisi?',
    pdf: 'assets/pdfs/04-gunesli-sabah-kahvaltisi.pdf',
    fileName: '04-Gunesli-Sabah-Kahvaltisi.pdf',
    preview: 'assets/pdfs/previews/04.png',
  },
  {
    num: '05',
    category: 'el-lezzeti',
    galaxyLabel: 'El Lezzeti',
    title: 'Zumi’nin Yıldız Pikniği',
    habitTag: 'Paylaşım ve Doğal Beslenme',
    prompt: 'Piknik örtüsünün karelerini iki farklı renkle desenle! Meyve ve peynir gibi doğal yiyecekler vücudumuza yıldız enerjisi verir.',
    pdf: 'assets/pdfs/05-zuminin-yildiz-piknigi.pdf',
    fileName: '05-Zuminin-Yildiz-Piknigi.pdf',
    preview: 'assets/pdfs/previews/05.png',
  },
  {
    num: '06',
    category: 'carsi-saglik',
    galaxyLabel: 'Çarşı ve Sağlık',
    title: 'Mahalle Marketi ve Sağlıklı Sepet',
    habitTag: 'Bilinçli Seçim ve Alışveriş',
    prompt: 'Domatesleri kıpkırmızı, salatalıkları yemyeşil boya! Markete gittiğinde ailenle birlikte sağlıklı süt ve taze meyve seçebilir misin?',
    pdf: 'assets/pdfs/06-mahalle-marketi-saglikli-sepet.pdf',
    fileName: '06-Mahalle-Marketi-ve-Saglikli-Sepet.pdf',
    preview: 'assets/pdfs/previews/06.png',
  },
  {
    num: '07',
    category: 'masal-gece',
    galaxyLabel: 'Masal ve Gece',
    title: 'Uyuyan Tekir Kedi ve Mantar Lamba',
    habitTag: 'Sakin Akşam ve Uyku Rutini',
    prompt: 'Mantar gece lambasının beneklerini ve pofuduk tekir kediyi boya! Uyku saati geldiğinde ekranı kapatıp sakinleşmek uykunu güzelleştirir.',
    pdf: 'assets/pdfs/07-uyuyan-tekir-kedi-ve-mantar-lamba.pdf',
    fileName: '07-Uyuyan-Tekir-Kedi-ve-Mantar-Lamba.pdf',
    preview: 'assets/pdfs/previews/07.png',
  },
  {
    num: '08',
    category: 'masal-gece',
    galaxyLabel: 'Masal ve Gece',
    title: 'Sihirli Masal Kitapçığı',
    habitTag: 'Dil Gelişimi ve Okuma Sevgisi',
    prompt: 'Kitaptan yükselen yıldızları ve minik roketi parlat! Bu akşam uyumadan önce annen veya babanla birlikte kısa bir masal okumaya ne dersin?',
    pdf: 'assets/pdfs/08-sihirli-masal-kitapcigi.pdf',
    fileName: '08-Sihirli-Masal-Kitapcigi.pdf',
    preview: 'assets/pdfs/previews/08.png',
  },
  {
    num: '09',
    category: 'uzay',
    galaxyLabel: 'Zumi ve Uzay',
    title: '4 Galaksi Yıldız Haritası',
    habitTag: 'El-Göz Koordinasyonu ve Rota',
    prompt: 'Kesikli yıldız yolunu renkli kaleminle birleştirerek Pırıltı-7’yi tüm gezegenlerden geçir ve en tepedeki Zumi-Yuvası’na ulaştır!',
    pdf: 'assets/pdfs/09-dort-galaksi-yildiz-haritasi.pdf',
    fileName: '09-4-Galaksi-Yildiz-Haritasi.pdf',
    preview: 'assets/pdfs/previews/09.png',
  },
  {
    num: '10',
    category: 'uzay',
    galaxyLabel: 'Zumi ve Uzay',
    title: 'Zumi-Yuvası ve Aile Kavuşması',
    habitTag: 'Büyük Final • Evine Kavuşma',
    prompt: 'Tebrikler kâşif! Zumi topladığın yıldız yakıtlarıyla ailesine kavuştu. Mantar evleri ve gökyüzündeki kalpleri en mutlu renklerle boya!',
    pdf: 'assets/pdfs/10-zumi-yuvasi-aile-kavusmasi.pdf',
    fileName: '10-Zumi-Yuvasi-ve-Aile-Kavusmasi.pdf',
    preview: 'assets/pdfs/previews/10.png',
  },
];

const COVER_ITEM = {
  num: 'Kapak',
  galaxyLabel: '11 Sayfalık Tam Paket',
  title: 'Yıldız Yakıtı Boyama Kitabı (Tam Set)',
  prompt: 'Özel boyanabilir kapak ve 4 galaksiden 10 ayrı A4 boyama sayfası tek PDF dosyasında bir arada! Çocuklar kapağa kendi adını yazıp boyayabilir.',
  pdf: 'assets/pdfs/yildiz-yakiti-10-sayfa-boyama-kitabi.pdf',
  fileName: 'Yildiz-Yakiti-10-Sayfa-Boyama-Kitabi.pdf',
  preview: 'assets/pdfs/previews/cover.png',
};

const pdfGrid = document.getElementById('coloringPdfGrid');
const pdfModal = document.getElementById('pdfModal');
const pdfModalImg = document.getElementById('pdfModalImg');
const pdfModalBadge = document.getElementById('pdfModalBadge');
const pdfModalTitle = document.getElementById('pdfModalTitle');
const pdfModalHabit = document.getElementById('pdfModalHabit');
const pdfModalDownload = document.getElementById('pdfModalDownload');
const pdfModalAddCart = document.getElementById('pdfModalAddCart');
const pdfModalOpenTab = document.getElementById('pdfModalOpenTab');
const pdfModalPrev = document.getElementById('pdfModalPrev');
const pdfModalNext = document.getElementById('pdfModalNext');
const previewCoverBtn = document.getElementById('previewCoverBtn');

// Cart (Boyama Sepetim) DOM & State
const CART_STORAGE_KEY = 'yildiz_yakiti_coloring_cart_v1';
const cartToggleBtn = document.getElementById('cartToggleBtn');
const cartCountBadge = document.getElementById('cartCountBadge');
const cartDrawer = document.getElementById('cartDrawer');
const cartBody = document.getElementById('cartBody');
const cartHeadSub = document.getElementById('cartHeadSub');
const cartDownloadSelectedBtn = document.getElementById('cartDownloadSelectedBtn');
const cartDownloadLabel = document.getElementById('cartDownloadLabel');
const cartClearBtn = document.getElementById('cartClearBtn');
const addAllCartBtn = document.getElementById('addAllCartBtn');
const cartToast = document.getElementById('cartToast');
const cartToastText = document.getElementById('cartToastText');
const cartToastOpenBtn = document.getElementById('cartToastOpenBtn');

let cartSet = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '[]');
  if (Array.isArray(saved)) {
    saved.forEach((n) => {
      if (typeof n === 'number' && n >= 0 && n < COLORING_PAGES.length) cartSet.add(n);
    });
  }
} catch (_) {
  /* ignore storage errors */
}

let toastTimer = null;
let currentModalIdx = -1; // -1 = cover, 0..9 = COLORING_PAGES index

function saveCart() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(Array.from(cartSet).sort((a, b) => a - b)));
  } catch (_) {
    /* ignore */
  }
}

function showCartToast(msg) {
  if (!cartToast || !cartToastText) return;
  cartToastText.textContent = msg;
  cartToast.classList.add('is-visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    cartToast.classList.remove('is-visible');
  }, 3200);
}

function spawnBasketStars(cx, cy) {
  const vectors = [
    [-34, -26],
    [0, -40],
    [34, -24],
    [-28, 20],
    [28, 22],
    [14, -34],
  ];
  vectors.forEach(([bx, by]) => {
    const star = document.createElement('span');
    star.className = 'cart-burst-star';
    star.textContent = '★';
    star.style.left = `${cx}px`;
    star.style.top = `${cy}px`;
    star.style.setProperty('--bx', `${bx}px`);
    star.style.setProperty('--by', `${by}px`);
    document.body.appendChild(star);
    setTimeout(() => star.remove(), 700);
  });
}

function pulseBasketTarget() {
  if (!cartToggleBtn) return;
  cartToggleBtn.classList.remove('is-bouncing');
  void cartToggleBtn.offsetWidth;
  cartToggleBtn.classList.add('is-bouncing');
  setTimeout(() => cartToggleBtn.classList.remove('is-bouncing'), 560);

  const rect = cartToggleBtn.getBoundingClientRect();
  spawnBasketStars(rect.left + rect.width / 2, rect.top + rect.height / 2);
}

/**
 * 60fps Parabolic Quadratic Bézier Fly-to-Basket Animation
 */
function flyToBasket(sourceEl, previewSrc, onLand) {
  if (!sourceEl || !cartToggleBtn) {
    if (onLand) onLand();
    return;
  }

  const sRect = sourceEl.getBoundingClientRect();
  const tRect = cartToggleBtn.getBoundingClientRect();

  const clone = document.createElement('img');
  clone.src = previewSrc;
  clone.alt = '';
  clone.className = 'cart-fly-clone';

  const startW = Math.min(130, Math.max(76, sRect.width * 0.72));
  const startH = startW * (297 / 210);
  const startX = sRect.left + sRect.width / 2;
  const startY = sRect.top + sRect.height / 2;
  const endX = tRect.left + tRect.width / 2;
  const endY = tRect.top + tRect.height / 2;

  // Control point lifted gracefully above the midpoint for an organic parabolic arc
  const ctrlX = (startX + endX) / 2 + (startX < endX ? -48 : 48);
  const ctrlY = Math.min(startY, endY) - Math.max(110, Math.abs(startY - endY) * 0.35);

  clone.style.width = `${startW}px`;
  clone.style.height = `${startH}px`;
  clone.style.left = `${-startW / 2}px`;
  clone.style.top = `${-startH / 2}px`;
  clone.style.transform = `translate3d(${startX}px, ${startY}px, 0) scale(1) rotate(0deg)`;
  document.body.appendChild(clone);

  const duration = 640;
  const startTime = performance.now();

  function step(now) {
    const raw = Math.min(1, (now - startTime) / duration);
    // Smooth ease-in-out cubic
    const t = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
    const inv = 1 - t;

    const x = inv * inv * startX + 2 * inv * t * ctrlX + t * t * endX;
    const y = inv * inv * startY + 2 * inv * t * ctrlY + t * t * endY;
    const scale = 1 - 0.82 * t;
    const rot = (startX < endX ? 1 : -1) * Math.sin(t * Math.PI) * 18;
    const opacity = raw > 0.82 ? 1 - (raw - 0.82) / 0.18 : 1;

    clone.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;
    clone.style.opacity = opacity.toFixed(3);

    if (raw < 1) {
      requestAnimationFrame(step);
    } else {
      clone.remove();
      pulseBasketTarget();
      if (onLand) onLand();
    }
  }

  requestAnimationFrame(step);
}

function updateCartUI() {
  const count = cartSet.size;
  if (cartCountBadge) cartCountBadge.textContent = String(count);
  if (cartToggleBtn) cartToggleBtn.classList.toggle('has-items', count > 0);
  if (cartHeadSub) {
    cartHeadSub.textContent =
      count === 0
        ? 'Henüz boyama sayfası seçilmedi'
        : `${count} ücretsiz A4 boyama sayfası seçildi`;
  }

  // Sync card buttons
  document.querySelectorAll('[data-add-cart]').forEach((btn) => {
    const idx = parseInt(btn.dataset.addCart, 10);
    const added = cartSet.has(idx);
    btn.classList.toggle('is-added', added);
    const lbl = btn.querySelector('.cart-btn-txt');
    if (lbl) lbl.textContent = added ? 'Sepette ✓' : 'Sepete Ekle';
  });

  // Sync modal button
  if (pdfModalAddCart && currentModalIdx >= 0) {
    const added = cartSet.has(currentModalIdx);
    const span = pdfModalAddCart.querySelector('span');
    if (span) span.textContent = added ? 'Sepette ✓ (Sepeti Aç)' : 'Sepete Ekle';
  }

  // Render drawer list
  if (cartBody) {
    if (count === 0) {
      cartBody.innerHTML = `
        <div class="cart-empty">
          <img src="assets/sprites/shopping-basket.png" alt="" />
          <h4>Sepetiniz henüz boş</h4>
          <p>Beğendiğiniz boyama sayfalarında “Sepete Ekle” butonuna tıklayıp kendi paketinizi oluşturabilirsiniz.</p>
          <button type="button" class="btn btn-zumi-gold btn-sm" id="cartEmptyAddAllBtn">10 Sayfayı Ekle</button>
        </div>
      `;
      const emptyAdd = document.getElementById('cartEmptyAddAllBtn');
      if (emptyAdd) {
        emptyAdd.addEventListener('click', () => {
          COLORING_PAGES.forEach((_, i) => cartSet.add(i));
          saveCart();
          updateCartUI();
          pulseBasketTarget();
        });
      }
    } else {
      const sorted = Array.from(cartSet).sort((a, b) => a - b);
      cartBody.innerHTML = sorted
        .map((idx) => {
          const item = COLORING_PAGES[idx];
          return `
            <div class="cart-item">
              <img src="${item.preview}" alt="${item.title}" />
              <div class="cart-item-info">
                <strong>${item.num}. ${item.title}</strong>
                <span>${item.galaxyLabel}</span>
              </div>
              <div class="cart-item-actions">
                <a href="${item.pdf}" download="${item.fileName}" class="cart-item-dl" title="PDF İndir" aria-label="${item.title} indir">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                </a>
                <button type="button" class="cart-item-rm" data-remove-cart="${idx}" title="Sepetten çıkar" aria-label="${item.title} çıkar">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>
          `;
        })
        .join('');

      cartBody.querySelectorAll('[data-remove-cart]').forEach((btn) => {
        btn.addEventListener('click', () => {
          cartSet.delete(parseInt(btn.dataset.removeCart, 10));
          saveCart();
          updateCartUI();
        });
      });
    }
  }

  if (cartDownloadSelectedBtn && cartDownloadLabel) {
    cartDownloadSelectedBtn.disabled = count === 0;
    cartDownloadLabel.textContent =
      count === COLORING_PAGES.length
        ? '10 Sayfalık Tam Kitapçığı İndir (PDF)'
        : count > 0
          ? `Seçilenleri İndir (${count} PDF)`
          : 'Seçilenleri İndir';
  }
}

function addItemToCart(idx, sourceEl) {
  const item = COLORING_PAGES[idx];
  if (!item) return;

  if (cartSet.has(idx)) {
    openCartDrawer();
    return;
  }

  flyToBasket(sourceEl, item.preview, () => {
    cartSet.add(idx);
    saveCart();
    updateCartUI();
    showCartToast(`${item.num}. ${item.title} sepete eklendi`);
  });
}

function openCartDrawer() {
  if (!cartDrawer) return;
  cartDrawer.classList.add('is-open');
  cartDrawer.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeCartDrawer() {
  if (!cartDrawer) return;
  cartDrawer.classList.remove('is-open');
  cartDrawer.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

function triggerDownload(href, fileName) {
  const a = document.createElement('a');
  a.href = href;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function renderColoringGrid() {
  if (!pdfGrid) return;
  pdfGrid.innerHTML = COLORING_PAGES.map(
    (item, idx) => `
      <article class="pdf-card" data-category="${item.category}">
        <button type="button" class="pdf-thumb-btn" data-open-pdf="${idx}" aria-label="${item.title} önizle">
          <img src="${item.preview}" alt="${item.title} boyama sayfası" loading="lazy" />
          <span class="pdf-num-pill">${item.num}</span>
          <span class="pdf-zoom-hint" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
              <line x1="11" y1="8" x2="11" y2="14" />
              <line x1="8" y1="11" x2="14" y2="11" />
            </svg>
          </span>
        </button>

        <div class="pdf-card-body">
          <span class="pdf-galaxy-tag">${item.galaxyLabel}</span>
          <h4>${item.title}</h4>
          <p class="pdf-habit-tag">${item.habitTag}</p>
        </div>

        <div class="pdf-card-actions">
          <button type="button" class="pdf-btn-cart" data-add-cart="${idx}">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            <span class="cart-btn-txt">Sepete Ekle</span>
          </button>
          <a href="${item.pdf}" download="${item.fileName}" class="pdf-btn-download" title="Doğrudan PDF indir" aria-label="${item.title} PDF indir">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          </a>
        </div>
      </article>
    `
  ).join('');

  pdfGrid.querySelectorAll('[data-open-pdf]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openPdfModal(parseInt(btn.dataset.openPdf, 10));
    });
  });

  pdfGrid.querySelectorAll('[data-add-cart]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.addCart, 10);
      const card = btn.closest('.pdf-card');
      const thumbImg = card ? card.querySelector('.pdf-thumb-btn img') : btn;
      addItemToCart(idx, thumbImg);
    });
  });

  updateCartUI();
}

function updateModalContent(idx) {
  currentModalIdx = idx;
  const isCover = idx === -1;
  const item = isCover ? COVER_ITEM : COLORING_PAGES[idx];
  if (!item) return;

  if (pdfModalImg) {
    pdfModalImg.src = item.preview;
    pdfModalImg.alt = `${item.title} önizleme`;
  }
  if (pdfModalBadge) {
    pdfModalBadge.textContent = isCover
      ? `Kapak • ${item.galaxyLabel}`
      : `${item.num} / 10 • ${item.galaxyLabel}`;
  }
  if (pdfModalTitle) pdfModalTitle.textContent = item.title;
  if (pdfModalHabit) pdfModalHabit.textContent = item.prompt;
  if (pdfModalDownload) {
    pdfModalDownload.href = item.pdf;
    pdfModalDownload.setAttribute('download', item.fileName);
    const span = pdfModalDownload.querySelector('span');
    if (span) {
      span.textContent = isCover ? 'Tam Kitapçığı İndir (11 Sayfalık PDF)' : 'Bu Sayfayı PDF Olarak İndir';
    }
  }
  if (pdfModalOpenTab) {
    pdfModalOpenTab.href = item.pdf;
  }
  if (pdfModalAddCart) {
    pdfModalAddCart.style.display = isCover ? 'none' : 'inline-flex';
    const span = pdfModalAddCart.querySelector('span');
    if (span && !isCover) {
      span.textContent = cartSet.has(idx) ? 'Sepette ✓ (Sepeti Aç)' : 'Sepete Ekle';
    }
  }
  if (pdfModalPrev) pdfModalPrev.style.visibility = isCover ? 'hidden' : 'visible';
  if (pdfModalNext) pdfModalNext.style.visibility = isCover ? 'hidden' : 'visible';
}

function openPdfModal(idx) {
  if (!pdfModal) return;
  updateModalContent(idx);
  pdfModal.classList.add('is-open');
  pdfModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closePdfModal() {
  if (!pdfModal) return;
  pdfModal.classList.remove('is-open');
  pdfModal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

renderColoringGrid();

if (previewCoverBtn) {
  previewCoverBtn.addEventListener('click', () => openPdfModal(-1));
}

document.querySelectorAll('[data-close-modal]').forEach((el) => {
  el.addEventListener('click', closePdfModal);
});

if (pdfModalPrev) {
  pdfModalPrev.addEventListener('click', () => {
    if (currentModalIdx < 0) return;
    const prev = (currentModalIdx - 1 + COLORING_PAGES.length) % COLORING_PAGES.length;
    updateModalContent(prev);
  });
}

if (pdfModalNext) {
  pdfModalNext.addEventListener('click', () => {
    if (currentModalIdx < 0) return;
    const next = (currentModalIdx + 1) % COLORING_PAGES.length;
    updateModalContent(next);
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && cartDrawer && cartDrawer.classList.contains('is-open')) {
    closeCartDrawer();
    return;
  }
  if (!pdfModal || !pdfModal.classList.contains('is-open')) return;
  if (e.key === 'Escape') closePdfModal();
  if (e.key === 'ArrowLeft' && currentModalIdx >= 0) {
    updateModalContent((currentModalIdx - 1 + COLORING_PAGES.length) % COLORING_PAGES.length);
  }
  if (e.key === 'ArrowRight' && currentModalIdx >= 0) {
    updateModalContent((currentModalIdx + 1) % COLORING_PAGES.length);
  }
});

// Cart Drawer & Button Event Listeners
if (cartToggleBtn) cartToggleBtn.addEventListener('click', openCartDrawer);
if (cartToastOpenBtn) {
  cartToastOpenBtn.addEventListener('click', () => {
    if (cartToast) cartToast.classList.remove('is-visible');
    openCartDrawer();
  });
}
document.querySelectorAll('[data-close-cart]').forEach((el) => {
  el.addEventListener('click', closeCartDrawer);
});

if (pdfModalAddCart) {
  pdfModalAddCart.addEventListener('click', () => {
    if (currentModalIdx < 0) return;
    if (cartSet.has(currentModalIdx)) {
      closePdfModal();
      openCartDrawer();
      return;
    }
    const idx = currentModalIdx;
    const item = COLORING_PAGES[idx];
    const srcEl = pdfModalImg || pdfModalAddCart;
    flyToBasket(srcEl, item.preview, () => {
      cartSet.add(idx);
      saveCart();
      updateCartUI();
      showCartToast(`${item.num}. ${item.title} sepete eklendi`);
    });
  });
}

if (addAllCartBtn) {
  addAllCartBtn.addEventListener('click', () => {
    const fanSheets = Array.from(document.querySelectorAll('.bundle-fan .fan-sheet'));
    const sources = fanSheets.length ? fanSheets : [addAllCartBtn];
    sources.forEach((el, i) => {
      setTimeout(() => {
        const preview = COLORING_PAGES[i % COLORING_PAGES.length].preview;
        flyToBasket(el, preview, i === sources.length - 1 ? () => {
          COLORING_PAGES.forEach((_, idx) => cartSet.add(idx));
          saveCart();
          updateCartUI();
          showCartToast('10 boyama sayfasının tamamı sepete eklendi');
        } : null);
      }, i * 110);
    });
  });
}

if (cartClearBtn) {
  cartClearBtn.addEventListener('click', () => {
    cartSet.clear();
    saveCart();
    updateCartUI();
  });
}

if (cartDownloadSelectedBtn) {
  cartDownloadSelectedBtn.addEventListener('click', () => {
    const sorted = Array.from(cartSet).sort((a, b) => a - b);
    if (sorted.length === 0) return;
    if (sorted.length === COLORING_PAGES.length) {
      triggerDownload(COVER_ITEM.pdf, COVER_ITEM.fileName);
      showCartToast('11 sayfalık tam boyama kitabı indiriliyor…');
      return;
    }
    sorted.forEach((idx, i) => {
      const item = COLORING_PAGES[idx];
      setTimeout(() => triggerDownload(item.pdf, item.fileName), i * 260);
    });
    showCartToast(`${sorted.length} boyama PDF’i indiriliyor…`);
  });
}

// Category filter pills
document.querySelectorAll('.pdf-filter-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const filter = btn.dataset.pdfFilter;
    document.querySelectorAll('.pdf-filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.pdf-card').forEach((card) => {
      const match = filter === 'all' || card.dataset.category === filter;
      card.classList.toggle('is-hidden', !match);
    });
  });
});

// =========================================================================
// 6. INTERACTIVE 4-SCENE PANORAMIC HERO SHOWCASE + SUBTLE 3D TILT
// =========================================================================
const heroScenes = Array.from(document.querySelectorAll('[data-hero-scene]'));
const heroTabs = Array.from(document.querySelectorAll('[data-hero-tab]'));
const heroStage = document.getElementById('heroStage');
const heroWindow = document.getElementById('heroWindow');
const heroSceneTitle = document.getElementById('heroSceneTitle');

let activeHeroScene = 0;
let heroTimer = null;

function setHeroScene(idx) {
  if (!heroScenes.length) return;
  activeHeroScene = idx % heroScenes.length;
  heroScenes.forEach((sc, i) => {
    const active = i === activeHeroScene;
    sc.classList.toggle('is-active', active);
    if (active && heroSceneTitle && sc.dataset.sceneTitle) {
      heroSceneTitle.textContent = sc.dataset.sceneTitle;
    }
  });
  heroTabs.forEach((tb, i) => {
    const on = i === activeHeroScene;
    tb.classList.toggle('is-active', on);
    tb.setAttribute('aria-selected', String(on));
  });
}

function startHeroAutoplay() {
  if (heroTimer) clearInterval(heroTimer);
  heroTimer = setInterval(() => {
    setHeroScene(activeHeroScene + 1);
  }, 4800);
}

heroTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const idx = parseInt(tab.dataset.heroTab, 10);
    setHeroScene(idx);
    startHeroAutoplay();
  });
});

if (heroScenes.length > 0) {
  setHeroScene(0);
  startHeroAutoplay();
}

if (heroStage && heroWindow) {
  heroStage.addEventListener('mouseenter', () => {
    if (heroTimer) clearInterval(heroTimer);
  });
  heroStage.addEventListener('mousemove', (e) => {
    if (window.innerWidth <= 960) return;
    const rect = heroStage.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    heroWindow.style.transform = `rotateY(${(nx * 4).toFixed(2)}deg) rotateX(${(-ny * 3.5).toFixed(2)}deg)`;
  });
  heroStage.addEventListener('mouseleave', () => {
    heroWindow.style.transform = 'rotateY(0deg) rotateX(0deg)';
    startHeroAutoplay();
  });
}
