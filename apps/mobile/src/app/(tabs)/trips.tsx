import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function TripsScreen() {
  const { t } = useTranslation();
  return (
    <PlaceholderScreen
      title={t('placeholder.trips.title')}
      task={t('placeholder.trips.task')}
      items={t('placeholder.trips.items', { returnObjects: true })}
    />
  );
}
