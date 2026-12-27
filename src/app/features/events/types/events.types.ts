import type { SiteMetadataObject } from '../../sitemetadata/types/sitemetadata.types';

export type EventCardResponse = {
  id: string;
  slug: string;
  name: string;
  eventType: SiteMetadataObject;
  startDate: string;
  endDate: string;
  datesInfo: string | null;
  location: string;
  imageUrl: string;
};

export type EventDetailsResponse = {
  id: string;
  slug: string;
  name: string;
  eventType: SiteMetadataObject;
  entryAccess: SiteMetadataObject;
  ticketUrl: string | null;
  reservationPhone: string | null;
  startDate: string;
  endDate: string;
  datesInfo: string | null;
  location: string;
  imageUrl: string;
  description: string | null;
};

export type EventUpsertRequest = {
  name: string;
  eventTypeId: string;
  entryAccessId: string;
  ticketUrl: string | null;
  reservationPhone: string | null;
  startDate: string;
  endDate: string;
  datesInfo: string | null;
  location: string;
  // Null keeps the selected type's placeholder.
  imageUrl: string | null;
  description: string | null;
};

// UI-only: picks which reservation contact is sent.
export type ReservationChannel = 'web' | 'phone';

// Form state: every text field is a string, the photo is handled outside the form.
export type EventFormValues = {
  name: string;
  eventTypeId: string;
  entryAccessId: string;
  reservationChannel: ReservationChannel;
  ticketUrl: string;
  reservationPhone: string;
  startDate: string;
  endDate: string;
  datesInfo: string;
  location: string;
  description: string;
};

// Catalog lists every public event; mine lists only the events the logged user created.
export type EventsViewMode = 'catalog' | 'mine';

export type EventFiltersQS = {
  dateFrom?: string;
  dateTo?: string;
  eventTypeId?: string[];
};
