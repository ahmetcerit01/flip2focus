/**
 * Central legal / support configuration. Values come from the build
 * environment (EAS env / `.env.local`). The public Flip2Focus pages are safe
 * defaults and can be overridden per build. `npm run release:check` reports
 * which production values are still missing.
 *
 *   EXPO_PUBLIC_PRIVACY_POLICY_URL  hosted Privacy Policy page (required by App Review)
 *   EXPO_PUBLIC_SUPPORT_URL         hosted Support page (required by App Store Connect)
 *   EXPO_PUBLIC_SUPPORT_EMAIL       support e-mail address
 *   EXPO_PUBLIC_TERMS_OF_USE_URL    optional custom EULA
 */
const clean = (value: string | undefined): string => (value ?? '').trim();

// These are the app's public legal/support pages. They can still be overridden
// per build, but a production build must never ship with dead legal links.
export const PRIVACY_POLICY_URL =
  clean(process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL) || 'https://flip2focus.netlify.app/privacy';
export const SUPPORT_URL =
  clean(process.env.EXPO_PUBLIC_SUPPORT_URL) || 'https://flip2focus.netlify.app/support';
export const SUPPORT_EMAIL = clean(process.env.EXPO_PUBLIC_SUPPORT_EMAIL);

/** Defaults to Apple's standard EULA, which Apple accepts when no custom EULA is set in App Store Connect. */
export const TERMS_OF_USE_URL =
  clean(process.env.EXPO_PUBLIC_TERMS_OF_USE_URL) || 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

export const SUPPORT_MAILTO = SUPPORT_EMAIL ? `mailto:${SUPPORT_EMAIL}` : '';
