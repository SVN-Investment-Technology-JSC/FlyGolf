import type vi from '../../messages/vi.json';
import type { Locale } from './config';

// Khoá có kiểu: gõ sai khoá thì typecheck báo lỗi. messages/vi.json là nguồn chuẩn.
declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof vi;
  }
}
