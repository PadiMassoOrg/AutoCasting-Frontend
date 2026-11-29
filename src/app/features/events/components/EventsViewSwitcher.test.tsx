import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import EventsViewSwitcher from './EventsViewSwitcher';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

describe('EventsViewSwitcher', () => {
  it('marks only the active mode as selected', () => {
    const { getAllByRole } = render(<EventsViewSwitcher value="mine" onChange={() => {}} />);

    const [catalog, mine] = getAllByRole('tab');
    expect(catalog.textContent).toContain('events.page.view.catalog');
    expect(catalog.getAttribute('aria-selected')).toBe('false');
    expect(mine.textContent).toContain('events.page.view.mine');
    expect(mine.getAttribute('aria-selected')).toBe('true');
  });

  it('does not report a click on the active mode', () => {
    const onChange = vi.fn();
    const { getAllByRole } = render(<EventsViewSwitcher value="catalog" onChange={onChange} />);

    fireEvent.click(getAllByRole('tab')[0]);

    expect(onChange).not.toHaveBeenCalled();
  });

  it('reports the clicked mode', () => {
    const onChange = vi.fn();
    const { getAllByRole } = render(<EventsViewSwitcher value="catalog" onChange={onChange} />);

    fireEvent.click(getAllByRole('tab')[1]);

    expect(onChange).toHaveBeenCalledWith('mine');
  });
});
