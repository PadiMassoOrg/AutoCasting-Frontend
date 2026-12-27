import { describe, expect, it } from 'vitest';
import { eventReservationAction, hasReservationContact, whatsappUrl } from './eventReservationAction';

const FREE = { id: 'ea-free', stringCode: 'sitemetadata.entry_access.free' };
const FREE_WITH_RESERVATION = { id: 'ea-reservation', stringCode: 'sitemetadata.entry_access.free_with_reservation' };
const PAY_AT_DOOR = { id: 'ea-door', stringCode: 'sitemetadata.entry_access.pay_at_door' };
const ONLINE = { id: 'ea-online', stringCode: 'sitemetadata.entry_access.online' };

describe('whatsappUrl', () => {
  it('keeps only the digits of the phone', () => {
    expect(whatsappUrl('+54 (11) 5555-0101')).toBe('https://wa.me/541155550101');
  });

  it('returns null when there are no digits', () => {
    expect(whatsappUrl(null)).toBeNull();
    expect(whatsappUrl(' - ')).toBeNull();
  });
});

describe('eventReservationAction', () => {
  it('buys online through the web link', () => {
    expect(
      eventReservationAction({ entryAccess: ONLINE, ticketUrl: 'https://tickets.example.com', reservationPhone: null })
    ).toEqual({
      labelKey: 'events.details.buy_ticket',
      href: 'https://tickets.example.com',
      icon: 'web',
    });
  });

  it('buys online through WhatsApp', () => {
    expect(
      eventReservationAction({ entryAccess: ONLINE, ticketUrl: null, reservationPhone: '+54 11 5555 0101' })
    ).toEqual({
      labelKey: 'events.details.buy_ticket',
      href: 'https://wa.me/541155550101',
      icon: 'whatsapp',
    });
  });

  it('reserves a free event through the web link', () => {
    expect(
      eventReservationAction({
        entryAccess: FREE_WITH_RESERVATION,
        ticketUrl: 'https://reserva.example.com',
        reservationPhone: null,
      })
    ).toEqual({ labelKey: 'events.details.reserve', href: 'https://reserva.example.com', icon: 'web' });
  });

  it('reserves a free event through WhatsApp', () => {
    expect(
      eventReservationAction({
        entryAccess: FREE_WITH_RESERVATION,
        ticketUrl: null,
        reservationPhone: '+54 11 5555 0102',
      })
    ).toEqual({ labelKey: 'events.details.reserve', href: 'https://wa.me/541155550102', icon: 'whatsapp' });
  });

  it('has no action for access without a reservation contact', () => {
    expect(eventReservationAction({ entryAccess: FREE, ticketUrl: null, reservationPhone: null })).toBeNull();
    expect(eventReservationAction({ entryAccess: PAY_AT_DOOR, ticketUrl: null, reservationPhone: null })).toBeNull();
  });

  it('has no link when the contact is unusable', () => {
    expect(
      eventReservationAction({ entryAccess: ONLINE, ticketUrl: 'not a url', reservationPhone: null })?.href
    ).toBeNull();
  });
});

describe('hasReservationContact', () => {
  it('is true only for free with reservation and online', () => {
    expect(hasReservationContact(FREE_WITH_RESERVATION.stringCode)).toBe(true);
    expect(hasReservationContact(ONLINE.stringCode)).toBe(true);
    expect(hasReservationContact(FREE.stringCode)).toBe(false);
    expect(hasReservationContact(PAY_AT_DOOR.stringCode)).toBe(false);
    expect(hasReservationContact(null)).toBe(false);
    expect(hasReservationContact('toString')).toBe(false);
  });
});
