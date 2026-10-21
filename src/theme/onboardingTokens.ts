import { Palette } from './tokens';

/**
 * "Midnight Glass" — the onboarding's visual system. Always dark: near-black
 * canvas, light that comes from coloured glow rather than fills, frosted
 * glass surfaces, and one accent (electric blue). Mint is reserved for the
 * focused/calm state and lime for rewards, so colour itself tells the story.
 */
export const ob = {
  bg: '#05070A',
  text: '#F5F7FA',
  textSecondary: 'rgba(235,240,245,0.62)',
  textTertiary: 'rgba(235,240,245,0.38)',

  accent: Palette.blue,
  accentBright: '#5B93FF',
  accentGlow: 'rgba(52,120,246,0.55)',
  calm: Palette.mint,
  reward: Palette.lime,
  flame: '#FF8A3D',
  violet: '#7A6CFF',
  warn: '#FF6A55',

  glass: 'rgba(255,255,255,0.055)',
  glassRaised: 'rgba(255,255,255,0.085)',
  glassBorder: 'rgba(255,255,255,0.09)',
  glassBorderStrong: 'rgba(255,255,255,0.16)',
  track: 'rgba(255,255,255,0.08)',

  ctaLight: '#F5F7FA',
  ctaInk: '#06090B',
} as const;

export const obType = {
  eyebrow: { fontSize: 12, fontWeight: '600', letterSpacing: 1.6, textTransform: 'uppercase' },
  title: { fontSize: 34, fontWeight: '800', letterSpacing: -1.1, lineHeight: 38 },
  subtitle: { fontSize: 16, fontWeight: '400', letterSpacing: -0.2, lineHeight: 22 },
  cardTitle: { fontSize: 16, fontWeight: '600', letterSpacing: -0.3 },
  cardDetail: { fontSize: 12.5, fontWeight: '400', letterSpacing: -0.1 },
  cta: { fontSize: 17, fontWeight: '600', letterSpacing: -0.3 },
} as const;

export const obLayout = {
  gutter: 24,
  headerHeight: 44,
  ctaHeight: 56,
  cardRadius: 22,
  tileRadius: 12,
} as const;
