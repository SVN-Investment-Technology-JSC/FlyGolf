export type CourseOperatingStatus = 'active' | 'limited' | 'closed';
export type DataSource = 'partner' | 'admin' | 'directory' | 'platform_default';
export type Audience = 'single_join' | 'full_group' | 'team';

export const OPERATING_STATUSES: readonly CourseOperatingStatus[] = ['active', 'limited', 'closed'];
export const MVP_AUDIENCES: readonly Audience[] = ['single_join', 'full_group'];
export const ALL_AUDIENCES: readonly Audience[] = ['single_join', 'full_group', 'team'];

export interface AreaDto {
  id: string;
  name: string;
  city: string;
}

export interface CourseSummaryDto {
  id: string;
  name: string;
  area: AreaDto;
  address: string;
  holes: number;
  coverPhotoUrl: string | null;
  operatingStatus: CourseOperatingStatus;
  statusUpdatedAt: string;
  maintenanceActive: boolean;
  partnerVerified: boolean;
  priceFromVnd: number | null;
  priceUpdatedAt: string | null;
  priceSource: DataSource | null;
}

export interface OpeningHoursDto {
  weekdays: number[];
  opensAt: string;
  closesAt: string;
}

export interface MaintenanceNoticeDto {
  id: string;
  title: string;
  message: string;
  startsAt: string;
  endsAt: string | null;
}

export interface AudienceConfigDto {
  audience: Audience;
  minPlayers: number;
  maxPlayers: number;
  eligibilityText: string | null;
  referencePricePerPersonVnd: number | null;
  cancellationPolicyText: string | null;
  updatedAt: string;
  source: DataSource;
}

export interface CourseDetailDto extends CourseSummaryDto {
  photos: string[];
  latitude: number;
  longitude: number;
  contactPhone: string | null;
  openingHours: OpeningHoursDto[];
  intakeWindows: OpeningHoursDto[];
  statusSource: DataSource;
  statusNote: string | null;
  maintenanceNotices: MaintenanceNoticeDto[];
  audienceConfigs: AudienceConfigDto[];
}
