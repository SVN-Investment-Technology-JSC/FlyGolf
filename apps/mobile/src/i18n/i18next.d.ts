import 'i18next';

import type vi from './locales/vi.json';

// Khoá có kiểu: gõ sai `t('auth.login.titel')` thì typecheck báo lỗi. vi.json là nguồn chuẩn.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof vi };
  }
}
