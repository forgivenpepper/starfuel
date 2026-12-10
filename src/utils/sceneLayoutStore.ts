import { useEffect, useState } from 'react';
import { MissionConfig } from '../types/game';
import { GalaxyId } from '../data/galaxies';
import {
  EXTRA_GALAXY_LEVEL_DEFINITIONS,
  EXTRA_GALAXY_LEVEL_LAYOUTS,
} from '../data/galaxyLevels';
import {
  loadAllAudiosFromIdb,
  removeAudioFromIdb,
  saveAudioToIdb,
} from './geminiTts';

export type EditableSceneId = string;

export type NodeIdleAnimation = 'none' | 'float' | 'bounce' | 'pulse' | 'wiggle' | 'spin-slow';
export type NodeShadowStyle = 'none' | 'soft' | 'strong' | 'gold-glow' | 'cyan-glow';
export type NodeSoundEffect = 'pickup' | 'sparkle' | 'drop' | 'meow' | 'bell' | 'bounce';
export type NodeRoleType =
  | 'interactive'
  | 'decorative'
  | 'storybook-trigger'
  | 'target-zone';

export interface StoryBookPage {
  id: string;
  title: string;
  text: string;
  illustration: string;
  /** Optional user-recorded voice or uploaded MP3/WAV audio data URL */
  audioUrl?: string;
  /** Optional soft sound effect played when turning onto this page */
  sfxOnOpen?: NodeSoundEffect;
}

export interface RoomStoryBookConfig {
  title: string;
  subtitle: string;
  coverIllustration: string;
  themeColor?: 'crimson-gold' | 'emerald-forest' | 'royal-night' | 'honey-amber';
  pages: StoryBookPage[];
}

export interface SceneNodeConfig {
  id: string;
  label: string;
  sprite: string;
  /** Horizontal center position in percentage (0 - 100) */
  x: number;
  /** Vertical center position in percentage (0 - 100) */
  y: number;
  /** Visual size in pixels (width & height of sprite) */
  size: number;
  /** Rotation angle in degrees (-180 to 180) */
  rotation: number;
  /** Optional width percentage for rectangular hitboxes (e.g. fridge door) */
  widthPct?: number;
  /** Optional height percentage for rectangular hitboxes (e.g. fridge door) */
  heightPct?: number;
  /** Layer order (1 - 50) */
  zIndex?: number;
  /** Opacity percentage (10 - 100) */
  opacity?: number;
  /** Brightness percentage (50 - 150) */
  brightness?: number;
  /** Horizontal mirror flip */
  flipX?: boolean;
  /** Vertical mirror flip */
  flipY?: boolean;
  /** Lock position in editor to prevent accidental dragging */
  locked?: boolean;
  /** Continuous idle animation in game */
  idleAnimation?: NodeIdleAnimation;
  /** Drop-shadow or glow preset */
  shadowStyle?: NodeShadowStyle;
  /** Optional text badge shown under the object */
  badgeText?: string;
  /** Sound effect played when interacted with */
  soundEffect?: NodeSoundEffect;
  /** Stage number (1, 2, or 3) this item belongs to */
  stage?: 1 | 2 | 3;
  /** Whether the node is visible */
  visible?: boolean;
  /** True if added by the user from the asset library as an extra prop */
  isCustomProp?: boolean;
  /** For custom scenes (or added items): whether this prop is an interactive task item */
  isInteractiveTask?: boolean;
  /** Optional decoy/healthy-choice flag: tapping gives gentle feedback without completing the stage */
  isDecoy?: boolean;
  /** Optional voice line spoken by Zumi when tapped/collected */
  voiceHint?: string;
}

export interface SceneAtmosphereConfig {
  /** Background zoom percentage (80 - 160) */
  bgScale: number;
  /** Background horizontal offset (-50 to 50) */
  bgOffsetX: number;
  /** Background vertical offset (-50 to 50) */
  bgOffsetY: number;
  /** Background fit mode */
  bgFit: 'cover' | 'contain' | 'fill';
  /** Background brightness (50 - 140) */
  bgBrightness: number;
  /** Background contrast (70 - 140) */
  bgContrast: number;
  /** Background blur in px (0 - 10) */
  bgBlur: number;
  /** Ambient color overlay preset */
  lightingPreset: 'daylight' | 'warm-sunset' | 'cozy-night' | 'cool-morning' | 'magic-purple';
  /** Ambient tint opacity (0 - 60) */
  ambientOpacity: number;
  /** Show Zumi top guide bar */
  showZumiGuide: boolean;
  /** Show 3-stage ribbon bar */
  showStageBar: boolean;
  /** Show bottom container/tray/basket bar */
  showBottomBar: boolean;
}

export interface CustomSceneDefinition {
  id: string;
  /** Which Galaxy this level belongs to (e.g., 'ev-isleri', 'el-lezzeti', 'carsi-saglik', 'masal-gece') */
  galaxyId?: GalaxyId;
  /** Ordering inside its Galaxy (1, 2, 3...) */
  levelOrder?: number;
  title: string;
  subtitle: string;
  backgroundUrl: string;
  fuelReward: number;
  isBuiltIn?: boolean;
  /** Base gameplay template ('room-cleanup' | 'grocery-milk' | 'breakfast-prep' | 'custom') */
  templateType?: 'room-cleanup' | 'grocery-milk' | 'breakfast-prep' | 'custom';
  introVoice?: string;
  victoryVoice?: string;
  stage1Label?: string;
  stage2Label?: string;
  stage3Label?: string;
  atmosphere?: SceneAtmosphereConfig;
  portalTheme: {
    primary: string;
    secondary: string;
    glow: string;
    ringColor: string;
  };
  storyBook: RoomStoryBookConfig;
}

export type AllScenesLayoutMap = Record<string, Record<string, SceneNodeConfig>>;

export const DEFAULT_ATMOSPHERE: SceneAtmosphereConfig = {
  bgScale: 100,
  bgOffsetX: 0,
  bgOffsetY: 0,
  bgFit: 'cover',
  bgBrightness: 100,
  bgContrast: 100,
  bgBlur: 0,
  lightingPreset: 'daylight',
  ambientOpacity: 0,
  showZumiGuide: true,
  showStageBar: true,
  showBottomBar: true,
};

export const STORYBOOK_ASSET_LIBRARY: { id: string; label: string; sprite: string }[] = [
  { id: 'storybook', label: 'Masal Kitabı', sprite: '/assets/sprites/storybook.png' },
  { id: 'zumi-normal', label: 'Zumi (Normal)', sprite: '/assets/sprites/zumi-normal.png' },
  { id: 'zumi-cheering', label: 'Zumi (Sevinen)', sprite: '/assets/sprites/zumi-cheering.png' },
  { id: 'pirilti-spaceship', label: 'Pırıltı-7 Roketi', sprite: '/assets/sprites/pirilti-spaceship.png' },
  { id: 'zumi-home-planet', label: 'Zumi-Yuvası Gezegeni', sprite: '/assets/sprites/zumi-home-planet.png' },
  { id: 'laundry', label: 'Çamaşır Sepeti', sprite: '/assets/sprites/laundry.png' },
  { id: 'bookshelf', label: 'Ahşap Kitaplık', sprite: '/assets/sprites/bookshelf.png' },
  { id: 'trash', label: 'Pedallı Çöp Kutusu', sprite: '/assets/sprites/trash.png' },
  { id: 'striped-sock', label: 'Çizgili Yün Çorap', sprite: '/assets/sprites/striped-sock.png' },
  { id: 'space-tshirt', label: 'Uzaylı Tişört', sprite: '/assets/sprites/space-tshirt.png' },
  { id: 'toy-rocket', label: 'Oyuncak Roket', sprite: '/assets/sprites/toy-rocket.png' },
  { id: 'teddy-bear', label: 'Peluş Ayıcık', sprite: '/assets/sprites/teddy-bear.png' },
  { id: 'banana-peel', label: 'Muz Kabuğu', sprite: '/assets/sprites/banana-peel.png' },
  { id: 'crumpled-paper', label: 'Buruşuk Kağıt', sprite: '/assets/sprites/crumpled-paper.png' },
  { id: 'juice-box', label: 'Meyve Suyu Kutusu', sprite: '/assets/sprites/juice-box.png' },
  { id: 'ginger-cat', label: 'Uyuyan Tekir Kedi', sprite: '/assets/sprites/ginger-cat.png' },
  { id: 'mushroom-lamp', label: 'Mantar Gece Lambası', sprite: '/assets/sprites/mushroom-lamp.png' },
  { id: 'pillow-blanket', label: 'Bulut Yastık & Yorgan', sprite: '/assets/sprites/pillow-blanket.png' },
  { id: 'milk-1', label: 'Pembe Kapaklı Süt', sprite: '/assets/sprites/milk-1.png' },
  { id: 'milk-2', label: 'Mavi Yıldızlı Süt', sprite: '/assets/sprites/milk-2.png' },
  { id: 'cheese', label: 'Çiftlik Peyniri', sprite: '/assets/sprites/cheese.png' },
  { id: 'apple', label: 'Kırmızı Elma', sprite: '/assets/sprites/apple.png' },
  { id: 'bread', label: 'Köy Ekmeği', sprite: '/assets/sprites/bread.png' },
  { id: 'lollipop', label: 'Renkli Lolipop', sprite: '/assets/sprites/lollipop.png' },
  { id: 'soda', label: 'Pembe Gazoz', sprite: '/assets/sprites/soda.png' },
  { id: 'shopping-basket', label: 'Hasır Market Sepeti', sprite: '/assets/sprites/shopping-basket.png' },
  { id: 'brass-scale', label: 'Pirinç Manav Terazisi', sprite: '/assets/sprites/brass-scale.png' },
  { id: 'toaster-toast', label: 'Ekmek Kızartma Makinesi', sprite: '/assets/sprites/toaster-toast.png' },
  { id: 'skillet-egg', label: 'Tavada Yumurta', sprite: '/assets/sprites/skillet-egg.png' },
  { id: 'milk-pitcher', label: 'Çiçekli Süt Sürahisi', sprite: '/assets/sprites/milk-pitcher.png' },
  { id: 'cheese-olives', label: 'Peynir & Zeytin Tabağı', sprite: '/assets/sprites/cheese-olives.png' },
  { id: 'tomato-cucumber', label: 'Domates & Salatalık Tahtası', sprite: '/assets/sprites/tomato-cucumber.png' },
];

