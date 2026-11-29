import { fireEvent, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import AuthRequiredModal from './AuthRequiredModal';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

vi.mock('autocasting-ui-library-padimasso', () => ({
  Button: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  Separator: () => null,
}));

describe('AuthRequiredModal', () => {
  it('shows the message it is given', () => {
    const { container } = render(
      <AuthRequiredModal message="Publicá tu evento" onLogin={vi.fn()} onRegister={vi.fn()} />
    );

    expect(container.textContent).toContain('Publicá tu evento');
  });

  it('calls onLogin and onRegister from their buttons', () => {
    const onLogin = vi.fn();
    const onRegister = vi.fn();
    const { getByText } = render(<AuthRequiredModal message="msg" onLogin={onLogin} onRegister={onRegister} />);

    fireEvent.click(getByText('auth.login.submit'));
    fireEvent.click(getByText('auth.register.submit'));

    expect(onLogin).toHaveBeenCalledTimes(1);
    expect(onRegister).toHaveBeenCalledTimes(1);
  });
});
