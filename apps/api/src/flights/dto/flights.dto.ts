import type { AreaDto, Audience } from '../../courses/dto/courses.dto';

export type FlightStatus = 'draft' | 'recruiting' | 'ready' | 'confirmed' | 'completed' | 'cancelled';
export type MemberStatus = 'requested' | 'accepted' | 'declined' | 'withdrawn' | 'attended' | 'no_show';
export type FlightViewerRole = 'host' | 'member' | 'requested' | 'none';
export type CourseRequestStatus = 'pending' | 'confirmed' | 'rejected' | 'change_requested' | 'cancelled';

export type FlightAction =
  | 'request_join'
  | 'cancel_join_request'
  | 'withdraw'
  | 'accept_member'
  | 'decline_member'
  | 'edit'
  | 'close_recruitment'
  | 'reopen_recruitment'
  | 'send_course_request'
  | 'respond_course_proposal'
  | 'reconfirm_schedule'
  | 'record_attendance'
  | 'cancel_flight';

export type TripTab = 'upcoming' | 'played' | 'cancelled';
export type TripNeedsAction = 'course_change_proposed' | 'reconfirm_change' | 'record_attendance';

export interface UserBriefDto {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface CourseBriefDto {
  id: string;
  name: string;
  area: AreaDto;
}

export interface FlightPurposeItemDto {
  code: string;
  label: string;
  sortOrder: number;
}

export interface FlightRulesDto {
  minLeadTimeHours: number;
  defaultRecruitDeadlineHoursBefore: number;
}

export interface FlightSummaryDto {
  id: string;
  course: CourseBriefDto;
  teeTime: string;
  audience: Audience;
  capacity: number;
  minPlayers: number;
  companionsCount: number;
  acceptedCount: number;
  openSlots: number;
  status: FlightStatus;
  belowMinimum: boolean;
  recruitDeadline: string;
  host: UserBriefDto;
  courseRequestStatus: CourseRequestStatus | null;
  viewerRole: FlightViewerRole;
}

export interface FlightMemberDto {
  id: string;
  user: UserBriefDto;
  handicap: number | null;
  status: MemberStatus;
  isHost: boolean;
  requestedAt: string;
  message: string | null;
  phone: string | null;
  phoneHiddenReason: 'not_member' | 'not_consented' | null;
  needsReconfirm: boolean;
}

export interface CourseRequestBriefDto {
  id: string;
  status: CourseRequestStatus;
  requestedTeeTime: string;
  proposedTeeTime: string | null;
  playerCount: number;
  partnerNote: string | null;
  respondedAt: string | null;
  confirmedVia: 'partner' | 'admin_external' | null;
}

export interface FlightViewerDto {
  role: FlightViewerRole;
  memberId: string | null;
  memberStatus: MemberStatus | null;
  needsReconfirm: boolean;
}

export interface TripFlightDto extends FlightSummaryDto {
  cancelReason: string | null;
  attendanceRecordedBy: UserBriefDto | null;
  attendanceRecordedAt: string | null;
}

export interface TripDto {
  flight: TripFlightDto;
  myRole: 'host' | 'member';
  myMemberStatus: MemberStatus;
  needsAction: TripNeedsAction | null;
}

export interface FlightDetailDto extends FlightSummaryDto {
  purpose: string;
  description: string | null;
  rowVersion: number;
  scheduleVersion: number;
  members: FlightMemberDto[];
  pendingRequestCount: number;
  courseRequest: CourseRequestBriefDto | null;
  cancelReason: string | null;
  cancelledAt: string | null;
  viewer: FlightViewerDto;
  allowedActions: FlightAction[];
  attendanceRecordedBy: UserBriefDto | null;
  attendanceRecordedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