export const BUILTIN_BACKGROUNDS: { id: string; label: string; url: string }[] = [
  { id: 'bg-space', label: 'Uzay Üssü', url: '/assets/space-base-3d.jpg' },
  { id: 'bg-bedroom', label: 'Çocuk Odası', url: '/assets/bedroom-3d.jpg' },
  { id: 'bg-market', label: 'Mahalle Bakkalı', url: '/assets/market-3d.jpg' },
  { id: 'bg-dairy', label: 'Çiftlik Mandırası', url: '/assets/dairy-farm-3d.jpg' },
  { id: 'bg-bakery', label: 'Taş Fırın & Manav', url: '/assets/bakery-3d.jpg' },
  { id: 'bg-kitchen', label: 'Güneşli Mutfak', url: '/assets/kitchen-3d.jpg' },
];

/**
 * Helper that computes inline CSS transform, filter, and animation classes for any SceneNodeConfig
 */
export function getNodeVisualStyle(
  node: SceneNodeConfig,
  extraTransform: string = ''
): {
  style: React.CSSProperties;
  animClass: string;
} {
  const scaleX = node.flipX ? -1 : 1;
  const scaleY = node.flipY ? -1 : 1;
  const flipStr = scaleX !== 1 || scaleY !== 1 ? ` scale(${scaleX}, ${scaleY})` : '';

  const shadowMap: Record<NodeShadowStyle, string> = {
    none: '',
    soft: 'drop-shadow(0 5px 8px rgba(38,24,14,0.38))',
    strong: 'drop-shadow(0 10px 16px rgba(18,12,28,0.65))',
    'gold-glow': 'drop-shadow(0 0 12px rgba(255,224,125,0.95))',
    'cyan-glow': 'drop-shadow(0 0 12px rgba(56,189,248,0.95))',
  };

  const shadowCss = shadowMap[node.shadowStyle || 'soft'];
  const brightCss =
    node.brightness !== undefined && node.brightness !== 100
      ? `brightness(${node.brightness}%)`
      : '';
  const combinedFilter = [shadowCss, brightCss].filter(Boolean).join(' ') || undefined;

  const animMap: Record<NodeIdleAnimation, string> = {
    none: '',
    float: 'animate-float-slow',
    bounce: 'animate-bounce',
    pulse: 'animate-pulse',
    wiggle: 'animate-wiggle',
    'spin-slow': 'animate-spin-slow',
  };

  return {
    style: {
      left: `${node.x}%`,
      top: `${node.y}%`,
      zIndex: node.zIndex ?? 20,
      opacity: node.opacity !== undefined ? node.opacity / 100 : 1,
      filter: combinedFilter,
      transform: `translate(-50%, -50%) rotate(${node.rotation}deg)${flipStr}${
        extraTransform ? ` ${extraTransform}` : ''
      }`,
    },
    animClass: animMap[node.idleAnimation || 'none'] || '',
  };
}

/**
 * Helper that returns CSS style & tint overlay for a scene's background & atmosphere
 */
export function getSceneBackgroundStyle(atm?: SceneAtmosphereConfig): {
  imgStyle: React.CSSProperties;
  tintColor: string;
  tintOpacity: number;
} {
  const a = { ...DEFAULT_ATMOSPHERE, ...(atm || {}) };
  const filters: string[] = [];
  if (a.bgBrightness !== 100) filters.push(`brightness(${a.bgBrightness}%)`);
  if (a.bgContrast !== 100) filters.push(`contrast(${a.bgContrast}%)`);
  if (a.bgBlur > 0) filters.push(`blur(${a.bgBlur}px)`);

  const tintColors: Record<SceneAtmosphereConfig['lightingPreset'], string> = {
    daylight: 'transparent',
    'warm-sunset': '#F59E0B',
    'cozy-night': '#1E1B4B',
    'cool-morning': '#38BDF8',
    'magic-purple': '#9333EA',
  };

  return {
    imgStyle: {
      objectFit: a.bgFit,
      transform: `scale(${a.bgScale / 100}) translate(${a.bgOffsetX}%, ${a.bgOffsetY}%)`,
      filter: filters.join(' ') || undefined,
    },
    tintColor: tintColors[a.lightingPreset] || 'transparent',
    tintOpacity: (a.ambientOpacity || 0) / 100,
  };
}

