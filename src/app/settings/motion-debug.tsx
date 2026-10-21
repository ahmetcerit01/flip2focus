import { Redirect } from 'expo-router';

/**
 * Development-only route. In production builds `__DEV__` is constant-folded to
 * false, so the `if` body (and the implementation module it requires) is
 * dropped from the bundle and a deep link just redirects home.
 */
export default function MotionDebugRoute() {
  if (__DEV__) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Screen = require('@/dev/MotionDebugScreen').default;
    return <Screen />;
  }
  return <Redirect href="/" />;
}
