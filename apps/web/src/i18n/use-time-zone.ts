import { useTimeZone } from 'next-intl';

import { DEFAULT_TIME_ZONE } from './time-zone';

/** The viewer's time zone for formatting (server or client); next-intl types it as optional. */
export function useViewerTimeZone(): string {
  return useTimeZone() ?? DEFAULT_TIME_ZONE;
}
