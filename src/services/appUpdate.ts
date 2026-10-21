import Constants from 'expo-constants';

export interface UpdateRequirement {
  required: boolean;
  storeUrl: string | null;
}

interface UpdateManifest {
  minVersion?: string;
  storeUrl?: string;
}

function compareVersions(a: string, b: string): number {
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    const delta = (left[i] ?? 0) - (right[i] ?? 0);
    if (delta !== 0) return delta;
  }
  return 0;
}

/**
 * Optional server-driven hard gate. Set EXPO_PUBLIC_UPDATE_MANIFEST_URL to a
 * tiny JSON endpoint such as { "minVersion": "1.2.0", "storeUrl": "..." }.
 * The app store cannot silently update an installed iOS app, so the correct
 * production flow is to block old builds and send the user to the store.
 */
export async function getUpdateRequirement(): Promise<UpdateRequirement> {
  const endpoint = process.env.EXPO_PUBLIC_UPDATE_MANIFEST_URL;
  if (!endpoint) return { required: false, storeUrl: null };

  try {
    const response = await fetch(endpoint);
    if (!response.ok) return { required: false, storeUrl: null };
    const manifest = (await response.json()) as UpdateManifest;
    const current = Constants.expoConfig?.version ?? '0.0.0';
    return {
      required: Boolean(manifest.minVersion && compareVersions(current, manifest.minVersion) < 0),
      storeUrl: manifest.storeUrl ?? null,
    };
  } catch {
    // An update service outage must not brick the app.
    return { required: false, storeUrl: null };
  }
}
