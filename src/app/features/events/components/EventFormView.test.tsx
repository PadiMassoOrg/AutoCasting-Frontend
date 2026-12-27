import { act, fireEvent, render, waitFor } from '@testing-library/react';
import type { ChangeEventHandler, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { EventDetailsResponse } from '../types/events.types';
import EventFormView from './EventFormView';

type FieldProps = { id: string; label?: string; value: string; onChange: ChangeEventHandler; error?: string };

vi.mock('autocasting-ui-library-padimasso', () => ({
  Button: ({ children, ...props }: { children: ReactNode }) => <button {...props}>{children}</button>,
  DetailsView: ({
    open,
    headerLeft,
    bottomBar,
    children,
  }: {
    open: boolean;
    headerLeft: ReactNode;
    bottomBar?: ReactNode;
    children?: ReactNode;
  }) =>
    open ? (
      <div>
        <header>{headerLeft}</header>
        <main>{children}</main>
        <footer>{bottomBar}</footer>
      </div>
    ) : null,
  FormInputField: ({ id, label, value, onChange, error }: FieldProps) => (
    <label>
      {label}
      <input id={id} value={value} onChange={onChange} />
      {error}
    </label>
  ),
  FormSelectField: ({ id, value, onChange }: FieldProps) => <select id={id} value={value} onChange={onChange} />,
  Label: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  RadioGroupField: ({
    name,
    options,
    onValueChange,
  }: {
    name: string;
    options: { value: string; label: string }[];
    onValueChange: (value: string) => void;
  }) => (
    <div data-name={name}>
      {options.map((option) => (
        <button key={option.value} type="button" onClick={() => onValueChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  ),
  RangeCalendar: () => null,
  TextareaField: ({ id, value, onChange }: FieldProps) => <textarea id={id} value={value} onChange={onChange} />,
  UploadTile: ({ value, renderEmpty }: { value?: string; renderEmpty?: () => ReactNode }) =>
    value ? <img data-testid="photo" src={value} /> : <div data-testid="empty-photo">{renderEmpty?.()}</div>,
  parseLocalISODate: (iso?: string | null) => (iso ? new Date(`${iso}T00:00:00`) : undefined),
  toLocalISO: () => '2026-12-24',
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'es' } }),
}));

const mockShowToast = vi.fn();
vi.mock('../../../context/ToastContext', () => ({ useToast: () => ({ showToast: mockShowToast }) }));
vi.mock('../../../shared/hooks/useDetailsLoadError', () => ({ useDetailsLoadError: () => false }));
vi.mock('../../auth/hooks/useMeData', () => ({ useMeData: () => ({ data: { id: 'user-1' } }) }));
vi.mock('../../../integrations/supabase/media/hooks/useEventPhotoUpload', () => ({
  useEventPhotoUpload: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock('../../../integrations/supabase/media/lib/profile-media', () => ({ removeByPublicUrl: vi.fn() }));

const FREE_ID = '11111111-1111-4111-8111-111111111111';
const RESERVATION_ID = '22222222-2222-4222-8222-222222222222';
const TYPE_ID = '55555555-5555-4555-8555-555555555555';
const PLACEHOLDER = 'https://cdn/autocasting/events/stage.webp';

const metadata = {
  eventTypeOptions: [{ id: TYPE_ID, stringCode: 'sitemetadata.event_type.theatre', placeholderImageUrl: PLACEHOLDER }],
  entryAccessOptions: [
    { id: FREE_ID, stringCode: 'sitemetadata.entry_access.free' },
    { id: RESERVATION_ID, stringCode: 'sitemetadata.entry_access.free_with_reservation' },
  ],
};
vi.mock('../../sitemetadata/hooks/useCachedSiteMetadata', () => ({
  useCachedSiteMetadataSlice: (key: keyof typeof metadata) => metadata[key],
  useCachedSiteMetadataOption: () => [{ value: TYPE_ID, label: 'sitemetadata.event_type.theatre' }],
}));

const mockUseEventDetails = vi.fn();
vi.mock('../hooks/useEventDetails', () => ({ useEventDetails: (slug?: string | null) => mockUseEventDetails(slug) }));

const mockMutate = vi.fn();
vi.mock('../hooks/useUpsertEventMutation', () => ({
  useUpsertEventMutation: () => ({ mutate: mockMutate, isPending: false }),
}));

const event: EventDetailsResponse = {
  id: 'event-1',
  slug: 'E-1A2B3C4D',
  name: 'La Casa de Bernarda Alba',
  eventType: { id: TYPE_ID, stringCode: 'sitemetadata.event_type.theatre' },
  entryAccess: { id: RESERVATION_ID, stringCode: 'sitemetadata.entry_access.free_with_reservation' },
  ticketUrl: 'https://reserva.example.com',
  reservationPhone: null,
  startDate: '2026-12-20',
  endDate: '2026-12-30',
  datesInfo: null,
  location: 'Teatro San Martín, CABA',
  imageUrl: PLACEHOLDER,
  description: null,
};

describe('EventFormView', () => {
  beforeEach(() => {
    mockUseEventDetails.mockReset();
    mockUseEventDetails.mockReturnValue({ data: undefined, error: null, isLoading: false });
    mockMutate.mockReset();
    mockShowToast.mockReset();
  });

  it('asks for no reservation contact on a free event', () => {
    const { container } = render(<EventFormView open onClose={vi.fn()} />);

    expect(container.textContent).toContain('events.form.create_title');
    expect(container.querySelector('#event-ticket-url')).toBeNull();
    expect(container.querySelector('#event-reservation-phone')).toBeNull();
  });

  it('asks for the link or the phone once the access needs a reservation', () => {
    const { container, getByText } = render(<EventFormView open onClose={vi.fn()} />);

    fireEvent.click(getByText('sitemetadata.entry_access.free_with_reservation'));
    expect(container.querySelector('#event-ticket-url')).toBeTruthy();

    fireEvent.click(getByText('events.form.channel_phone'));
    expect(container.querySelector('#event-ticket-url')).toBeNull();
    expect(container.querySelector('#event-reservation-phone')).toBeTruthy();
  });

  it('never shows the type placeholder while creating', () => {
    const { getByTestId, container } = render(<EventFormView open onClose={vi.fn()} />);
    fireEvent.change(container.querySelector('#event-type') as HTMLSelectElement, { target: { value: TYPE_ID } });

    expect(getByTestId('empty-photo')).toBeTruthy();
    expect(container.innerHTML).not.toContain(PLACEHOLDER);
  });

  it('shows the saved image when editing, placeholder included', () => {
    mockUseEventDetails.mockReturnValue({ data: event, error: null, isLoading: false });
    const { getByTestId, container } = render(<EventFormView open onClose={vi.fn()} slug={event.slug} />);

    expect(container.textContent).toContain('events.form.edit_title');
    expect(getByTestId('photo').getAttribute('src')).toBe(PLACEHOLDER);
  });

  it('saves the edited event by id, keeping the placeholder as no photo', async () => {
    mockUseEventDetails.mockReturnValue({ data: event, error: null, isLoading: false });
    const { container } = render(<EventFormView open onClose={vi.fn()} slug={event.slug} />);

    await act(async () => {
      fireEvent.submit(container.querySelector('form') as HTMLFormElement);
    });

    await waitFor(() => expect(mockMutate).toHaveBeenCalledTimes(1));
    expect(mockMutate.mock.calls[0][0]).toEqual({
      id: 'event-1',
      request: expect.objectContaining({
        name: 'La Casa de Bernarda Alba',
        entryAccessId: RESERVATION_ID,
        ticketUrl: 'https://reserva.example.com',
        reservationPhone: null,
        imageUrl: null,
      }),
    });
  });
});
