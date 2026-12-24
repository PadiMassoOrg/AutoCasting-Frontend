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

// Catalog lists every public event; mine lists only the events the logged user created.
export type EventsViewMode = 'catalog' | 'mine';

export type EventFiltersQS = {
  dateFrom?: string;
  dateTo?: string;
  eventTypeId?: string[];
};