export const DEFAULT_SCENE_DEFINITIONS: Record<string, CustomSceneDefinition> = {
  'space-base': {
    id: 'space-base',
    title: 'Uzay Üssü',
    subtitle: 'Pırıltı-7 İniş Asteroidi',
    backgroundUrl: '/assets/space-base-3d.jpg',
    fuelReward: 0,
    isBuiltIn: true,
    templateType: 'custom',
    introVoice:
      'Merhaba! Ben Zumi! Ev Gezegenimdeki aileme kavuşmam için gezegen görevlerine dokunup yıldız yakıtı toplar mısın?',
    victoryVoice: 'Yaşasın! Yakıtımız doldu! Haritaya dokun, Ev Gezegenime uçalım!',
    atmosphere: { ...DEFAULT_ATMOSPHERE },
    portalTheme: {
      primary: '#B8A9FF',
      secondary: '#FFD166',
      glow: 'rgba(184, 169, 255, 0.55)',
      ringColor: '#F4A261',
    },
    storyBook: {
      title: 'Zumi’nin Yıldız Yolculuğu',
      subtitle: 'Uzay Üssü Masalı',
      coverIllustration: '/assets/sprites/pirilti-spaceship.png',
      themeColor: 'royal-night',
      pages: [
        {
          id: 'p1',
          title: '1. Sayfa: Küçük Kaşif Zumi',
          text: 'Bir varmış, bir yokmuş... Pırıl pırıl yıldızların arasında, Pırıltı-7 adlı bakır gemisiyle dolaşan neşeli bir uzaylı yaşarmış! Adı Zumi’ymiş.',
          illustration: '/assets/sprites/zumi-normal.png',
          sfxOnOpen: 'sparkle',
        },
        {
          id: 'p2',
          title: '2. Sayfa: Mor Asteroide İniş',
          text: 'Bir akşam gemisinin ışıkları yavaşça sönmüş. “Eyvah! Yıldız yakıtım azaldı!” demiş Zumi ve mor kristallerle parlayan yumuşacık bir asteroide konmuş.',
          illustration: '/assets/sprites/pirilti-spaceship.png',
          sfxOnOpen: 'bounce',
        },
        {
          id: 'p3',
          title: '3. Sayfa: Uzaktaki Mantar Ev',
          text: 'Çok uzaklarda, yemyeşil Zumi-Yuvası gezegeninde annesi ve babası teleskopla gökyüzüne bakıyormuş. “Acaba Zumi ne zaman gelecek?” diye fısıldamışlar.',
          illustration: '/assets/sprites/zumi-home-planet.png',
          sfxOnOpen: 'sparkle',
        },
        {
          id: 'p4',
          title: '4. Sayfa: İyilikten Doğan Yakıt',
          text: 'Sen odanı topladıkça ve güzel alışkanlıklar kazandıkça altın yıldızlar gökyüzüne yükselmiş! Pırıltı-7 yeniden parlamış ve Zumi ailesine kavuşmuş!',
          illustration: '/assets/sprites/zumi-cheering.png',
          sfxOnOpen: 'bell',
        },
      ],
    },
  },
  'room-cleanup': {
    id: 'room-cleanup',
    galaxyId: 'ev-isleri',
    levelOrder: 1,
    title: 'Çocuk Odasını Topla',
    subtitle: 'Odamızı Pırıl Pırıl Yapalım',
    backgroundUrl: '/assets/bedroom-3d.jpg',
    fuelReward: 40,
    isBuiltIn: true,
    templateType: 'room-cleanup',
    introVoice:
      'Odamızı üç aşamada pırıl pırıl yapalım! Birinci aşama: yerdeki kıyafetleri, oyuncakları ve çöpleri doğru kutulara sürükleyelim!',
    victoryVoice:
      'Muhteşem! Her üç aşamayı da tamamladın! Odamız masal kitabı gibi tertemiz oldu ve kırk yıldız yakıtı kazandık!',
    stage1Label: '1. Eşyalar',
    stage2Label: '2. Yatak & Kedi',
    stage3Label: '3. Halı & Lamba',
    atmosphere: { ...DEFAULT_ATMOSPHERE },
    portalTheme: {
      primary: '#B8A9FF',
      secondary: '#FFD166',
      glow: 'rgba(184, 169, 255, 0.55)',
      ringColor: '#FAD47B',
    },
    storyBook: {
      title: 'Kayıp Yıldız Ayıcığı',
      subtitle: 'Çocuk Odası Masalı',
      coverIllustration: '/assets/sprites/teddy-bear.png',
      themeColor: 'crimson-gold',
      pages: [
        {
          id: 'p1',
          title: '1. Sayfa: Dağınık Odanın Sırrı',
          text: 'Bir varmış, bir yokmuş... Güneşli bir sabah kırmızı kurdeleli peluş ayıcık Pofuduk, halının üzerindeki çorapların arasında yolunu kaybetmiş! “Kimse beni duyuyor mu?” diye seslenmiş.',
          illustration: '/assets/sprites/teddy-bear.png',
          sfxOnOpen: 'pickup',
        },
        {
          id: 'p2',
          title: '2. Sayfa: Her Eşyanın Bir Yuvası Var',
          text: 'Zumi gülümseyerek gelmiş: “Hiç üzülme Pofuduk! Çizgili çorap hasır sepete, oyuncak roket ve kitaplar ahşap kitaplığa yerleşince her yer pırıl pırıl olur!” demiş.',
          illustration: '/assets/sprites/bookshelf.png',
          sfxOnOpen: 'sparkle',
        },
        {
          id: 'p3',
          title: '3. Sayfa: Puf Puf Bulut Yastık',
          text: 'Renkli yorgan özenle katlanmış, bulut yastık puf puf kabartılmış. Oda öyle ferahlamış ki yıldız tozları neşeyle dans etmiş!',
          illustration: '/assets/sprites/pillow-blanket.png',
          sfxOnOpen: 'sparkle',
        },
        {
          id: 'p4',
          title: '4. Sayfa: Mırıldayan Tekir Kedi',
          text: 'Mantar gece lambası sıcacık yanınca pencere kenarındaki turuncu tekir kedi gözlerini kısmış. “Mırrr... Artık en güzel rüyaları görebiliriz!” diyerek uykuya dalmış.',
          illustration: '/assets/sprites/ginger-cat.png',
          sfxOnOpen: 'meow',
        },
      ],
    },
  },
  'grocery-milk': {
    id: 'grocery-milk',
    galaxyId: 'carsi-saglik',
    levelOrder: 1,
    title: 'Mahalle Marketinden Süt Al',
    subtitle: 'Sağlıklı Alışveriş',
    backgroundUrl: '/assets/market-3d.jpg',
    fuelReward: 30,
    isBuiltIn: true,
    templateType: 'grocery-milk',
    introVoice:
      'Markete hoş geldin! Üç aşamada alışveriş yapacağız. Birinci aşama: sol taraftaki süt dolabının kapısını açıp sütleri ve peyniri sepete koyalım!',
    victoryVoice:
      'Yaşasın! Üç aşamalı sağlıklı market alışverişimizi tamamladık ve otuz yıldız yakıtı kazandık!',
    stage1Label: '1. Süt Dolabı',
    stage2Label: '2. Tartı & Manav',
    stage3Label: '3. Kasa & Zil',
    atmosphere: { ...DEFAULT_ATMOSPHERE },
    portalTheme: {
      primary: '#8ECAE6',
      secondary: '#7AE582',
      glow: 'rgba(142, 202, 230, 0.55)',
      ringColor: '#94C5ED',
    },
    storyBook: {
      title: 'Bulut Çiftliği’nin Süt Sırrı',
      subtitle: 'Mahalle Marketi Masalı',
      coverIllustration: '/assets/sprites/milk-1.png',
      themeColor: 'emerald-forest',
      pages: [
        {
          id: 'p1',
          title: '1. Sayfa: Sabah Çiyi ve Taze Süt',
          text: 'Bir varmış, bir yokmuş... Yeşil tepelerin ardındaki Bulut Çiftliği’nden gelen cam süt şişeleri, sabah erkenden mahalle marketinin serin dolabına dizilirmiş.',
          illustration: '/assets/sprites/milk-1.png',
          sfxOnOpen: 'sparkle',
        },
        {
          id: 'p2',
          title: '2. Sayfa: Elma Bahçesi ve Terazi',
          text: 'Kırmızı elmalar parıl parıl gülümserken sarı terazi “Tıkır tıkır!” diye tartım yaparmış. “En taze meyveler ve sıcacık köy ekmeği burada!” dermiş manav amca.',
          illustration: '/assets/sprites/apple.png',
          sfxOnOpen: 'pickup',
        },
        {
          id: 'p3',
          title: '3. Sayfa: Akıllı Alışveriş Listesi',
          text: 'Zumi renkli şekerlemelere bakıp gülümsemiş: “Bugün listemizde süt, peynir, elma ve ekmek var! Sağlıklı yiyecekler bizi çok güçlü yapar!” demiş.',
          illustration: '/assets/sprites/cheese.png',
          sfxOnOpen: 'drop',
        },
        {
          id: 'p4',
          title: '4. Sayfa: Çınlayan Altın Zil',
          text: 'Hasır sepet sağlıklı yiyeceklerle dolunca kasadaki altın zil “Çın çın!” diye çalmış! Zumi’nin roketi otuz yıldız yakıtı daha kazanmış!',
          illustration: '/assets/sprites/shopping-basket.png',
          sfxOnOpen: 'bell',
        },
      ],
    },
  },
  'breakfast-prep': {
    id: 'breakfast-prep',
    galaxyId: 'el-lezzeti',
    levelOrder: 1,
    title: 'Güneşli Sabah Kahvaltısı',
    subtitle: 'Güneşli Mutfak',
    backgroundUrl: '/assets/kitchen-3d.jpg',
    fuelReward: 30,
    isBuiltIn: true,
    templateType: 'breakfast-prep',
    introVoice:
      'Güneşli mutfağımıza hoş geldin! Üç aşamada kahvaltı hazırlayacağız. Birinci aşama: ekmek kızartma makinesine ve tavaya ikişer kez dokunarak ekmeği kızartıp yumurtayı pişirelim!',
    victoryVoice:
      'Üç aşamayı da tamamlayıp harika bir kahvaltı tepsisi hazırladın! Otuz yıldız yakıtı daha kazandık!',
    stage1Label: '1. Pişirme',
    stage2Label: '2. Doğrama',
    stage3Label: '3. Servis',
    atmosphere: { ...DEFAULT_ATMOSPHERE },
    portalTheme: {
      primary: '#FFB5A7',
      secondary: '#FFD166',
      glow: 'rgba(255, 181, 167, 0.55)',
      ringColor: '#F5B86E',
    },
    storyBook: {
      title: 'Güneşli Mutfakta Sabah',
      subtitle: 'Kahvaltı Masalı',
      coverIllustration: '/assets/sprites/toaster-toast.png',
      themeColor: 'honey-amber',
      pages: [
        {
          id: 'p1',
          title: '1. Sayfa: Kızarmış Ekmek Şarkısı',
          text: 'Bir varmış, bir yokmuş... Altın güneş ışıkları mutfağa dolarken nane yeşili ekmek kızartma makinesi “Ting!” diye zıplamış! Mis gibi tereyağlı ekmek kokusu her yanı sarmış.',
          illustration: '/assets/sprites/toaster-toast.png',
          sfxOnOpen: 'sparkle',
        },
        {
          id: 'p2',
          title: '2. Sayfa: Güneş Gibi Yumurta',
          text: 'Döküm tavada cızırdayan yumurta tıpkı küçük bir sabah güneşine benziyormuş. Zumi neşeyle alkışlamış: “Harika kokuyor!” demiş.',
          illustration: '/assets/sprites/skillet-egg.png',
          sfxOnOpen: 'pickup',
        },
        {
          id: 'p3',
          title: '3. Sayfa: Bahçeden Renkli Dilimler',
          text: 'Ahşap tahtada kırmızı domatesler, çıtır yeşil salatalıklar ve beyaz peynir tabağı maydanoz yapraklarıyla süslenmiş. Sofra adeta bir gökkuşağına dönüşmüş!',
          illustration: '/assets/sprites/tomato-cucumber.png',
          sfxOnOpen: 'drop',
        },
        {
          id: 'p4',
          title: '4. Sayfa: En Neşeli Kahvaltı',
          text: 'Mavi çiçekli sürahiden taze sütler bardaklara dolmuş. “Afiyet olsun!” demiş Zumi. Güne sağlıklı kahvaltıyla başlayan çocuklar tüm gün yıldız gibi parlamış!',
          illustration: '/assets/sprites/milk-pitcher.png',
          sfxOnOpen: 'bell',
        },
      ],
    },
  },
  ...EXTRA_GALAXY_LEVEL_DEFINITIONS,
};

