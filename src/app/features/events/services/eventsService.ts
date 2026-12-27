import api from '../../../shared/lib/axios';
import { API_ROUTES } from '../../../shared/lib/routes';
import type { SliceResponse } from '../../../shared/types/sliceResponse.types';
import type {
  EventCardResponse,
  EventDetailsResponse,
  EventFiltersQS,
  EventsViewMode,
  EventUpsertRequest,
} from '../types/events.types';
import { normalizeEventFilters } from '../utils/eventsFilterKey';

export const EVENTS_CATALOG_CACHE_KEY = ['cache-events-catalog', 'v1'] as const;
export const MY_EVENTS_CACHE_KEY = ['cache-my-events', 'v1'] as const;
export const EVENT_DETAILS_CACHE_KEY = ['cache-event-details', 'v1'] as const;

const EVENTS_LIST_ROUTE: Record<EventsViewMode, string> = {
  catalog: API_ROUTES.EVENTS,
  mine: API_ROUTES.MY_EVENTS,
};

export const getEvents = async (
  mode: EventsViewMode,
  page: number,
  size: number,
  filters?: EventFiltersQS,
  opts?: { signal?: AbortSignal }
): Promise<SliceResponse<EventCardResponse>> => {
  const qs = buildEventsQuery(page, size, filters);

  const response = await api.get(`${EVENTS_LIST_ROUTE[mode]}?${qs.toString()}`, {
    signal: opts?.signal,
    headers: { 'Cache-Control': 'no-store' },
  });

  return response.data;
};

export const getEventBySlug = async (slug: string): Promise<EventDetailsResponse> => {
  const response = await api.get(`${API_ROUTES.EVENTS}/${encodeURIComponent(slug)}`);
  return response.data;
};

export const createEvent = async (request: EventUpsertRequest): Promise<EventDetailsResponse> => {
  const response = await api.post(API_ROUTES.EVENTS, request);
  return response.data;
};

export const updateEvent = async (id: string, request: EventUpsertRequest): Promise<EventDetailsResponse> => {
  const response = await api.put(`${API_ROUTES.EVENTS}/${encodeURIComponent(id)}`, request);
  return response.data;
};

export const deleteEvent = async (id: string): Promise<void> => {
  await api.delete(`${API_ROUTES.EVENTS}/${encodeURIComponent(id)}`);
};

// ============ internals ============

function buildEventsQuery(page: number, size: number, filters?: EventFiltersQS) {
  const qs = new URLSearchParams();
  qs.set('page', String(page));
  qs.set('size', String(size));
  if (!filters) return qs;

  const { dateFrom, dateTo, eventTypeId } = normalizeEventFilters(filters);
  if (dateFrom) qs.set('dateFrom', dateFrom);
  if (dateTo) qs.set('dateTo', dateTo);
  eventTypeId?.forEach((id) => qs.append('eventTypeId', id));

  return qs;
}
