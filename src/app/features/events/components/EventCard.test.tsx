import { fireEvent, render } from '@testing-library/react';
import type { KeyboardEventHandler, MouseEventHandler, ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { EventCardResponse } from '../types/events.types';
import EventCard from './EventCard';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

vi.mock('autocasting-ui-library-padimasso', () => ({
  Icon: () => null,
  SectionCard: ({
    children,
    onClick,
    onKeyDown,
  }: {
    children: ReactNode;
    onClick?: MouseEventHandler;
    onKeyDown?: KeyboardEventHandler;
  }) => (
    <section role="button" tabIndex={0} onClick={onClick} onKeyDown={onKeyDown}>
      {children}
    </section>
  ),
  Separator: () => null,
  TagChip: ({ label }: { label: string }) => <span>{label}</span>,
  ThumbnailImage: ({ src, alt }: { src?: string | null; alt?: string }) => <img src={src ?? undefined} alt={alt} />,
}));

const item = (overrides: Partial<EventCardResponse> = {}): EventCardResponse => ({
  id: 'event-1',
  slug: 'E-1A2B3C4D',
  name: 'Muestra de teatro',
  eventType: { id: 'et-theatre', stringCode: 'sitemetadata.event_type.theatre' },
  startDate: '2026-10-12',
  endDate: '2026-10-14',
  datesInfo: 'Lun-Mar 20:30hs',
  location: 'Teatro del Abasto, Buenos Aires',
  imageUrl: 'https://img/event.jpeg',
  ...overrides,
});

describe('EventCard', () => {
  it('has no edit button outside My events', () => {
    const { container } = render(<EventCard item={item()} onSelect={vi.fn()} />);

    expect(container.querySelector('button[aria-label="general.edit"]')).toBeNull();
  });

  it('edits the event without opening its details', () => {
    const onSelect = vi.fn();
    const onEdit = vi.fn();
    const { container } = render(<EventCard item={item()} onSelect={onSelect} onEdit={onEdit} />);

    fireEvent.click(container.querySelector('button[aria-label="general.edit"]') as HTMLButtonElement);

    expect(onEdit).toHaveBeenCalledWith(expect.objectContaining({ id: 'event-1' }));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('deletes the event without opening it', () => {
    const onSelect = vi.fn();
    const onDelete = vi.fn();
    const { container } = render(<EventCard item={item()} onSelect={onSelect} onEdit={vi.fn()} onDelete={onDelete} />);

    fireEvent.click(container.querySelector('button[aria-label="buttons.delete"]') as HTMLButtonElement);

    expect(onDelete).toHaveBeenCalledWith(expect.objectContaining({ id: 'event-1' }));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('has no delete button outside My events', () => {
    const { container } = render(<EventCard item={item()} onSelect={vi.fn()} />);

    expect(container.querySelector('button[aria-label="buttons.delete"]')).toBeNull();
  });

  it('shows name and dates info', () => {
    const { container } = render(<EventCard item={item()} onSelect={vi.fn()} />);

    expect(container.textContent).toContain('Muestra de teatro');
    expect(container.textContent).toContain('Lun-Mar 20:30hs');
  });

  it('shows the event type', () => {
    const { container } = render(<EventCard item={item()} onSelect={vi.fn()} />);

    expect(container.textContent).toContain('sitemetadata.event_type.theatre');
  });

  it('shows start and end dates', () => {
    const { container } = render(<EventCard item={item()} onSelect={vi.fn()} />);

    expect(container.textContent).toContain('12/10/2026 - 14/10/2026');
  });

  it('shows the location', () => {
    const { container } = render(<EventCard item={item()} onSelect={vi.fn()} />);

    expect(container.textContent).toContain('Teatro del Abasto, Buenos Aires');
  });

  it('shows the event image', () => {
    const { container } = render(<EventCard item={item()} onSelect={vi.fn()} />);

    expect(container.querySelector('img')?.getAttribute('src')).toBe('https://img/event.jpeg');
  });

  it('omits the dates info when missing', () => {
    const { container } = render(<EventCard item={item({ datesInfo: null })} onSelect={vi.fn()} />);

    expect(container.textContent).not.toContain('Lun-Mar 20:30hs');
    expect(container.textContent).toContain('Muestra de teatro');
  });

  it('calls onSelect with the event when clicked', () => {
    const onSelect = vi.fn();
    const { container } = render(<EventCard item={item()} onSelect={onSelect} />);

    fireEvent.click(container.querySelector('section')!);

    expect(onSelect).toHaveBeenCalledWith(item());
  });

  it.each(['Enter', ' '])('calls onSelect when "%s" is pressed', (key) => {
    const onSelect = vi.fn();
    const { container } = render(<EventCard item={item()} onSelect={onSelect} />);

    fireEvent.keyDown(container.querySelector('section')!, { key });

    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('ignores other keys', () => {
    const onSelect = vi.fn();
    const { container } = render(<EventCard item={item()} onSelect={onSelect} />);

    fireEvent.keyDown(container.querySelector('section')!, { key: 'a' });

    expect(onSelect).not.toHaveBeenCalled();
  });
});
