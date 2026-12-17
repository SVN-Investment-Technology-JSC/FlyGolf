// Pure helpers for the claim page (T15.S1, S2): client-side validation, error mapping and list grouping.
import type { PartnerClaim } from '@/lib/api/types';

/** Limits from `POST /partner-claims` in docs/api/openapi.yaml. */
export const POSITION_MAX = 120;
export const MESSAGE_MAX = 500;

export type ClaimInput = { courseId: string | null; positionAtCourse: string; message: string };

/** Translation key under `portal.claim.form.errors`, or `tooLong` for `portal.form.tooLong`. */
export type ClaimFieldError = 'courseRequired' | 'positionRequired' | 'tooLong';
export type ClaimFieldErrors = Partial<Record<'courseId' | 'positionAtCourse' | 'message', ClaimFieldError>>;

/** Checks the form before calling the API. An empty object means the form can be sent. */
export function validateClaim(input: ClaimInput): ClaimFieldErrors {
  const errors: ClaimFieldErrors = {};
  if (!input.courseId) errors.courseId = 'courseRequired';
  const position = input.positionAtCourse.trim();
  if (position === '') errors.positionAtCourse = 'positionRequired';
  else if (position.length > POSITION_MAX) errors.positionAtCourse = 'tooLong';
  if (input.message.trim().length > MESSAGE_MAX) errors.message = 'tooLong';
  return errors;
}

/** Request body: trimmed text, empty message sent as `null`. Call only after `validateClaim` passed. */
export function toClaimBody(input: ClaimInput): { courseId: string; positionAtCourse: string; message: string | null } {
  const message = input.message.trim();
  return { courseId: input.courseId ?? '', positionAtCourse: input.positionAtCourse.trim(), message: message || null };
}

/**
 * Claim-specific message for an API error (key under `portal.claim.form.errors`), so the user does not see
 * the generic or Flight texts. `null` means: fall back to the shared error translation.
 */
export function claimSubmitError(
  status: number,
  code: string | undefined,
): 'alreadyPending' | 'alreadyManaging' | 'courseGone' | null {
  if (status === 409 && code === 'ALREADY_REQUESTED') return 'alreadyPending';
  if (status === 409 && code === 'INVALID_STATE') return 'alreadyManaging';
  if (status === 404) return 'courseGone';
  return null;
}

/** Newest first. */
export function sortClaims(claims: readonly PartnerClaim[]): PartnerClaim[] {
  return [...claims].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

/** Which blocks the page shows above the list. */
export function claimSummary(claims: readonly PartnerClaim[]): { hasPending: boolean; hasVerified: boolean } {
  return {
    hasPending: claims.some((c) => c.status === 'pending'),
    hasVerified: claims.some((c) => c.status === 'verified'),
  };
}

/**
 * A rejected claim can be sent again for the same course unless another claim for it is still pending
 * or already verified (one pending claim per user and course, docs/api).
 */
export function canClaimAgain(claims: readonly PartnerClaim[], claim: PartnerClaim): boolean {
  if (claim.status !== 'rejected') return false;
  return !claims.some((c) => c.course.id === claim.course.id && (c.status === 'pending' || c.status === 'verified'));
}