export const DEFAULT_SCENE_LAYOUTS: AllScenesLayoutMap = {
  'space-base': {
    'story-book-prop': {
      id: 'story-book-prop',
      label: '📖 Uzay Üssü Masal Kitabı',
      sprite: '/assets/sprites/storybook.png',
      x: 13,
      y: 71,
      size: 42,
      rotation: -6,
      zIndex: 25,
    },
    'portal-galaxy-ev-isleri': {
      id: 'portal-galaxy-ev-isleri',
      label: '🧹 Galaksi: Ev İşleri',
      sprite: '/assets/sprites/teddy-bear.png',
      x: 27,
      y: 24,
      size: 96,
      rotation: 0,
      zIndex: 20,
    },
    'portal-galaxy-el-lezzeti': {
      id: 'portal-galaxy-el-lezzeti',
      label: '🍳 Galaksi: El Lezzeti',
      sprite: '/assets/sprites/skillet-egg.png',
      x: 74,
      y: 31,
      size: 96,
      rotation: 0,
      zIndex: 20,
    },
    'portal-galaxy-carsi-saglik': {
      id: 'portal-galaxy-carsi-saglik',
      label: '🛒 Galaksi: Çarşı & Sağlık',
      sprite: '/assets/sprites/milk-1.png',
      x: 25,
      y: 49,
      size: 94,
      rotation: 0,
      zIndex: 20,
    },
    'portal-galaxy-masal-gece': {
      id: 'portal-galaxy-masal-gece',
      label: '🌙 Galaksi: Masal & Gece',
      sprite: '/assets/sprites/mushroom-lamp.png',
      x: 73,
      y: 56,
      size: 94,
      rotation: 0,
      zIndex: 20,
    },
    'zumi-base': {
      id: 'zumi-base',
      label: 'Uzaylı Zumi',
      sprite: '/assets/sprites/zumi-normal.png',
      x: 34,
      y: 83,
      size: 132,
      rotation: 0,
      zIndex: 22,
    },
    'ship-base': {
      id: 'ship-base',
      label: 'Pırıltı-7 Uzay Gemisi',
      sprite: '/assets/sprites/pirilti-spaceship.png',
      x: 66,
      y: 80,
      size: 140,
      rotation: 0,
      zIndex: 22,
    },
  },

  'room-cleanup': {
    'story-book-prop': {
      id: 'story-book-prop',
      label: '📖 Odanın Masal Kitapçığı',
      sprite: '/assets/sprites/storybook.png',
      x: 24,
      y: 29,
      size: 46,
      rotation: -6,
      zIndex: 25,
    },
    'item-sock': {
      id: 'item-sock',
      label: 'Çizgili Yün Çorap',
      sprite: '/assets/sprites/striped-sock.png',
      x: 22,
      y: 56,
      size: 46,
      rotation: -14,
      zIndex: 18,
      stage: 1,
    },
    'item-book': {
      id: 'item-book',
      label: 'Masal Kitabı (Eşya)',
      sprite: '/assets/sprites/storybook.png',
      x: 46,
      y: 53,
      size: 48,
      rotation: 8,
      zIndex: 18,
      stage: 1,
    },
    'item-tshirt': {
      id: 'item-tshirt',
      label: 'Uzaylı Tişört',
      sprite: '/assets/sprites/space-tshirt.png',
      x: 74,
      y: 56,
      size: 48,
      rotation: 10,
      zIndex: 18,
      stage: 1,
    },
    'item-rocket': {
      id: 'item-rocket',
      label: 'Oyuncak Roket',
      sprite: '/assets/sprites/toy-rocket.png',
      x: 20,
      y: 68,
      size: 48,
      rotation: -16,
      zIndex: 18,
      stage: 1,
    },
    'item-banana': {
      id: 'item-banana',
      label: 'Muz Kabuğu',
      sprite: '/assets/sprites/banana-peel.png',
      x: 48,
      y: 65,
      size: 44,
      rotation: 14,
      zIndex: 18,
      stage: 1,
    },
    'item-teddy': {
      id: 'item-teddy',
      label: 'Peluş Ayıcık',
      sprite: '/assets/sprites/teddy-bear.png',
      x: 74,
      y: 69,
      size: 50,
      rotation: -6,
      zIndex: 18,
      stage: 1,
    },
    'item-paper': {
      id: 'item-paper',
      label: 'Buruşuk Kağıt',
      sprite: '/assets/sprites/crumpled-paper.png',
      x: 33,
      y: 77,
      size: 42,
      rotation: 18,
      zIndex: 18,
      stage: 1,
    },
    'item-juice': {
      id: 'item-juice',
      label: 'Meyve Suyu Kutusu',
      sprite: '/assets/sprites/juice-box.png',
      x: 61,
      y: 77,
      size: 44,
      rotation: -10,
      zIndex: 18,
      stage: 1,
    },
    cat: {
      id: 'cat',
      label: 'Uyuyan Tekir Kedi',
      sprite: '/assets/sprites/ginger-cat.png',
      x: 13,
      y: 42,
      size: 44,
      rotation: 0,
      zIndex: 15,
      stage: 2,
    },
    lamp: {
      id: 'lamp',
      label: 'Mantar Gece Lambası',
      sprite: '/assets/sprites/mushroom-lamp.png',
      x: 84,
      y: 42,
      size: 44,
      rotation: 0,
      zIndex: 15,
      stage: 3,
    },
    'made-bed': {
      id: 'made-bed',
      label: 'Yatak Örtüsü & Yastık',
      sprite: '/assets/sprites/pillow-blanket.png',
      x: 82,
      y: 55,
      size: 58,
      rotation: 0,
      zIndex: 12,
      stage: 2,
    },
    'quilt-btn': {
      id: 'quilt-btn',
      label: '1. Yorgan Düzeltme Düğmesi',
      sprite: '/assets/sprites/pillow-blanket.png',
      x: 79,
      y: 60,
      size: 34,
      rotation: 0,
      zIndex: 22,
      stage: 2,
    },
    'pillow-btn': {
      id: 'pillow-btn',
      label: '2. Bulut Yastık Düğmesi',
      sprite: '/assets/sprites/pillow-blanket.png',
      x: 86,
      y: 50,
      size: 34,
      rotation: 0,
      zIndex: 22,
      stage: 2,
    },
    'dust-1': {
      id: 'dust-1',
      label: 'Halı Tozu 1',
      sprite: '/assets/sprites/crumpled-paper.png',
      x: 26,
      y: 70,
      size: 40,
      rotation: 0,
      zIndex: 16,
      stage: 3,
    },
    'dust-2': {
      id: 'dust-2',
      label: 'Halı Tozu 2',
      sprite: '/assets/sprites/crumpled-paper.png',
      x: 47,
      y: 73,
      size: 40,
      rotation: 0,
      zIndex: 16,
      stage: 3,
    },
    'dust-3': {
      id: 'dust-3',
      label: 'Halı Tozu 3',
      sprite: '/assets/sprites/crumpled-paper.png',
      x: 63,
      y: 67,
      size: 40,
      rotation: 0,
      zIndex: 16,
      stage: 3,
    },
    'dropzone-box': {
      id: 'dropzone-box',
      label: 'Alt Hedef Kutular Boyutu',
      sprite: '/assets/sprites/laundry.png',
      x: 50,
      y: 88,
      size: 58,
      rotation: 0,
      zIndex: 25,
    },
  },

  'grocery-milk': {
    'story-book-prop': {
      id: 'story-book-prop',
      label: '📖 Bakkalın Masal Kitapçığı',
      sprite: '/assets/sprites/storybook.png',
      x: 45,
      y: 49,
      size: 32,
      rotation: -4,
      zIndex: 18,
    },
    'fridge-door': {
      id: 'fridge-door',
      label: 'Cam Süt Dolabı Kapağı',
      sprite: '/assets/sprites/milk-1.png',
      x: 24.5,
      y: 54.5,
      size: 44,
      widthPct: 19.2,
      heightPct: 24.2,
      rotation: 0,
      zIndex: 30,
      stage: 1,
    },
    'market-scale': {
      id: 'market-scale',
      label: 'Altın Manav Terazisi',
      sprite: '/assets/sprites/brass-scale.png',
      x: 52,
      y: 57,
      size: 36,
      rotation: 0,
      zIndex: 24,
      stage: 2,
    },
    'milk-1': {
      id: 'milk-1',
      label: 'Pembe Kapaklı Taze Süt',
      sprite: '/assets/sprites/milk-1.png',
      x: 20.5,
      y: 46.5,
      size: 34,
      rotation: 0,
      zIndex: 20,
      stage: 1,
      voiceHint: 'Harika! Pembe kapaklı taze çiftlik sütü kemiklerimizi güçlendirir!',
    },
    'milk-2': {
      id: 'milk-2',
      label: 'Yıldızlı Çiftlik Sütü',
      sprite: '/assets/sprites/milk-2.png',
      x: 28.2,
      y: 46.5,
      size: 34,
      rotation: 0,
      zIndex: 20,
      stage: 1,
      voiceHint: 'Yıldızlı ikinci süt şişesini de sepete koyduk!',
    },
    cheese: {
      id: 'cheese',
      label: 'Çiftlik Peyniri',
      sprite: '/assets/sprites/cheese.png',
      x: 24.5,
      y: 54.5,
      size: 36,
      rotation: 0,
      zIndex: 20,
      stage: 1,
      voiceHint: 'Nefis peynir de sepete girdi! Birinci aşama tamamlandı!',
    },
    apple: {
      id: 'apple',
      label: 'Kırmızı Elma',
      sprite: '/assets/sprites/apple.png',
      x: 78.5,
      y: 59.5,
      size: 36,
      rotation: 0,
      zIndex: 25,
      stage: 2,
      voiceHint: 'Tarttığımız sulu kırmızı elma çok sağlıklı!',
    },
    bread: {
      id: 'bread',
      label: 'Köy Ekmeği',
      sprite: '/assets/sprites/bread.png',
      x: 66.5,
      y: 58.8,
      size: 42,
      rotation: 0,
      zIndex: 25,
      stage: 2,
      voiceHint: 'Mis kokulu taze köy ekmeğini de aldık!',
    },
    lollipop: {
      id: 'lollipop',
      label: 'Renkli Lolipop',
      sprite: '/assets/sprites/lollipop.png',
      x: 88,
      y: 54.5,
      size: 32,
      rotation: 8,
      zIndex: 22,
      stage: 2,
      voiceHint: 'Şekerleme alışveriş listemizde yok! Sağlıklı yiyecekleri seçelim.',
    },
    soda: {
      id: 'soda',
      label: 'Pembe Gazoz',
      sprite: '/assets/sprites/soda.png',
      x: 91.5,
      y: 61.5,
      size: 35,
      rotation: 0,
      zIndex: 26,
      stage: 2,
      voiceHint: 'Gazoz listemizde yok! Süt, peynir, elma ve ekmeği sepete koyalım.',
    },
    'basket-size': {
      id: 'basket-size',
      label: 'Alt Hasır Sepet Boyutu',
      sprite: '/assets/sprites/shopping-basket.png',
      x: 40,
      y: 88,
      size: 52,
      rotation: 0,
      zIndex: 25,
    },
  },

  'breakfast-prep': {
    'story-book-prop': {
      id: 'story-book-prop',
      label: '📖 Mutfağın Masal Kitapçığı',
      sprite: '/assets/sprites/storybook.png',
      x: 16,
      y: 28,
      size: 44,
      rotation: -5,
      zIndex: 25,
    },
    toast: {
      id: 'toast',
      label: 'Ekmek Kızartma Makinesi',
      sprite: '/assets/sprites/toaster-toast.png',
      x: 16,
      y: 52,
      size: 50,
      rotation: 0,
      zIndex: 20,
      stage: 1,
    },
    egg: {
      id: 'egg',
      label: 'Döküm Tavada Yumurta',
      sprite: '/assets/sprites/skillet-egg.png',
      x: 29,
      y: 43,
      size: 50,
      rotation: 0,
      zIndex: 20,
      stage: 1,
    },
    'milk-pitcher': {
      id: 'milk-pitcher',
      label: 'Çiçekli Süt Sürahisi',
      sprite: '/assets/sprites/milk-pitcher.png',
      x: 82,
      y: 65,
      size: 48,
      rotation: 0,
      zIndex: 20,
      stage: 3,
    },
    'cheese-olives': {
      id: 'cheese-olives',
      label: 'Peynir ve Zeytin Tabağı',
      sprite: '/assets/sprites/cheese-olives.png',
      x: 48,
      y: 60,
      size: 48,
      rotation: 0,
      zIndex: 20,
      stage: 2,
    },
    'tomato-cucumber': {
      id: 'tomato-cucumber',
      label: 'Domates & Salatalık Tahtası',
      sprite: '/assets/sprites/tomato-cucumber.png',
      x: 73,
      y: 55,
      size: 48,
      rotation: 0,
      zIndex: 20,
      stage: 2,
    },
    'tray-plate-size': {
      id: 'tray-plate-size',
      label: 'Tepsideki Kahvaltılık Boyutu',
      sprite: '/assets/sprites/cheese-olives.png',
      x: 50,
      y: 88,
      size: 34,
      rotation: 0,
      zIndex: 25,
    },
  },
  ...EXTRA_GALAXY_LEVEL_LAYOUTS,
};

