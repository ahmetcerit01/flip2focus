import type { T } from '@/i18n/types';
import type { FocusSession } from '@/types/session';

export interface InterruptedCopy {
  title: string;
  message: string;
  /** Length of the session "Resume" starts: the time left (at least a minute), or null for Free Focus. */
  resumeSeconds: number | null;
  /** 0–1 share of the planned session completed (timed sessions only). */
  progress: number | null;
  resumeLabel: string;
  footnote: string | null;
}

/** A resumed session is never shorter than this, even when only seconds were left. */
const MIN_RESUME_SECONDS = 60;

/**
 * Supportive, non-judgemental copy for an interrupted session, tiered by how
 * long the user actually focused. Never says "failed", never shows "0m".
 */
export function buildInterruptedCopy(
  tr: T,
  session: Pick<FocusSession, 'focusedSeconds' | 'plannedSeconds' | 'mode'> | null,
): InterruptedCopy {
  const focused = Math.max(0, session?.focusedSeconds ?? 0);

  if (!session || session.mode === 'FREE' || !session.plannedSeconds) {
    const long = focused >= 5 * 60;
    return {
      title: tr(long ? 'interrupted.free.long.title' : 'interrupted.free.short.title'),
      message: tr(long ? 'interrupted.free.long.message' : 'interrupted.free.short.message'),
      resumeSeconds: null,
      progress: null,
      resumeLabel: tr('interrupted.free.resume'),
      footnote: null,
    };
  }

  const planned = session.plannedSeconds;
  const remaining = Math.max(0, planned - focused);
  const progress = Math.min(1, focused / planned);
  const resumeSeconds = Math.max(MIN_RESUME_SECONDS, remaining);
  const remainingMin = Math.ceil(resumeSeconds / 60);

  let title: string;
  let message: string;
  if (focused < 10) {
    title = tr('interrupted.quick.title');
    message = tr('interrupted.quick.message');
  } else if (focused < 60) {
    title = tr('interrupted.brief.title');
    message = tr('interrupted.brief.message');
  } else if (progress >= 0.6) {
    title = tr('interrupted.close.title');
    message = tr('interrupted.close.message', { minutes: remainingMin });
  } else if (focused < 5 * 60) {
    title = tr('interrupted.picked.title');
    message = tr('interrupted.picked.messageShort');
  } else {
    title = tr('interrupted.picked.title');
    message = tr('interrupted.picked.messageLong', { minutes: Math.floor(focused / 60) });
  }

  return {
    title,
    message,
    resumeSeconds,
    progress,
    resumeLabel: tr('interrupted.resume'),
    footnote: tr('interrupted.footnote', { minutes: remainingMin }),
  };
}
