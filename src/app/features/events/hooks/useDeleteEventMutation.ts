import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  deleteEvent,
  EVENT_DETAILS_CACHE_KEY,
  EVENTS_CATALOG_CACHE_KEY,
  MY_EVENTS_CACHE_KEY,
} from '../services/eventsService';

// Lists refresh on success and on error too: a 404 means the event already ended or was deleted.
export const useDeleteEventMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<void, unknown, { id: string }>({
    mutationFn: ({ id }) => deleteEvent(id),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: MY_EVENTS_CACHE_KEY }),
        queryClient.invalidateQueries({ queryKey: EVENTS_CATALOG_CACHE_KEY }),
        queryClient.invalidateQueries({ queryKey: EVENT_DETAILS_CACHE_KEY }),
      ]);
    },
  });
};
