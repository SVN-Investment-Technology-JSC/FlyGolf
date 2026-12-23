// API types for the Portal. Types that are in docs/api/openapi.yaml come from @flygolf/api-client.
import type { components } from '@flygolf/api-client';

type Schemas = components['schemas'];

export type CourseDetail = Schemas['CourseDetail'];
export type CourseSummary = Schemas['CourseSummary'];
export type OpeningHours = Schemas['OpeningHours'];
export type MaintenanceNotice = Schemas['MaintenanceNotice'];
export type AudienceConfig = Schemas['AudienceConfig'];
export type Audience = Schemas['Audience'];
export type DataSource = Schemas['DataSource'];
export type CourseOperatingStatus = Schemas['CourseOperatingStatus'];
export type PartnerVerificationStatus = Schemas['PartnerVerificationStatus'];
export type PartnerClaimDetail = Schemas['PartnerClaimDetail'];
export type PartnerCourseRequest = Schemas['PartnerCourseRequest'];
export type CourseRequestStatus = Schemas['CourseRequestStatus'];
export type FlightStatus = Schemas['FlightStatus'];
export type Paged<T> = { page: number; pageSize: number; total: number; items: T[] };

/**
 * A claim in `GET /partner-claims/mine`. `rejectReason` is requested from SE1 (ticket T15) and is optional
 * until the contract has it.
 */
export type PartnerClaim = Schemas['PartnerClaim'] & { rejectReason?: string | null };

// ---------------------------------------------------------------------------------------------------------
// TEMPORARY: `/partner/courses…` exists in apps/api (PR #27) but not yet in docs/api/openapi.yaml.
// These types mirror apps/api/src/courses/courses.service.ts. Replace them with @flygolf/api-client types
// once SE1 adds the endpoints to the contract (ticket sent 17/12), then delete this block.

/** `GET /partner/courses` item: a course the signed-in partner has an active permission for. */
export type PartnerCourse = {
  id: string;
  name: string;
  address: string;
  publishStatus: 'draft' | 'published' | 'hidden';
  operatingStatus: CourseOperatingStatus;
  statusUpdatedAt: string;
  statusSource: DataSource;
  statusNote: string | null;
  permissionRole: 'owner' | 'staff';
  grantedAt: string;
};

/** `PATCH /partner/courses/{courseId}/status` body. */
export type UpdateCourseStatusInput = { operatingStatus: CourseOperatingStatus; statusNote?: string | null };

/** `POST /partner/courses/{courseId}/notices` body. */
export type CreateNoticeInput = { title: string; message: string; startsAt: string; endsAt?: string | null };

/** `PUT /partner/courses/{courseId}/audience-configs/{audience}` body. Omitted text fields are saved as empty. */
export type AudienceConfigInput = {
  minPlayers: number;
  maxPlayers: number;
  eligibilityText: string | null;
  referencePricePerPersonVnd: number | null;
  cancellationPolicyText: string | null;
};

// TEMPORARY as well: from SE1 branch `feat/api-partner-course-info` (45d7c51), not merged yet.
// Replace with `Schemas['PartnerCourseContactUpdate']` and `Schemas['PartnerTimeWindowsUpdate']` after the merge.

/** `PATCH /partner/courses/{courseId}` body. Fields left out keep their value; null clears. */
export type ContactUpdateInput = { contactPhone?: string | null; contactEmail?: string | null };

/** `PUT /partner/courses/{courseId}/time-windows` body. Replaces both lists. */
export type TimeWindowsInput = { openingHours: OpeningHours[]; intakeWindows: OpeningHours[] };