const LAYOUTS_STORAGE_KEY = 'yildiz_yakiti_scene_layouts_v9';
const LEGACY_LAYOUTS_V4_KEY = 'yildiz_yakiti_scene_layouts_v4';
const LEGACY_LAYOUTS_V3_KEY = 'yildiz_yakiti_scene_layouts_v3';
const LEGACY_LAYOUTS_V2_KEY = 'yildiz_yakiti_scene_layouts_v2';
const DEFINITIONS_STORAGE_KEY = 'yildiz_yakiti_scene_defs_v4';
const LEGACY_DEFS_V3_KEY = 'yildiz_yakiti_scene_defs_v3';
const LEGACY_DEFS_V2_KEY = 'yildiz_yakiti_scene_defs_v2';

interface HistorySnapshot {
  layouts: AllScenesLayoutMap;
  definitions: Record<string, CustomSceneDefinition>;
}

class SceneLayoutStore {
  private layouts: AllScenesLayoutMap;
  private definitions: Record<string, CustomSceneDefinition>;
  private undoStack: HistorySnapshot[] = [];
  private redoStack: HistorySnapshot[] = [];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.definitions = this.loadDefinitionsFromStorage();
    this.layouts = this.loadLayoutsFromStorage();
    this.hydrateIdbAudios();
  }

  private hydrateIdbAudios() {
    if (typeof window === 'undefined') return;
    loadAllAudiosFromIdb()
      .then((audioMap) => {
        const keys = Object.keys(audioMap);
        if (keys.length === 0) return;
        let changed = false;
        const nextDefs = { ...this.definitions };
        keys.forEach((key) => {
          const sepIdx = key.indexOf('::');
          if (sepIdx === -1) return;
          const sceneId = key.slice(0, sepIdx);
          const pageId = key.slice(sepIdx + 2);
          const def = nextDefs[sceneId];
          if (!def?.storyBook?.pages) return;
          const nextPages = def.storyBook.pages.map((p) => {
            if (p.id === pageId && (!p.audioUrl || p.audioUrl === '__idb__')) {
              changed = true;
              return { ...p, audioUrl: audioMap[key] };
            }
            return p;
          });
          if (changed) {
            nextDefs[sceneId] = {
              ...def,
              storyBook: { ...def.storyBook, pages: nextPages },
            };
          }
        });
        if (changed) {
          this.definitions = nextDefs;
          this.listeners.forEach((fn) => fn());
        }
      })
      .catch(() => {});
  }

  private cloneDefaultLayouts(): AllScenesLayoutMap {
    return JSON.parse(JSON.stringify(DEFAULT_SCENE_LAYOUTS));
  }

  private cloneDefaultDefinitions(): Record<string, CustomSceneDefinition> {
    return JSON.parse(JSON.stringify(DEFAULT_SCENE_DEFINITIONS));
  }

  private pushUndoSnapshot() {
    const snap: HistorySnapshot = {
      layouts: JSON.parse(JSON.stringify(this.layouts)),
      definitions: JSON.parse(JSON.stringify(this.definitions)),
    };
    this.undoStack.push(snap);
    if (this.undoStack.length > 35) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  public canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  public canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  public undo() {
    const prev = this.undoStack.pop();
    if (!prev) return;
    this.redoStack.push({
      layouts: JSON.parse(JSON.stringify(this.layouts)),
      definitions: JSON.parse(JSON.stringify(this.definitions)),
    });
    this.layouts = prev.layouts;
    this.definitions = prev.definitions;
    this.emit();
  }

  public redo() {
    const next = this.redoStack.pop();
    if (!next) return;
    this.undoStack.push({
      layouts: JSON.parse(JSON.stringify(this.layouts)),
      definitions: JSON.parse(JSON.stringify(this.definitions)),
    });
    this.layouts = next.layouts;
    this.definitions = next.definitions;
    this.emit();
  }

  private loadDefinitionsFromStorage(): Record<string, CustomSceneDefinition> {
    const base = this.cloneDefaultDefinitions();
    if (typeof window === 'undefined') return base;
    try {
      const raw = window.localStorage.getItem(DEFINITIONS_STORAGE_KEY);
      if (!raw) {
        // One-time migration from v3/v2: preserve user-created custom scenes & custom audio/storybooks,
        // while upgrading built-in Çarşı & Sağlık rooms to their brand-new unique Bakkal, Mandıra & Fırın backgrounds!
        const legacyRaw =
          window.localStorage.getItem(LEGACY_DEFS_V3_KEY) ||
          window.localStorage.getItem(LEGACY_DEFS_V2_KEY);
        if (legacyRaw) {
          const legacyParsed = JSON.parse(legacyRaw) as Record<string, CustomSceneDefinition>;
          Object.keys(legacyParsed).forEach((sceneId) => {
            if (!base[sceneId]) {
              base[sceneId] = legacyParsed[sceneId];
            } else if (
              legacyParsed[sceneId]?.backgroundUrl &&
              sceneId !== 'level-dairy-farm' &&
              sceneId !== 'level-bakery-produce' &&
              sceneId !== 'grocery-milk'
            ) {
              base[sceneId] = {
                ...base[sceneId],
                backgroundUrl: legacyParsed[sceneId].backgroundUrl,
                atmosphere: {
                  ...DEFAULT_ATMOSPHERE,
                  ...(legacyParsed[sceneId].atmosphere || {}),
                },
              };
            }
          });
        }
        return base;
      }
      const parsed = JSON.parse(raw) as Record<string, CustomSceneDefinition>;
      Object.keys(parsed).forEach((sceneId) => {
        const defaultDef = base[sceneId];
        base[sceneId] = {
          ...(defaultDef || {}),
          ...parsed[sceneId],
          galaxyId: parsed[sceneId]?.galaxyId || defaultDef?.galaxyId,
          levelOrder: parsed[sceneId]?.levelOrder ?? defaultDef?.levelOrder,
          atmosphere: {
            ...DEFAULT_ATMOSPHERE,
            ...(defaultDef?.atmosphere || {}),
            ...(parsed[sceneId]?.atmosphere || {}),
          },
        };
      });
      return base;
    } catch {
      return base;
    }
  }

  private loadLayoutsFromStorage(): AllScenesLayoutMap {
    const base = this.cloneDefaultLayouts();
    if (typeof window === 'undefined') return base;
    try {
      const raw = window.localStorage.getItem(LAYOUTS_STORAGE_KEY);
      if (!raw) {
        // One-time migration from v4/v3/v2: keep user-created custom scenes while applying
        // the aligned full-screen Bakkal, Mandıra & Fırın layouts for all built-in scenes!
        const legacyRaw =
          window.localStorage.getItem(LEGACY_LAYOUTS_V4_KEY) ||
          window.localStorage.getItem(LEGACY_LAYOUTS_V3_KEY) ||
          window.localStorage.getItem(LEGACY_LAYOUTS_V2_KEY);
        if (legacyRaw) {
          const legacyParsed = JSON.parse(legacyRaw) as AllScenesLayoutMap;
          Object.keys(legacyParsed).forEach((sceneId) => {
            if (!base[sceneId]) {
              base[sceneId] = legacyParsed[sceneId];
            }
          });
        }
        return base;
      }
      const parsed = JSON.parse(raw) as AllScenesLayoutMap;
      Object.keys(parsed).forEach((sceneId) => {
        base[sceneId] = {
          ...(base[sceneId] || {}),
          ...parsed[sceneId],
        };
      });
      // Remove legacy 3-portal nodes from space-base now replaced by the 4 Galaxy Portals
      if (base['space-base']) {
        delete base['space-base']['portal-room'];
        delete base['space-base']['portal-market'];
        delete base['space-base']['portal-kitchen'];
      }
      return base;
    } catch {
      return base;
    }
  }

  private saveToStorage() {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(LAYOUTS_STORAGE_KEY, JSON.stringify(this.layouts));

      // Offload large data:audio/... URLs to IndexedDB so localStorage never hits 5MB quota
      const lightDefs: Record<string, CustomSceneDefinition> = {};
      Object.entries(this.definitions).forEach(([sceneId, def]) => {
        const lightPages = (def.storyBook?.pages || []).map((p) => {
          const idbKey = `${sceneId}::${p.id}`;
          if (p.audioUrl && p.audioUrl.startsWith('data:audio/')) {
            saveAudioToIdb(idbKey, p.audioUrl);
            return { ...p, audioUrl: '__idb__' };
          }
          if (!p.audioUrl) {
            removeAudioFromIdb(idbKey);
          }
          return p;
        });
        lightDefs[sceneId] = {
          ...def,
          storyBook: {
            ...def.storyBook,
            pages: lightPages,
          },
        };
      });

      window.localStorage.setItem(DEFINITIONS_STORAGE_KEY, JSON.stringify(lightDefs));
    } catch {
      // ignore storage quota errors
    }
  }

  private emit() {
    this.saveToStorage();
    this.listeners.forEach((fn) => fn());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getAllSceneDefinitions(): CustomSceneDefinition[] {
    return Object.values(this.definitions);
  }

  public getScenesForGalaxy(galaxyId: GalaxyId): CustomSceneDefinition[] {
    return Object.values(this.definitions)
      .filter((def) => {
        if (def.id === 'space-base') return false;
        const assignedGalaxy = def.galaxyId || 'ev-isleri';
        return assignedGalaxy === galaxyId;
      })
      .sort((a, b) => (a.levelOrder ?? 99) - (b.levelOrder ?? 99));
  }

  public getSceneDefinition(sceneId: string): CustomSceneDefinition {
    const found = this.definitions[sceneId] || DEFAULT_SCENE_DEFINITIONS[sceneId];
    if (found) {
      return {
        ...found,
        atmosphere: {
          ...DEFAULT_ATMOSPHERE,
          ...(found.atmosphere || {}),
        },
      };
    }
    return {
      id: sceneId,
      title: sceneId,
      subtitle: 'Özel Bölüm',
      backgroundUrl: '/assets/bedroom-3d.jpg',
      fuelReward: 30,
      templateType: 'custom',
      atmosphere: { ...DEFAULT_ATMOSPHERE },
      portalTheme: {
        primary: '#B8A9FF',
        secondary: '#FFD166',
        glow: 'rgba(184, 169, 255, 0.55)',
        ringColor: '#FAD47B',
      },
      storyBook: {
        title: 'Yeni Oda Masalı',
        subtitle: 'Masal Kitapçığı',
        coverIllustration: '/assets/sprites/storybook.png',
        themeColor: 'crimson-gold',
        pages: [
          {
            id: 'p1',
            title: '1. Sayfa',
            text: 'Bu odada Zumi ile yeni bir yıldız macerası başlıyor!',
            illustration: '/assets/sprites/zumi-normal.png',
          },
        ],
      },
    };
  }

  public updateSceneDefinition(sceneId: string, patch: Partial<CustomSceneDefinition>) {
    this.pushUndoSnapshot();
    const current = this.getSceneDefinition(sceneId);
    this.definitions = {
      ...this.definitions,
      [sceneId]: {
        ...current,
        ...patch,
        atmosphere: {
          ...current.atmosphere!,
          ...(patch.atmosphere || {}),
        },
      },
    };
    this.emit();
  }

  public updateSceneAtmosphere(sceneId: string, patch: Partial<SceneAtmosphereConfig>) {
    this.pushUndoSnapshot();
    const current = this.getSceneDefinition(sceneId);
    this.definitions = {
      ...this.definitions,
      [sceneId]: {
        ...current,
        atmosphere: {
          ...DEFAULT_ATMOSPHERE,
          ...(current.atmosphere || {}),
          ...patch,
        },
      },
    };
    this.emit();
  }

  public updateSceneStoryBook(sceneId: string, storyBook: RoomStoryBookConfig) {
    this.pushUndoSnapshot();
    const current = this.getSceneDefinition(sceneId);
    this.definitions = {
      ...this.definitions,
      [sceneId]: {
        ...current,
        storyBook,
      },
    };
    this.emit();
  }

  /**
   * Creates a brand-new playable scene (4th, 5th, 6th... room!)
   * Optional `cloneFromSceneId` clones all objects, mechanics & storybook of an existing scene!
   */
  public createCustomScene(params: {
    title: string;
    backgroundUrl: string;
    fuelReward: number;
    galaxyId?: GalaxyId;
    cloneFromSceneId?: string;
  }): string {
    this.pushUndoSnapshot();
    const targetGalaxy: GalaxyId = params.galaxyId || 'ev-isleri';
    const existingInGalaxy = this.getScenesForGalaxy(targetGalaxy).length;
    const existingCount = Object.keys(this.definitions).filter((k) => k !== 'space-base').length;
    const newNumber = existingCount + 1;
    const sceneId = `custom-scene-${Date.now().toString().slice(-5)}`;

    const themes = [
      {
        primary: '#F4A261',
        secondary: '#FFE699',
        glow: 'rgba(244, 162, 97, 0.55)',
        ringColor: '#FFD166',
      },
      {
        primary: '#7AE582',
        secondary: '#8ECAE6',
        glow: 'rgba(122, 229, 130, 0.55)',
        ringColor: '#4ECDC4',
      },
      {
        primary: '#FF7B89',
        secondary: '#FFD166',
        glow: 'rgba(255, 123, 137, 0.55)',
        ringColor: '#FFB5A7',
      },
    ];
    const theme = themes[newNumber % themes.length];

    if (params.cloneFromSceneId && this.definitions[params.cloneFromSceneId]) {
      const sourceDef = JSON.parse(
        JSON.stringify(this.getSceneDefinition(params.cloneFromSceneId))
      ) as CustomSceneDefinition;
      const sourceLayout = JSON.parse(
        JSON.stringify(this.getSceneLayout(params.cloneFromSceneId))
      ) as Record<string, SceneNodeConfig>;

      const clonedDef: CustomSceneDefinition = {
        ...sourceDef,
        id: sceneId,
        galaxyId: params.galaxyId || sourceDef.galaxyId || targetGalaxy,
        levelOrder: existingInGalaxy + 1,
        title: params.title.trim() || `${sourceDef.title} (Kopya)`,
        backgroundUrl: params.backgroundUrl || sourceDef.backgroundUrl,
        fuelReward: params.fuelReward || sourceDef.fuelReward,
        isBuiltIn: false,
        templateType:
          sourceDef.templateType ||
          (params.cloneFromSceneId === 'room-cleanup'
            ? 'room-cleanup'
            : params.cloneFromSceneId === 'grocery-milk'
            ? 'grocery-milk'
            : params.cloneFromSceneId === 'breakfast-prep'
            ? 'breakfast-prep'
            : 'custom'),
        portalTheme: theme,
      };

      this.definitions = {
        ...this.definitions,
        [sceneId]: clonedDef,
      };
      this.layouts = {
        ...this.layouts,
        [sceneId]: sourceLayout,
        'space-base': {
          ...this.layouts['space-base'],
          [`portal-${sceneId}`]: {
            id: `portal-${sceneId}`,
            label: `Portal: ${clonedDef.title}`,
            sprite: clonedDef.storyBook.coverIllustration || '/assets/sprites/storybook.png',
            x: Math.min(82, Math.max(18, 22 + ((newNumber - 3) * 26) % 64)),
            y: 34,
            size: 84,
            rotation: 0,
            zIndex: 20,
          },
        },
      };
      this.emit();
      return sceneId;
    }

    const newDef: CustomSceneDefinition = {
      id: sceneId,
      galaxyId: targetGalaxy,
      levelOrder: existingInGalaxy + 1,
      title: params.title.trim() || `${existingInGalaxy + 1}. Bölüm: Yeni Görev`,
      subtitle: 'Özel Tasarım Bölümü',
      backgroundUrl: params.backgroundUrl || '/assets/bedroom-3d.jpg',
      fuelReward: params.fuelReward || 30,
      isBuiltIn: false,
      templateType: 'custom',
      atmosphere: { ...DEFAULT_ATMOSPHERE },
      portalTheme: theme,
      storyBook: {
        title: `${params.title.trim() || 'Yeni Oda'} Masalı`,
        subtitle: `${newNumber}. Bölüm Masal Kitapçığı`,
        coverIllustration: '/assets/sprites/storybook.png',
        themeColor: 'crimson-gold',
        pages: [
          {
            id: 'p1',
            title: '1. Sayfa: Yeni Bir Kapı',
            text: `Zumi ${params.title.trim() || 'bu yeni odada'} parlayan yıldızların izini sürmeye başlamış.`,
            illustration: '/assets/sprites/zumi-normal.png',
          },
          {
            id: 'p2',
            title: '2. Sayfa: Odadaki Görevler',
            text: 'Odadaki eşyalara dokunup onları topladıkça etrafa sıcacık yıldız ışıkları yayılmış.',
            illustration: '/assets/sprites/teddy-bear.png',
          },
          {
            id: 'p3',
            title: '3. Sayfa: Eve Doğru Bir Adım Daha',
            text: 'Kazanılan yıldız yakıtı Pırıltı-7 gemisine dolmuş ve Zumi ailesine bir adım daha yaklaşmış!',
            illustration: '/assets/sprites/zumi-cheering.png',
          },
        ],
      },
    };

    this.definitions = {
      ...this.definitions,
      [sceneId]: newDef,
    };

    this.layouts = {
      ...this.layouts,
      [sceneId]: {
        'story-book-prop': {
          id: 'story-book-prop',
          label: '📖 Odanın Masal Kitapçığı',
          sprite: '/assets/sprites/storybook.png',
          x: 16,
          y: 40,
          size: 48,
          rotation: -5,
          zIndex: 25,
        },
        'task-item-1': {
          id: 'task-item-1',
          label: 'Peluş Ayıcık (Görev Objesi)',
          sprite: '/assets/sprites/teddy-bear.png',
          x: 35,
          y: 58,
          size: 50,
          rotation: 0,
          zIndex: 20,
          stage: 1,
          isCustomProp: true,
          isInteractiveTask: true,
          voiceHint: 'Harika! Ayıcığı topladık!',
        },
        'task-item-2': {
          id: 'task-item-2',
          label: 'Oyuncak Roket (Görev Objesi)',
          sprite: '/assets/sprites/toy-rocket.png',
          x: 55,
          y: 62,
          size: 48,
          rotation: -10,
          zIndex: 20,
          stage: 2,
          isCustomProp: true,
          isInteractiveTask: true,
          voiceHint: 'Süper! Oyuncak roketi de aldık!',
        },
        'task-item-3': {
          id: 'task-item-3',
          label: 'Mantar Lamba (Görev Objesi)',
          sprite: '/assets/sprites/mushroom-lamp.png',
          x: 74,
          y: 54,
          size: 46,
          rotation: 0,
          zIndex: 20,
          stage: 3,
          isCustomProp: true,
          isInteractiveTask: true,
          voiceHint: 'Yaşasın! Lambamız ışıl ışıl yandı!',
        },
      },
      'space-base': {
        ...this.layouts['space-base'],
        [`portal-${sceneId}`]: {
          id: `portal-${sceneId}`,
          label: `Portal: ${newDef.title}`,
          sprite: '/assets/sprites/storybook.png',
          x: Math.min(82, Math.max(18, 22 + ((newNumber - 3) * 26) % 64)),
          y: 34,
          size: 84,
          rotation: 0,
          zIndex: 20,
        },
      },
    };

    this.emit();
    return sceneId;
  }

  public deleteCustomScene(sceneId: string) {
    const def = this.definitions[sceneId];
    if (!def || def.isBuiltIn) return;
    this.pushUndoSnapshot();

    const nextDefs = { ...this.definitions };
    delete nextDefs[sceneId];
    this.definitions = nextDefs;

    const nextLayouts = { ...this.layouts };
    delete nextLayouts[sceneId];
    if (nextLayouts['space-base']) {
      const nextBase = { ...nextLayouts['space-base'] };
      delete nextBase[`portal-${sceneId}`];
      nextLayouts['space-base'] = nextBase;
    }
    this.layouts = nextLayouts;
    this.emit();
  }

  public toMissionConfig(sceneId: string): MissionConfig {
    const def = this.getSceneDefinition(sceneId);
    return {
      id: def.id,
      title: def.title,
      subtitle: def.subtitle,
      description: def.subtitle,
      type:
        def.id === 'room-cleanup' || def.templateType === 'room-cleanup'
          ? 'sorting-room'
          : def.id === 'grocery-milk' || def.templateType === 'grocery-milk'
          ? 'grocery-milk'
          : def.id === 'breakfast-prep' || def.templateType === 'breakfast-prep'
          ? 'breakfast-prep'
          : 'sorting-room',
      unlocked: true,
      fuelReward: def.fuelReward,
      portalTheme: def.portalTheme,
      position: { x: 50, y: 40 },
      introSpeech: def.introVoice || `${def.title} bölümüne hoş geldin!`,
      completionSpeech: def.victoryVoice || 'Harika iş çıkardın!',
      dropZones: [],
      items: [],
    };
  }

  public getAllLayouts(): AllScenesLayoutMap {
    return this.layouts;
  }

  public getSceneLayout(sceneId: EditableSceneId): Record<string, SceneNodeConfig> {
    if (!this.layouts[sceneId]) {
      this.layouts[sceneId] = {
        'story-book-prop': {
          id: 'story-book-prop',
          label: '📖 Odanın Masal Kitapçığı',
          sprite: '/assets/sprites/storybook.png',
          x: 16,
          y: 40,
          size: 48,
          rotation: -5,
          zIndex: 25,
        },
      };
    }
    return this.layouts[sceneId];
  }

  public getNode(sceneId: EditableSceneId, nodeId: string): SceneNodeConfig {
    return (
      this.layouts[sceneId]?.[nodeId] ||
      DEFAULT_SCENE_LAYOUTS[sceneId]?.[nodeId] || {
        id: nodeId,
        label: nodeId,
        sprite: '/assets/sprites/storybook.png',
        x: 50,
        y: 50,
        size: 48,
        rotation: 0,
        zIndex: 20,
      }
    );
  }

  public updateNode(
    sceneId: EditableSceneId,
    nodeId: string,
    patch: Partial<SceneNodeConfig>,
    recordUndo: boolean = false
  ) {
    if (recordUndo) {
      this.pushUndoSnapshot();
    }
    const current = this.getNode(sceneId, nodeId);
    const updated: SceneNodeConfig = {
      ...current,
      ...patch,
      x:
        patch.x !== undefined
          ? Math.round(Math.max(1, Math.min(99, patch.x)) * 10) / 10
          : current.x,
      y:
        patch.y !== undefined
          ? Math.round(Math.max(2, Math.min(98, patch.y)) * 10) / 10
          : current.y,
      size:
        patch.size !== undefined
          ? Math.round(Math.max(12, Math.min(260, patch.size)))
          : current.size,
      rotation:
        patch.rotation !== undefined
          ? Math.round(Math.max(-180, Math.min(180, patch.rotation)))
          : current.rotation,
    };

    this.layouts = {
      ...this.layouts,
      [sceneId]: {
        ...this.layouts[sceneId],
        [nodeId]: updated,
      },
    };
    this.emit();
  }

  public duplicateNode(sceneId: EditableSceneId, nodeId: string): string | null {
    const source = this.getNode(sceneId, nodeId);
    if (!source) return null;
    this.pushUndoSnapshot();
    const newId = `custom-copy-${Date.now().toString().slice(-4)}`;
    const copy: SceneNodeConfig = {
      ...JSON.parse(JSON.stringify(source)),
      id: newId,
      label: `${source.label} (Kopya)`,
      x: Math.min(92, source.x + 6),
      y: Math.min(90, source.y + 4),
      isCustomProp: true,
      locked: false,
    };
    this.layouts = {
      ...this.layouts,
      [sceneId]: {
        ...this.layouts[sceneId],
        [newId]: copy,
      },
    };
    this.emit();
    return newId;
  }

  public addCustomProp(
    sceneId: EditableSceneId,
    asset: { id: string; label: string; sprite: string },
    asInteractiveTask: boolean = false
  ): string {
    this.pushUndoSnapshot();
    const newId = `custom-${asset.id}-${Date.now().toString().slice(-4)}`;
    const newNode: SceneNodeConfig = {
      id: newId,
      label: asInteractiveTask ? `${asset.label} (Görev)` : `${asset.label}`,
      sprite: asset.sprite,
      x: 50,
      y: 52,
      size: 48,
      rotation: 0,
      zIndex: 20,
      opacity: 100,
      brightness: 100,
      idleAnimation: 'none',
      shadowStyle: 'soft',
      soundEffect: 'sparkle',
      stage: 1,
      visible: true,
      isCustomProp: true,
      isInteractiveTask: asInteractiveTask,
      voiceHint: `Harika! ${asset.label} tamamlandı!`,
    };
    this.layouts = {
      ...this.layouts,
      [sceneId]: {
        ...this.layouts[sceneId],
        [newId]: newNode,
      },
    };
    this.emit();
    return newId;
  }

  public removeNode(sceneId: EditableSceneId, nodeId: string) {
    this.pushUndoSnapshot();
    const currentScene = { ...this.layouts[sceneId] };
    delete currentScene[nodeId];
    this.layouts = {
      ...this.layouts,
      [sceneId]: currentScene,
    };
    this.emit();
  }

  public resetScene(sceneId: EditableSceneId) {
    this.pushUndoSnapshot();
    const defaultLayouts = this.cloneDefaultLayouts();
    const defaultDefs = this.cloneDefaultDefinitions();
    if (defaultLayouts[sceneId]) {
      this.layouts = {
        ...this.layouts,
        [sceneId]: defaultLayouts[sceneId],
      };
    }
    if (defaultDefs[sceneId]) {
      this.definitions = {
        ...this.definitions,
        [sceneId]: defaultDefs[sceneId],
      };
    }
    this.emit();
  }

  public exportFullProjectJSON(): string {
    return JSON.stringify(
      {
        definitions: this.definitions,
        layouts: this.layouts,
      },
      null,
      2
    );
  }

  public importJSON(jsonText: string): boolean {
    try {
      const parsed = JSON.parse(jsonText);
      this.pushUndoSnapshot();
      if (parsed.definitions && parsed.layouts) {
        this.definitions = {
          ...this.cloneDefaultDefinitions(),
          ...parsed.definitions,
        };
        this.layouts = {
          ...this.cloneDefaultLayouts(),
          ...parsed.layouts,
        };
      } else {
        this.layouts = {
          ...this.cloneDefaultLayouts(),
          ...parsed,
        };
      }
      this.emit();
      return true;
    } catch {
      return false;
    }
  }
}

