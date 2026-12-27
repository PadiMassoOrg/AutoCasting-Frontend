import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import type { EventFormValues } from '../types/events.types';
import { getEventFormSchema } from './eventFormSchema';

const t = ((key: string) => key) as unknown as TFunction;

const FREE_ID = '11111111-1111-4111-8111-111111111111';
const RESERVATION_ID = '22222222-2222-4222-8222-222222222222';
const ONLINE_ID = '33333333-3333-4333-8333-333333333333';
const DOOR_ID = '44444444-4444-4444-8444-444444444444';
const TYPE_ID = '55555555-5555-4555-8555-555555555555';

const entryAccessOptions = [
  { id: FREE_ID, stringCode: 'sitemetadata.entry_access.free' },
  { id: RESERVATION_ID, stringCode: 'sitemetadata.entry_access.free_with_reservation' },
  { id: DOOR_ID, stringCode: 'sitemetadata.entry_access.pay_at_door' },
  { id: ONLINE_ID, stringCode: 'sitemetadata.entry_access.online' },
];

const TODAY = '2026-12-24';
const schema = getEventFormSchema(t, entryAccessOptions, TODAY);

const valid = (overrides: Partial<EventFormValues> = {}): EventFormValues => ({
  name: 'La Casa de Bernarda Alba',
  eventTypeId: TYPE_ID,
  entryAccessId: FREE_ID,
  reservationChannel: 'web',
  ticketUrl: '',
  reservationPhone: '',
  startDate: '2026-12-20',
  endDate: '2026-12-30',
  datesInfo: '',
  location: 'Teatro San Martín, CABA',
  description: '',
  ...overrides,
});

const issuesFor = (values: EventFormValues, path: keyof EventFormValues) => {
  const result = schema.safeParse(values);
  if (result.success) return [];
  return result.error.issues.filter((issue) => issue.path[0] === path).map((issue) => issue.message);
};

describe('getEventFormSchema', () => {
  it('accepts a free event with the required fields only', () => {
    expect(schema.safeParse(valid()).success).toBe(true);
  });

  it('requires the name', () => {
    expect(issuesFor(valid({ name: '  ' }), 'name')).toEqual(['validation.required']);
  });

  it('limits the name to 120 characters', () => {
    expect(issuesFor(valid({ name: 'a'.repeat(121) }), 'name')).toEqual(['validation.max_char']);
  });

  it('requires the event type', () => {
    expect(issuesFor(valid({ eventTypeId: '' }), 'eventTypeId')).toContain('validation.required');
  });

  it('requires the location', () => {
    expect(issuesFor(valid({ location: '' }), 'location')).toEqual(['validation.required']);
  });

  it('limits the dates info to 500 characters', () => {
    expect(issuesFor(valid({ datesInfo: 'a'.repeat(501) }), 'datesInfo')).toEqual(['validation.max_char']);
  });

  it('requires both dates', () => {
    expect(issuesFor(valid({ startDate: '' }), 'startDate')).toEqual(['validation.required']);
    expect(issuesFor(valid({ endDate: '' }), 'endDate')).toEqual(['validation.required']);
  });

  it('rejects an end date before the start date', () => {
    expect(issuesFor(valid({ startDate: '2026-12-28', endDate: '2026-12-26' }), 'endDate')).toEqual([
      'validation.event_date_range_invalid',
    ]);
  });

  it('rejects an end date before today', () => {
    expect(issuesFor(valid({ startDate: '2026-12-01', endDate: '2026-12-23' }), 'endDate')).toEqual([
      'validation.event_end_date_past',
    ]);
  });

  it('accepts a start date in the past for a running event', () => {
    expect(schema.safeParse(valid({ startDate: '2026-01-01', endDate: TODAY })).success).toBe(true);
  });

  it('requires the link for a reservation by web', () => {
    expect(issuesFor(valid({ entryAccessId: RESERVATION_ID }), 'ticketUrl')).toEqual(['validation.required']);
  });

  it('rejects a link that is not a web address', () => {
    expect(issuesFor(valid({ entryAccessId: ONLINE_ID, ticketUrl: 'not a link' }), 'ticketUrl')).toEqual([
      'validation.link_invalid',
    ]);
  });

  it('accepts a link without protocol', () => {
    expect(schema.safeParse(valid({ entryAccessId: ONLINE_ID, ticketUrl: 'tickets.example.com/1' })).success).toBe(
      true
    );
  });

  it('requires the phone for a reservation by phone', () => {
    expect(
      issuesFor(valid({ entryAccessId: RESERVATION_ID, reservationChannel: 'phone' }), 'reservationPhone')
    ).toEqual(['validation.required']);
  });

  it('rejects a phone with letters', () => {
    expect(
      issuesFor(
        valid({ entryAccessId: ONLINE_ID, reservationChannel: 'phone', reservationPhone: '11-CALL-NOW' }),
        'reservationPhone'
      )
    ).toEqual(['validation.phone_invalid']);
  });

  it('accepts a phone with spaces, + ( ) and -', () => {
    expect(
      schema.safeParse(
        valid({ entryAccessId: ONLINE_ID, reservationChannel: 'phone', reservationPhone: '+54 (11) 5555-0101' })
      ).success
    ).toBe(true);
  });

  it('reports the contact and dates together with the other missing fields', () => {
    const result = schema.safeParse(
      valid({ name: '', location: '', entryAccessId: RESERVATION_ID, startDate: '2026-12-28', endDate: '2026-12-26' })
    );
    const paths = result.success ? [] : result.error.issues.map((issue) => issue.path[0]);

    expect(paths).toEqual(expect.arrayContaining(['name', 'location', 'ticketUrl', 'endDate']));
  });

  it('ignores the contact for access without a reservation', () => {
    expect(schema.safeParse(valid({ entryAccessId: DOOR_ID, ticketUrl: 'not a link' })).success).toBe(true);
  });
});
