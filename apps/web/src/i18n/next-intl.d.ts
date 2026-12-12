import type vi from '../../messages/vi.json';
import type { Locale } from './config';

// Typed keys: a mistyped key fails typecheck. messages/vi.json is the source of truth.
declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof vi;
  }
}
