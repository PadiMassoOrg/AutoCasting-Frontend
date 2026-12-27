import { Button, usePendingAction } from 'autocasting-ui-library-padimasso';
import { useTranslation } from 'react-i18next';

type Props = {
  eventName: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
};

export default function EventDeleteModal({ eventName, onConfirm, onCancel }: Props) {
  const { t } = useTranslation();
  const { isPending, execute } = usePendingAction();

  return (
    <article className="flex flex-col gap-5">
      <p className="text-base">
        {t('general.delete_confirm')}: <strong>{eventName}</strong>
      </p>
      <div className="flex gap-2 justify-end">
        <Button variant="outline" onClick={onCancel}>
          {t('buttons.cancel')}
        </Button>
        <Button variant="primary" onClick={() => execute(onConfirm)} loading={isPending}>
          {t('buttons.delete')}
        </Button>
      </div>
    </article>
  );
}