export const sceneLayoutStore = new SceneLayoutStore();

export function useSceneLayout(sceneId: EditableSceneId) {
  const [sceneNodes, setSceneNodes] = useState<Record<string, SceneNodeConfig>>(() =>
    sceneLayoutStore.getSceneLayout(sceneId)
  );
  const [sceneDef, setSceneDef] = useState<CustomSceneDefinition>(() =>
    sceneLayoutStore.getSceneDefinition(sceneId)
  );
  const [allScenes, setAllScenes] = useState<CustomSceneDefinition[]>(() =>
    sceneLayoutStore.getAllSceneDefinitions()
  );

  useEffect(() => {
    setSceneNodes({ ...sceneLayoutStore.getSceneLayout(sceneId) });
    setSceneDef({ ...sceneLayoutStore.getSceneDefinition(sceneId) });
    setAllScenes([...sceneLayoutStore.getAllSceneDefinitions()]);

    return sceneLayoutStore.subscribe(() => {
      setSceneNodes({ ...sceneLayoutStore.getSceneLayout(sceneId) });
      setSceneDef({ ...sceneLayoutStore.getSceneDefinition(sceneId) });
      setAllScenes([...sceneLayoutStore.getAllSceneDefinitions()]);
    });
  }, [sceneId]);

  return {
    nodes: sceneNodes,
    sceneDef,
    allScenes,
    canUndo: sceneLayoutStore.canUndo(),
    canRedo: sceneLayoutStore.canRedo(),
    undo: () => sceneLayoutStore.undo(),
    redo: () => sceneLayoutStore.redo(),
    getNode: (nodeId: string) => sceneNodes[nodeId] || sceneLayoutStore.getNode(sceneId, nodeId),
    updateNode: (nodeId: string, patch: Partial<SceneNodeConfig>, recordUndo: boolean = false) =>
      sceneLayoutStore.updateNode(sceneId, nodeId, patch, recordUndo),
    duplicateNode: (nodeId: string) => sceneLayoutStore.duplicateNode(sceneId, nodeId),
    updateSceneDef: (patch: Partial<CustomSceneDefinition>) =>
      sceneLayoutStore.updateSceneDefinition(sceneId, patch),
    updateAtmosphere: (patch: Partial<SceneAtmosphereConfig>) =>
      sceneLayoutStore.updateSceneAtmosphere(sceneId, patch),
    updateStoryBook: (storyBook: RoomStoryBookConfig) =>
      sceneLayoutStore.updateSceneStoryBook(sceneId, storyBook),
  };
}
