import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

export type AppGlyphId = 'instagram' | 'tiktok' | 'youtube' | 'x' | 'reddit';

interface AppGlyphProps {
  id: AppGlyphId;
  size: number;
  radius: number;
}

/**
 * Vector app-icon look-alikes used ONLY by the dev visual-test state of Active
 * Focus. Real blocked-app identities never reach JS (FamilyActivitySelection
 * stays native), so production renders neutral tiles instead.
 */
export function AppGlyph({ id, size, radius }: AppGlyphProps) {
  const r = (radius / size) * 36;
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      {GLYPHS[id](r)}
    </Svg>
  );
}

const GLYPHS: Record<AppGlyphId, (r: number) => React.ReactNode> = {
  instagram: (r) => (
    <>
      <Defs>
        <RadialGradient id="ig" cx="8" cy="38" r="44" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#FFD776" />
          <Stop offset="0.22" stopColor="#F9A23C" />
          <Stop offset="0.45" stopColor="#EE3C5D" />
          <Stop offset="0.7" stopColor="#C8308F" />
          <Stop offset="1" stopColor="#5B4FD6" />
        </RadialGradient>
      </Defs>
      <Rect width="36" height="36" rx={r} fill="url(#ig)" />
      <Rect x="8" y="8" width="20" height="20" rx="6" fill="none" stroke="#fff" strokeWidth="2.4" />
      <Circle cx="18" cy="18" r="4.7" fill="none" stroke="#fff" strokeWidth="2.4" />
      <Circle cx="23.6" cy="12.4" r="1.45" fill="#fff" />
    </>
  ),
  tiktok: (r) => {
    const note =
      'M19.6 7.5h3.5c.3 2.4 1.9 4.2 4.4 4.5v3.5c-1.6 0-3.1-.5-4.4-1.4v6.6c0 3.6-2.9 6.3-6.4 6.3s-6.2-2.8-6.2-6.2 2.9-6.3 6.6-6.1v3.6c-1.6-.3-3.1.9-3.1 2.5 0 1.5 1.2 2.6 2.7 2.6s2.9-1.1 2.9-2.9V7.5z';
    return (
      <>
        <Rect width="36" height="36" rx={r} fill="#000" />
        <G transform="translate(-0.9,-0.9)">
          <Path d={note} fill="#25F4EE" />
        </G>
        <G transform="translate(0.9,0.9)">
          <Path d={note} fill="#FE2C55" />
        </G>
        <Path d={note} fill="#fff" />
      </>
    );
  },
  youtube: (r) => (
    <>
      <Rect width="36" height="36" rx={r} fill="#fff" />
      <Rect x="6" y="10.5" width="24" height="15" rx="4.4" fill="#FF0000" />
      <Path d="M15.6 14.4v7.2l6.2-3.6z" fill="#fff" />
    </>
  ),
  x: (r) => (
    <>
      <Rect width="36" height="36" rx={r} fill="#000" />
      <Rect x="0.5" y="0.5" width="35" height="35" rx={r - 0.5} fill="none" stroke="rgba(255,255,255,0.14)" />
      <G transform="translate(8.4,8.6) scale(0.8)">
        <Path
          d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
          fill="#fff"
        />
      </G>
    </>
  ),
  reddit: (r) => (
    <>
      <Rect width="36" height="36" rx={r} fill="#FF4500" />
      <Circle cx="25.4" cy="9" r="2.1" fill="#fff" />
      <Path d="M18 13.2l1.6-5.4 5.6 1.2" fill="none" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
      <Circle cx="10.6" cy="17.6" r="2.6" fill="#fff" />
      <Circle cx="25.4" cy="17.6" r="2.6" fill="#fff" />
      <Ellipse cx="18" cy="21" rx="9.6" ry="7.2" fill="#fff" />
      <Circle cx="14.4" cy="20" r="1.55" fill="#FF4500" />
      <Circle cx="21.6" cy="20" r="1.55" fill="#FF4500" />
      <Path d="M14.6 24.2c2 1.4 4.8 1.4 6.8 0" fill="none" stroke="#FF4500" strokeWidth="1.1" strokeLinecap="round" />
    </>
  ),
};
