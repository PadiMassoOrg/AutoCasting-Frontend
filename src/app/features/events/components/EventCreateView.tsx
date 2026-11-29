import { DetailsView } from 'autocasting-ui-library-padimasso';
import { useTranslation } from 'react-i18next';

type Props = {
  open: boolean;
  onClose: () => void;
};

// Placeholder for the creation flow: the event form lands here in a later delivery.
export default function EventCreateView({ open, onClose }: Props) {
  const { t } = useTranslation(undefined, { useSuspense: false });

  if (!open) return null;

  return (
    <DetailsView
      open={open}
      onClose={onClose}
      headerLeft={<h2 className="text-2xl font-bold break-words">{t('events.create.title')}</h2>}
    >
      <p className="py-6 text-sm text-(--color-secondary-grey)">{t('events.create.coming_soon')}</p>
    </DetailsView>
  );
}
