import { Palette } from './tokens';

/**
 * Visual tokens for the Active Focus screen (Screen 5), measured from
 * docs/ui-reference.png at the 430pt (iPhone 15 Plus) baseline. The screen is
 * always dark, so these are absolute colors rather than theme-adaptive ones.
 */
export const focusColors = {
  /** Top → bottom background wash; near-black with a faint blue lift mid-screen. */
  backgroundTop: '#070B0F',
  backgroundMid: '#0A1015',
  backgroundBottom: '#04070A',
  timer: '#FFFFFF',
  text: '#F2F4F5',
  subtitle: '#BCC1C5',
  muted: '#8A9096',
  lime: Palette.lime,
  surface: 'rgba(255,255,255,0.065)',
  surfaceBorder: 'rgba(255,255,255,0.07)',
  pillSurface: 'rgba(255,255,255,0.075)',
  pressed: 'rgba(255,255,255,0.11)',
  graceOverlay: 'rgba(6,9,12,0.94)',
  warning: Palette.amber,
} as const;

export const focusSpacing = {
  /** Horizontal inset of the blocked-apps card and End Session control. */
  footerInset: 40,
  footerGap: 10,
  /** Gap between the End Session control and the bottom safe-area edge. */
  bottomGap: 10,
  cardPaddingH: 17,
  cardPaddingTop: 13,
  cardPaddingBottom: 14,
  cardTitleGap: 11,
  iconGap: 21,
  pillToTimer: 30,
  timerToSubtitle: 4,
} as const;

export const focusRadius = {
  pill: 999,
  card: 20,
  endButton: 24,
  appIcon: 9,
} as const;

export const focusSizes = {
  pillHeight: 40,
  pillDot: 10,
  appIcon: 36,
  endButtonHeight: 54,
  maxVisibleApps: 5,
} as const;

export const focusTypography = {
  timer: { fontSize: 88, fontWeight: '700', letterSpacing: -0.5 },
  pill: { fontSize: 17, fontWeight: '500', letterSpacing: -0.2 },
  subtitle: { fontSize: 15, fontWeight: '400', letterSpacing: -0.1 },
  cardTitle: { fontSize: 14, fontWeight: '600', letterSpacing: -0.1 },
  overflow: { fontSize: 15, fontWeight: '500' },
  endButton: { fontSize: 17, fontWeight: '600', letterSpacing: -0.2 },
} as const;

/**
 * Geometry of the Lottie scene (scripts/generate-focus-scene.mjs). Kept in sync
 * by hand: the screen positions the scene so its ring center lands where the
 * layout wants it.
 */
export const focusScene = {
  width: 430,
  height: 620,
  ringCenterY: 190,
  /** Outer extent of the particle halo from the ring center, in comp points. */
  haloRadius: 128,
} as const;

/**
 * The "focus world" palette shared by Home, Active Focus and Interrupted:
 * near-black ground, lime as the living accent, glass surfaces. Absolute
 * colors — these screens are always dark, whatever the appearance setting.
 */
export const worldColors = {
  bg: '#070B0F',
  bgDeep: '#04070A',
  text: '#F2F4F5',
  textSecondary: 'rgba(242,244,245,0.62)',
  textTertiary: 'rgba(242,244,245,0.4)',
  lime: Palette.lime,
  limeSoft: 'rgba(185,242,70,0.14)',
  limeGlow: 'rgba(185,242,70,0.55)',
  limeInk: '#0B1206',
  flame: '#FF9A3D',
  mint: Palette.mint,
  amber: Palette.amber,
  glass: 'rgba(255,255,255,0.055)',
  glassRaised: 'rgba(255,255,255,0.08)',
  glassBorder: 'rgba(255,255,255,0.08)',
  track: 'rgba(255,255,255,0.09)',
  tabBar: 'rgba(8,12,15,0.96)',
} as const;
