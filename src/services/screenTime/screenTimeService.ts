/**
 * Deliberately inert release adapter. Keeping this small interface lets the
 * focus flow remain independent from the retired Screen Time integration
 * without leaving a native Screen Time module in the application binary.
 */
export type ScreenTimeAuthorizationStatus = 'notDetermined' | 'denied' | 'approved';
export type ShieldStartResult = 'scheduled' | 'appManaged' | 'notAuthorized' | 'noSelection' | 'failed' | 'unavailable';
export interface ShieldState {
  active: boolean;
  sessionId: string;
  endsAt: number;
  monitoring: boolean;
}

export function isScreenTimeModuleAvailable(): boolean {
  return false;
}

export async function requestScreenTimeAuthorization(): Promise<ScreenTimeAuthorizationStatus> {
  return 'notDetermined';
}

export async function getScreenTimeAuthorizationStatus(): Promise<ScreenTimeAuthorizationStatus> {
  return 'notDetermined';
}

export async function presentBlockedAppsPicker(): Promise<number> {
  return 0;
}

export async function getBlockedAppsCount(): Promise<number> {
  return 0;
}

/** Never throws: a Screen Time failure must not break starting a session. */
export async function startShielding(_sessionId: string, _endsAt: number): Promise<ShieldStartResult> {
  return 'unavailable';
}

export async function stopShielding(_sessionId?: string): Promise<void> {}

/** Best-effort: keeps the screen on during a session so motion sensing keeps working. Never throws. */
export function setKeepAwake(enabled: boolean): void {
  void enabled;
}

export async function resetAllShields(): Promise<void> {
}

export async function getShieldState(): Promise<ShieldState> {
  return { active: false, sessionId: '', endsAt: 0, monitoring: false };
}

export async function isShieldingActive(): Promise<boolean> {
  return false;
}
