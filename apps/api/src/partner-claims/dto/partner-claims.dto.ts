export type PartnerVerificationStatus = 'pending' | 'verified' | 'rejected';

export const PARTNER_VERIFICATION_STATUSES: readonly PartnerVerificationStatus[] = [
  'pending',
  'verified',
  'rejected',
];

export type PartnerClaimAllowedAction = 'verify' | 'reject';

export interface UserBriefDto {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface PartnerClaimApplicantDto {
  id: string;
  displayName: string;
  phone: string;
  email: string | null;
}

export interface PartnerClaimCourseDto {
  id: string;
  name: string;
  area: {
    id: string;
    name: string;
    city: string;
  };
  contactPhone: string | null;
  partnerCount: number;
}

export interface PartnerClaimDto {
  id: string;
  status: PartnerVerificationStatus;
  applicant: PartnerClaimApplicantDto;
  course: PartnerClaimCourseDto;
  positionAtCourse: string;
  message: string | null;
  rejectReason: string | null;
  createdAt: string;
  decidedAt: string | null;
  decidedBy: UserBriefDto | null;
}

export interface AuditEntryDto {
  at: string;
  actor: UserBriefDto | null;
  action: string;
  note: string | null;
}

export interface PartnerClaimDetailDto extends PartnerClaimDto {
  verificationNote: string | null;
  auditLog: AuditEntryDto[];
  allowedActions: PartnerClaimAllowedAction[];
}

export interface CreatePartnerClaimInput {
  courseId?: unknown;
  positionAtCourse?: unknown;
  message?: unknown;
}

export interface VerifyPartnerClaimInput {
  verificationNote?: unknown;
}

export interface RejectPartnerClaimInput {
  reason?: unknown;
}
