import { normalizeExternalUrl } from '../../../shared/utils/formatUtils';
import { ENTRY_ACCESS_FREE_WITH_RESERVATION, ENTRY_ACCESS_ONLINE } from '../../sitemetadata/utils/siteMetadataUtils';
import type { EventDetailsResponse } from '../types/events.types';

export type EventReservationAction = {
  labelKey: string;
  href: string | null;
  icon: 'whatsapp' | 'web';
};

const LABEL_KEYS: Record<string, string> = {
  [ENTRY_ACCESS_ONLINE]: 'events.details.buy_ticket',
  [ENTRY_ACCESS_FREE_WITH_RESERVATION]: 'events.details.reserve',
};

// Entry access types that need a reservation contact (web link or phone).
export function hasReservationContact(entryAccessCode?: string | null): boolean {
  return !!entryAccessCode && Object.prototype.hasOwnProperty.call(LABEL_KEYS, entryAccessCode);
}

export function whatsappUrl(phone?: string | null): string | null {
  const digits = phone?.replace(/\D/g, '') ?? '';
  return digits ? `https://wa.me/${digits}` : null;
}

// Null for entry access without a reservation contact (free, pay at door).
export function eventReservationAction(
  event: Pick<EventDetailsResponse, 'entryAccess' | 'ticketUrl' | 'reservationPhone'>
): EventReservationAction | null {
  if (!hasReservationContact(event.entryAccess.stringCode)) return null;
  const labelKey = LABEL_KEYS[event.entryAccess.stringCode];

  if (event.reservationPhone) {
    return { labelKey, href: whatsappUrl(event.reservationPhone), icon: 'whatsapp' };
  }
  return { labelKey, href: normalizeExternalUrl(event.ticketUrl), icon: 'web' };
}
