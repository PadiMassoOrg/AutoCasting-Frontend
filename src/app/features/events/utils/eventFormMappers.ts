import { normalizeExternalUrl } from '../../../shared/utils/formatUtils';
import type { EventTypeOption } from '../../sitemetadata/types/sitemetadata.types';
import type { EventDetailsResponse, EventFormValues, EventUpsertRequest } from '../types/events.types';
import { hasReservationContact } from './eventReservationAction';

export const toEventFormValues = (
  event: EventDetailsResponse | null | undefined,
  defaultEntryAccessId: string | null
): EventFormValues => ({
  name: event?.name ?? '',
  eventTypeId: event?.eventType.id ?? '',
  entryAccessId: event?.entryAccess.id ?? defaultEntryAccessId ?? '',
  reservationChannel: event?.reservationPhone ? 'phone' : 'web',
  ticketUrl: event?.ticketUrl ?? '',
  reservationPhone: event?.reservationPhone ?? '',
  startDate: event?.startDate ?? '',
  endDate: event?.endDate ?? '',
  datesInfo: event?.datesInfo ?? '',
  location: event?.location ?? '',
  description: event?.description ?? '',
});

// Only the contact of the selected channel is sent, and none for access without a reservation.
export const toEventUpsertRequest = (
  values: EventFormValues,
  { entryAccessCode, imageUrl }: { entryAccessCode: string | null; imageUrl: string | null }
): EventUpsertRequest => {
  const withContact = hasReservationContact(entryAccessCode);

  return {
    name: values.name,
    eventTypeId: values.eventTypeId,
    entryAccessId: values.entryAccessId,
    ticketUrl: withContact && values.reservationChannel === 'web' ? normalizeExternalUrl(values.ticketUrl) : null,
    reservationPhone: withContact && values.reservationChannel === 'phone' ? values.reservationPhone : null,
    startDate: values.startDate,
    endDate: values.endDate,
    datesInfo: values.datesInfo || null,
    location: values.location,
    imageUrl,
    description: values.description || null,
  };
};

// A placeholder is never the user's own photo: the form shows the selected type's one instead.
export const ownEventPhotoUrl = (imageUrl: string | null | undefined, eventTypeOptions: EventTypeOption[]) =>
  imageUrl && !eventTypeOptions.some((option) => option.placeholderImageUrl === imageUrl) ? imageUrl : null;
