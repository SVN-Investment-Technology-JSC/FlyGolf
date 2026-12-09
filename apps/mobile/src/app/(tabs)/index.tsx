import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function ExploreScreen() {
  const { t } = useTranslation();
  return (
    <PlaceholderScreen
      title={t('placeholder.explore.title')}
      task={t('placeholder.explore.task')}
      items={t('placeholder.explore.items', { returnObjects: true })}
    />
  );
}
