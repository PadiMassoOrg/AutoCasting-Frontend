import { useInfiniteQuery } from '@tanstack/react-query';
import type { SliceResponse } from '../../../shared/types/sliceResponse.types';
import { EVENTS_CATALOG_CACHE_KEY, MY_EVENTS_CACHE_KEY, getEvents } from '../services/eventsService';
import type { EventCardResponse, EventFiltersQS, EventsViewMode } from '../types/events.types';
import { eventsFiltersKey, normalizeEventFilters } from '../utils/eventsFilterKey';

type UseEventsInfiniteArgs = {
  mode: EventsViewMode;
  pageSize: number;
  filters: EventFiltersQS;
  enabled?: boolean;
};

export function useEventsInfinite({ mode, pageSize, filters, enabled = true }: UseEventsInfiniteArgs) {
  const normalized = normalizeEventFilters(filters);
  const filtersKey = eventsFiltersKey(normalized);

  return useInfiniteQuery<SliceResponse<EventCardResponse>>({
    queryKey: [...(mode === 'mine' ? MY_EVENTS_CACHE_KEY : EVENTS_CATALOG_CACHE_KEY), pageSize, filtersKey],
    queryFn: ({ pageParam = 0, signal }) => getEvents(mode, pageParam as number, pageSize, normalized, { signal }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.page + 1 : undefined),
    enabled,
    // Events can be created, edited or removed from another tab or device at any time, so the
    // catalog always reflects the current server state.
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
    // Switching mode or filters keeps the current cards on screen until the new list arrives, instead of
    // emptying the grid into skeletons (the page collapses and flashes).
    placeholderData: (previousData) => previousData,
  });
}
