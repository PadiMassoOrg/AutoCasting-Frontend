import { stableStringify } from '../../../shared/utils/stableStringify';
import type { EventFiltersQS } from '../types/events.types';

export function normalizeEventFilters(filters: EventFiltersQS): EventFiltersQS {
  const eventTypeId = filters.eventTypeId?.filter(Boolean);

  return {
    dateFrom: filters.dateFrom || undefined,
    dateTo: filters.dateTo || undefined,
    eventTypeId: eventTypeId?.length ? [...eventTypeId].sort() : undefined,
  };
}

export function eventsFiltersKey(filters: EventFiltersQS): string {
  return stableStringify(normalizeEventFilters(filters));
}

export function countActiveEventFilters(filters: EventFiltersQS): number {
  const { dateFrom, dateTo, eventTypeId } = normalizeEventFilters(filters);
  return (dateFrom || dateTo ? 1 : 0) + (eventTypeId ? 1 : 0);
}
