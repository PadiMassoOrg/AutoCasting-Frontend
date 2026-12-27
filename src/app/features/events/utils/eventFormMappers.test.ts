import { describe, expect, it } from 'vitest';
import type { EventDetailsResponse, EventFormValues } from '../types/events.types';
import { ownEventPhotoUrl, toEventFormValues, toEventUpsertRequest } from './eventFormMappers';

const PLACEHOLDER = 'https://cdn/autocasting/events/stage.webp';
const eventTypeOptions = [
  { id: 'et-theatre', stringCode: 'sitemetadata.event_type.theatre', placeholderImageUrl: PLACEHOLDER },
];

const details = (overrides: Partial<EventDetailsResponse> = {}): EventDetailsResponse => ({
  id: 'event-1',
  slug: 'E-1A2B3C4D',
  name: 'La Casa de Bernarda Alba',
  eventType: { id: 'et-theatre', stringCode: 'sitemetadata.event_type.theatre' },
  entryAccess: { id: 'ea-online', stringCode: 'sitemetadata.entry_access.online' },
  ticketUrl: null,
  reservationPhone: '+54 11 5555 0101',
  startDate: '2026-12-20',
  endDate: '2026-12-30',
  datesInfo: null,
  location: 'Teatro San Martín, CABA',
  imageUrl: PLACEHOLDER,
  description: null,
  ...overrides,
});

const values = (overrides: Partial<EventFormValues> = {}): EventFormValues => ({
  ...toEventFormValues(details(), null),
  ...overrides,
});

describe('toEventFormValues', () => {
  it('starts an empty form with the default entry access', () => {
    expect(toEventFormValues(null, 'ea-free')).toMatchObject({
      name: '',
      entryAccessId: 'ea-free',
      reservationChannel: 'web',
    });
  });

  it('fills the form from the event, picking the phone channel when it has a phone', () => {
    expect(toEventFormValues(details(), 'ea-free')).toMatchObject({
      name: 'La Casa de Bernarda Alba',
      eventTypeId: 'et-theatre',
      entryAccessId: 'ea-online',
      reservationChannel: 'phone',
      reservationPhone: '+54 11 5555 0101',
      ticketUrl: '',
      datesInfo: '',
    });
  });
});

describe('toEventUpsertRequest', () => {
  it('sends only the phone for a reservation by phone', () => {
    const request = toEventUpsertRequest(values({ ticketUrl: 'https://old.example.com' }), {
      entryAccessCode: 'sitemetadata.entry_access.online',
      imageUrl: null,
    });

    expect(request.reservationPhone).toBe('+54 11 5555 0101');
    expect(request.ticketUrl).toBeNull();
  });

  it('sends only the normalized link for a reservation by web', () => {
    const request = toEventUpsertRequest(values({ reservationChannel: 'web', ticketUrl: 'tickets.example.com/1' }), {
      entryAccessCode: 'sitemetadata.entry_access.free_with_reservation',
      imageUrl: null,
    });

    expect(request.ticketUrl).toBe('https://tickets.example.com/1');
    expect(request.reservationPhone).toBeNull();
  });

  it('sends no contact for access without a reservation', () => {
    const request = toEventUpsertRequest(values(), {
      entryAccessCode: 'sitemetadata.entry_access.pay_at_door',
      imageUrl: null,
    });

    expect(request.ticketUrl).toBeNull();
    expect(request.reservationPhone).toBeNull();
  });

  it('sends empty optional texts as null and keeps the given photo', () => {
    const request = toEventUpsertRequest(values({ datesInfo: '', description: '' }), {
      entryAccessCode: 'sitemetadata.entry_access.free',
      imageUrl: 'https://cdn/events/user-1/1.webp',
    });

    expect(request.datesInfo).toBeNull();
    expect(request.description).toBeNull();
    expect(request.imageUrl).toBe('https://cdn/events/user-1/1.webp');
  });
});

describe('ownEventPhotoUrl', () => {
  it('treats a type placeholder as no photo', () => {
    expect(ownEventPhotoUrl(PLACEHOLDER, eventTypeOptions)).toBeNull();
  });

  it('keeps a photo uploaded by the user', () => {
    expect(ownEventPhotoUrl('https://cdn/events/user-1/1.webp', eventTypeOptions)).toBe(
      'https://cdn/events/user-1/1.webp'
    );
  });
});
