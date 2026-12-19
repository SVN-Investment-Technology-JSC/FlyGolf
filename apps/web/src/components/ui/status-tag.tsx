import { statusTag } from '@flygolf/tokens';
import { cn } from 'cn';

type Tone = { bg: string; fg: string };

// Claim status has no own token: it reuses the course request colors (waiting, done, refused).
const CLAIM: Record<'pending' | 'verified' | 'rejected', Tone> = {
  pending: statusTag.courseRequest.pending,
  verified: statusTag.course.active,
  rejected: statusTag.courseRequest.rejected,
};

export const TAG_TONES = {
  course: statusTag.course as Record<keyof typeof statusTag.course, Tone>,
  claim: CLAIM,
  courseRequest: statusTag.courseRequest as Record<keyof typeof statusTag.courseRequest, Tone>,
  flight: statusTag.flight as Record<keyof typeof statusTag.flight, Tone>,
};

/** Status tag: color plus text, never color alone (AGENTS). The text is passed in, translated by the caller. */
export function StatusTag({ tone, children, className }: { tone: Tone; children: string; className?: string }) {
  return (
    <span
      className={cn('inline-flex min-h-7 items-center rounded-tag px-2.5 text-sm font-semibold', className)}
      style={{ background: tone.bg, color: tone.fg }}
    >
      {children}
    </span>
  );
}
