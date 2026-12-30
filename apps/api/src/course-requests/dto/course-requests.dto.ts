import type { Audience } from '../../courses/dto/courses.dto';
import type { CourseRequestStatus, FlightStatus } from '../../flights/dto/flights.dto';

export const COURSE_REQUEST_STATUSES: readonly CourseRequestStatus[] = [
  'pending',
  'confirmed',
  'rejected',
  'change_requested',
  'cancelled',
];

export interface SendCourseRequestInput {
  hostPhoneConsent?: unknown;
  note?: unknown;
  slots?: unknown;
}

export interface RejectCourseRequestInput {
  reason?: unknown;
}

export interface ProposeCourseTimeInput {
  proposedTeeTime?: unknown;
  partnerNote?: unknown;
}

export interface RevokeCourseRequestInput {
  reason?: unknown;
}

export interface AdminExternalConfirmInput {
  note?: unknown;
}

export interface PartnerCourseRequestDto {
  id: string;
  status: CourseRequestStatus;
  course: {
    id: string;
    name: string;
    area: {
      id: string;
      name: string;
      city: string;
    };
  };
  flight: {
    id: string;
    audience: Audience;
    capacity: number;
    minPlayers: number;
    acceptedCount: number;
    status: FlightStatus;
  };
  host: {
    id: string;
    displayName: string;
    avatarUrl: string | null;
    phone: string | null;
  };
  requestedTeeTime: string;
  proposedTeeTime: string | null;
  playerCount: number;
  note: string | null;
  partnerNote: string | null;
  rejectReason: string | null;
  confirmedVia: 'partner' | 'admin_external' | null;
  createdAt: string;
  respondedAt: string | null;
  respondedBy: {
    id: string;
    displayName: string;
    avatarUrl: string | null;
  } | null;
}
