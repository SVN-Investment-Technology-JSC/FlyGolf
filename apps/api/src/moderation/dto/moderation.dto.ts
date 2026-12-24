export type ReportTargetType = 'user' | 'flight';
export type ReportStatus = 'open' | 'handled' | 'dismissed';

export interface BlockUserInput {
  userId?: unknown;
}

export interface BlockedUserDto {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  createdAt: string;
}

export interface CreateReportInput {
  targetType?: unknown;
  targetId?: unknown;
  reason?: unknown;
}

export interface ReportSummaryDto {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  status: ReportStatus;
  createdAt: string;
}

export interface UserBriefDto {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface AdminReportDto {
  id: string;
  reporter: UserBriefDto;
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  status: ReportStatus;
  handledBy: UserBriefDto | null;
  handledAt: string | null;
  createdAt: string;
}

export interface HandleReportInput {
  status?: unknown;
  blockUser?: unknown;
  note?: unknown;
}
