export type GalaxyId = 'ev-isleri' | 'el-lezzeti' | 'carsi-saglik' | 'masal-gece';

export interface GalaxyConfig {
  id: GalaxyId;
  title: string;
  shortTitle: string;
  subtitle: string;
  emoji: string;
  introVoice: string;
  backdropUrl: string;
  accentGradient: string;
  borderColor: string;
  badgeBg: string;
  badgeText: string;
  portalTheme: {
    primary: string;
    secondary: string;
    glow: string;
    ringColor: string;
  };
  vignetteSprites: {
    main: string;
    left: string;
    right: string;
  };
  defaultPortalPos: {
    x: number;
    y: number;
    size: number;
  };
}

export const GALAXIES: GalaxyConfig[] = [
  {
    id: 'ev-isleri',
    title: 'Ev İşleri Galaksisi',
    shortTitle: 'Ev İşleri',
    subtitle: 'Oda Toplama, Çamaşır & Oyuncak Düzeni',
    emoji: '🧹',
    introVoice:
      'Ev İşleri Galaksisine hoş geldin! Odamızı toplayıp, çamaşırları ayırıp, oyuncak köşemizi pırıl pırıl yaparak yıldız yakıtı kazanacağız!',
    backdropUrl: '/assets/bedroom-3d.jpg',
    accentGradient: 'from-[#5B4B9E] via-[#7A62C4] to-[#463685]',
    borderColor: '#D6C4FF',
    badgeBg: '#F4EEFF',
    badgeText: '#493385',
    portalTheme: {
      primary: '#B8A9FF',
      secondary: '#FFD166',
      glow: 'rgba(184, 169, 255, 0.65)',
      ringColor: '#FAD47B',
    },
    vignetteSprites: {
      main: '/assets/sprites/teddy-bear.png',
      left: '/assets/sprites/laundry.png',
      right: '/assets/sprites/bookshelf.png',
    },
    defaultPortalPos: { x: 28, y: 26, size: 96 },
  },
  {
    id: 'el-lezzeti',
    title: 'El Lezzeti Galaksisi',
    shortTitle: 'El Lezzeti',
    subtitle: 'Sabah Kahvaltısı, Meyve Tabağı & Piknik',
    emoji: '🍳',
    introVoice:
      'El Lezzeti Galaksisine hoş geldin minik şef! Güneşli mutfakta nefis kahvaltılar, sağlıklı meyve tabakları ve yıldız pikniği hazırlayacağız!',
    backdropUrl: '/assets/kitchen-3d.jpg',
    accentGradient: 'from-[#C8742D] via-[#E59838] to-[#9B511C]',
    borderColor: '#FFE09E',
    badgeBg: '#FFF5E0',
    badgeText: '#6E3C12',
    portalTheme: {
      primary: '#F4A261',
      secondary: '#FFE699',
      glow: 'rgba(244, 162, 97, 0.65)',
      ringColor: '#FFD166',
    },
    vignetteSprites: {
      main: '/assets/sprites/skillet-egg.png',
      left: '/assets/sprites/toaster-toast.png',
      right: '/assets/sprites/milk-pitcher.png',
    },
    defaultPortalPos: { x: 72, y: 26, size: 96 },
  },
  {
    id: 'carsi-saglik',
    title: 'Çarşı ve Sağlık Galaksisi',
    shortTitle: 'Çarşı ve Sağlık',
    subtitle: 'Mahalle Marketi, Çiftlik Mandırası ve Fırın',
    emoji: '🛒',
    introVoice:
      'Çarşı ve Sağlık Galaksisine hoş geldin! Mahalle marketinde, çiftlik mandırasında ve sıcacık fırında en sağlıklı yiyecekleri seçeceğiz!',
    backdropUrl: '/assets/market-3d.jpg',
    accentGradient: 'from-[#2A7C9E] via-[#4EA6C9] to-[#236966]',
    borderColor: '#B5E8FF',
    badgeBg: '#E8F8FF',
    badgeText: '#1A526B',
    portalTheme: {
      primary: '#8ECAE6',
      secondary: '#7AE582',
      glow: 'rgba(142, 202, 230, 0.65)',
      ringColor: '#94C5ED',
    },
    vignetteSprites: {
      main: '/assets/sprites/milk-1.png',
      left: '/assets/sprites/cheese.png',
      right: '/assets/sprites/apple.png',
    },
    defaultPortalPos: { x: 26, y: 50, size: 92 },
  },
  {
    id: 'masal-gece',
    title: 'Masal ve Gece Galaksisi',
    shortTitle: 'Masal ve Gece',
    subtitle: 'Uyku Rutini, Masal Kütüphanesi ve Roket',
    emoji: '🌙',
    introVoice:
      'Masal ve Gece Galaksisine hoş geldin! Uyku öncesi oda hazırlığı, masal kütüphanesi keşfi ve Pırıltı Yedi roketinin yıldız yolculuğu seni bekliyor!',
    backdropUrl: '/assets/space-base-3d.jpg',
    accentGradient: 'from-[#4F358E] via-[#7B4FC2] to-[#302063]',
    borderColor: '#E9C9FF',
    badgeBg: '#F6EBFF',
    badgeText: '#49257A',
    portalTheme: {
      primary: '#C084FC',
      secondary: '#F9A8D4',
      glow: 'rgba(192, 132, 252, 0.65)',
      ringColor: '#E9D5FF',
    },
    vignetteSprites: {
      main: '/assets/sprites/mushroom-lamp.png',
      left: '/assets/sprites/ginger-cat.png',
      right: '/assets/sprites/storybook.png',
    },
    defaultPortalPos: { x: 74, y: 50, size: 92 },
  },
];

export function getGalaxyById(id?: string): GalaxyConfig {
  return GALAXIES.find((g) => g.id === id) || GALAXIES[0];
}
