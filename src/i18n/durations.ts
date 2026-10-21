import type { T } from './types';

/** "1h 5m" / "1sa 5dk"; whole hours and bare minutes drop the empty part. */
export function formatHoursMinutes(tr: T, totalSeconds: number, opts: { padMinutes?: boolean } = {}): string {
  const totalMinutes = Math.round(totalSeconds / 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  const mText = opts.padMinutes && h > 0 ? String(m).padStart(2, '0') : String(m);
  if (h <= 0) return tr('dur.m', { m: mText });
  if (m === 0) return tr('dur.h', { h });
  return tr('dur.hm', { h, m: mText });
}

/** "12 min" / "12 dk". */
export function formatMinutes(tr: T, totalSeconds: number): string {
  return tr('dur.min', { n: Math.round(totalSeconds / 60) });
}

/**
 * Human focused-time for result screens. Never renders a bare "0m":
 * under 10s reads "a few seconds", under a minute shows seconds, then
 * "12 min" and "1h 05m". Value and unit stay split so the unit can be styled.
 */
export function formatFocusedTime(tr: T, totalSeconds: number): { value: string; unit: string } {
  const s = Math.max(0, Math.floor(totalSeconds));
  if (s < 10) return { value: tr('dur.aFew'), unit: tr('dur.seconds') };
  if (s < 60) return { value: String(s), unit: tr('unit.sec') };
  const minutes = Math.floor(s / 60);
  if (minutes < 60) return { value: String(minutes), unit: tr('unit.min') };
  return { value: formatHoursMinutes(tr, s, { padMinutes: true }), unit: '' };
}

/** Goal split into a rollable number and a unit: 45 → "45"+"min", 120 → "2"+"hours". */
export function goalParts(tr: T, minutes: number): { value: string; unit: string } {
  if (minutes < 60 || minutes % 60 !== 0) return { value: String(minutes), unit: tr('unit.min') };
  const hours = minutes / 60;
  return { value: String(hours), unit: tr('unit.hours', { count: hours }) };
}

export function goalLabel(tr: T, minutes: number): string {
  const { value, unit } = goalParts(tr, minutes);
  return `${value} ${unit}`;
}

/** Compact goal for the Home card: "2h" / "45m". */
export function goalShort(tr: T, minutes: number): string {
  if (minutes >= 60 && minutes % 60 === 0) return tr('dur.h', { h: minutes / 60 });
  return tr('dur.m', { m: minutes });
}
