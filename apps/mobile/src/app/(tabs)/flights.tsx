import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function FlightsScreen() {
  const { t } = useTranslation();
  return (
    <PlaceholderScreen
      title={t('placeholder.flights.title')}
      task={t('placeholder.flights.task')}
      items={t('placeholder.flights.items', { returnObjects: true })}
    />
  );
}
