export type ScreenTimeAuthorizationStatus = 'notDetermined' | 'approved' | 'denied';

export interface ActivityPickerResult {
  selectedCount: number;
}

/**
 * - scheduled: DeviceActivityMonitor extension clears the shield at end time (works while app is killed)
 * - appManaged: shield applied, but cleared only when the app next runs (open-ended or < 15 min sessions)
 * - notAuthorized / noSelection / unavailable: nothing was shielded
 */
export type ShieldStartResult = 'scheduled' | 'appManaged' | 'notAuthorized' | 'noSelection' | 'unavailable';

export interface ShieldState {
  active: boolean;
  sessionId: string;
  endsAt: number;
  monitoring: boolean;
}
