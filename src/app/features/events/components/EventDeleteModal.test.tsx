import { act, fireEvent, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import EventDeleteModal from './EventDeleteModal';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('autocasting-ui-library-padimasso', () => ({
  Button: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <button onClick={onClick}>{children}</button>
  ),
  usePendingAction: () => ({ isPending: false, execute: (action: () => void | Promise<void>) => action() }),
}));

describe('EventDeleteModal', () => {
  it('names the event being deleted', () => {
    const { container } = render(
      <EventDeleteModal eventName="Muestra de teatro" onConfirm={vi.fn()} onCancel={vi.fn()} />
    );

    expect(container.textContent).toContain('Muestra de teatro');
  });

  it('confirms or cancels', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const { getByText } = render(<EventDeleteModal eventName="Muestra" onConfirm={onConfirm} onCancel={onCancel} />);

    await act(async () => {
      fireEvent.click(getByText('buttons.delete'));
    });
    fireEvent.click(getByText('buttons.cancel'));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
