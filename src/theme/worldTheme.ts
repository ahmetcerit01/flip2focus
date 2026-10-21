import { useAppTheme } from './ThemeProvider';
import { Palette, type ResolvedScheme } from './tokens';

/**
 * "Focus world" palette for Home and Interrupted, in both schemes.
 *
 * Dark is the approved reference: near-black ground, lime life, blue
 * electricity, soft bloom. Light keeps the same identity on warm ivory —
 * glows become tinted shadows and lime deepens to stay legible on cream.
 * Screen backgrounds end on the app's `background` token so the floating tab
 * bar sits seamlessly on every tab.
 */
export interface WorldPalette {
  scheme: ResolvedScheme;
  bgTop: string;
  bgMid: string;
  bgBottom: string;

  text: string;
  textSecondary: string;
  textTertiary: string;

  card: string;
  cardBorder: string;
  heroBorder: string;
  /** Tinted wash inside hero-level cards. */
  heroWash: [string, string];
  shadow: string;
  shadowOpacity: number;

  /** Lime for fills, rings and glows. */
  lime: string;
  /** Lime for text/icons — darker in light mode for contrast. */
  limeText: string;
  limeGlow: string;
  blue: string;
  amber: string;
  flame: string;
  onLime: string;

  track: string;
  pill: string;
  pillBorder: string;
  pillSelected: string;
  wave: string;
  star: string;
  glowOpacity: number;

  orbCore: [string, string];
  orbRing: string;
  hill: [string, string];
  phoneRim: string;

  tabBar: string;
  tabBarBorder: string;
  tabActive: string;
  tabInactive: string;
}

const dark: WorldPalette = {
  scheme: 'dark',
  bgTop: '#0B1213',
  bgMid: '#080D10',
  bgBottom: Palette.darkBg,

  text: '#F4F6F5',
  textSecondary: 'rgba(236,240,238,0.66)',
  textTertiary: 'rgba(236,240,238,0.42)',

  card: 'rgba(22,30,33,0.72)',
  cardBorder: 'rgba(255,255,255,0.08)',
  heroBorder: 'rgba(185,242,70,0.24)',
  heroWash: ['rgba(185,242,70,0.07)', 'rgba(52,120,246,0.03)'],
  shadow: '#000000',
  shadowOpacity: 0.35,

  lime: Palette.lime,
  limeText: '#C6F45E',
  limeGlow: 'rgba(185,242,70,0.6)',
  blue: '#4B8DFF',
  amber: '#FFB43D',
  flame: '#FF9A3D',
  onLime: '#0B1206',

  track: 'rgba(255,255,255,0.10)',
  pill: 'rgba(255,255,255,0.045)',
  pillBorder: 'rgba(255,255,255,0.10)',
  pillSelected: '#0F171A',
  wave: 'rgba(185,242,70,0.42)',
  star: '#C6F45E',
  glowOpacity: 1,

  orbCore: ['#1E2E16', '#0A120D'],
  orbRing: '#C6F45E',
  hill: ['#3B5A1E', '#14200F'],
  phoneRim: Palette.lime,

  tabBar: 'rgba(20,26,29,0.97)',
  tabBarBorder: 'rgba(255,255,255,0.07)',
  tabActive: '#4B8DFF',
  tabInactive: 'rgba(236,240,238,0.55)',
};

const light: WorldPalette = {
  scheme: 'light',
  bgTop: '#F5F8F6',
  bgMid: '#F0F5F2',
  bgBottom: '#EAF1EE',

  text: '#14181A',
  textSecondary: 'rgba(24,37,35,0.62)',
  textTertiary: 'rgba(24,37,35,0.42)',

  card: 'rgba(255,255,255,0.76)',
  cardBorder: 'rgba(36,69,61,0.12)',
  heroBorder: 'rgba(82,139,113,0.34)',
  heroWash: ['rgba(148,207,166,0.14)', 'rgba(75,141,255,0.04)'],
  shadow: '#789287',
  shadowOpacity: 0.08,

  lime: '#94C95F',
  limeText: '#4C8A62',
  limeGlow: 'rgba(123,185,105,0.32)',
  blue: '#2F6FE0',
  amber: '#E8961C',
  flame: '#F0761A',
  onLime: '#18240A',

  track: 'rgba(37,67,57,0.10)',
  pill: 'rgba(255,255,255,0.75)',
  pillBorder: 'rgba(70,64,40,0.1)',
  pillSelected: '#FFFFFF',
  wave: 'rgba(91,153,116,0.28)',
  star: '#78B78B',
  glowOpacity: 0.38,

  orbCore: ['#FDFEF9', '#DDECD5'],
  orbRing: '#8DBB9A',
  hill: ['#A8D18C', '#5C9C68'],
  phoneRim: '#75B58A',

  tabBar: 'rgba(255,255,255,0.96)',
  tabBarBorder: 'rgba(70,64,40,0.08)',
  tabActive: '#2F6FE0',
  tabInactive: 'rgba(20,24,26,0.5)',
};

export const WorldPalettes: Record<ResolvedScheme, WorldPalette> = { dark, light };

/** Follows the user's System / Light / Dark appearance setting. */
export function useWorldTheme(): WorldPalette {
  return WorldPalettes[useAppTheme().scheme];
}
