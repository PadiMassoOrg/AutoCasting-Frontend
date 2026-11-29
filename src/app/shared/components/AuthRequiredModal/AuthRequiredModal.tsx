import { Button, Separator } from 'autocasting-ui-library-padimasso';
import { useTranslation } from 'react-i18next';

type Props = {
  message: string;
  onLogin: () => void;
  onRegister: () => void;
};

// Shown when a logged-out user triggers an action that needs an account (apply to a casting, publish an event).
export default function AuthRequiredModal({ message, onLogin, onRegister }: Props) {
  const { t } = useTranslation();

  return (
    <article className="flex flex-col gap-4">
      <p className="text-base text-[var(--color-secondary-gray)]">{message}</p>

      <Separator className="opacity-20 my-2" />

      <div className="flex flex-row items-center gap-2">
        <Button variant="primaryOutline" onClick={onLogin}>
          {t('auth.login.submit')}
        </Button>
        <Button onClick={onRegister}>{t('auth.register.submit')}</Button>
      </div>
    </article>
  );
}
