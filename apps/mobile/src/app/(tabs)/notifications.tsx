import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function NotificationsScreen() {
  const { t } = useTranslation();
  return (
    <PlaceholderScreen
      title={t('placeholder.notifications.title')}
      task={t('placeholder.notifications.task')}
      items={t('placeholder.notifications.items', { returnObjects: true })}
    />
  );
}
