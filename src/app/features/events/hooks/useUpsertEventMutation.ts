import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createEvent,
  EVENT_DETAILS_CACHE_KEY,
  EVENTS_CATALOG_CACHE_KEY,
  MY_EVENTS_CACHE_KEY,
  updateEvent,
} from '../services/eventsService';
import type { EventDetailsResponse, EventUpsertRequest } from '../types/events.types';

type Args = { id?: string | null; request: EventUpsertRequest };

// Create without an id, edit with one. Errors are handled by the form (field errors or toast).
export const useUpsertEventMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<EventDetailsResponse, unknown, Args>({
    mutationFn: ({ id, request }) => (id ? updateEvent(id, request) : createEvent(request)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: MY_EVENTS_CACHE_KEY }),
        queryClient.invalidateQueries({ queryKey: EVENTS_CATALOG_CACHE_KEY }),
        queryClient.invalidateQueries({ queryKey: EVENT_DETAILS_CACHE_KEY }),
      ]);
    },
  });
};
