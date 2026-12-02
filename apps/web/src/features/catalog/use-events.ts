import { apiRoutes } from '@eps/contracts';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { getJson, pathWith, retryUnlessNotFound } from '@/shared/api/client';

const CATALOG_STALE_MS = 5 * 60_000;

export const eventsQuery = queryOptions({
  queryKey: ['events'],
  queryFn: ({ signal }) =>
    getJson(apiRoutes.listEvents.path, apiRoutes.listEvents.response, signal),
  staleTime: CATALOG_STALE_MS,
});

export function useEvents() {
  return useQuery(eventsQuery);
}

export function useEvent(id: string) {
  const { path, response } = apiRoutes.getEvent;
  return useQuery({
    queryKey: ['events', id],
    queryFn: ({ signal }) => getJson(pathWith(path, { id }), response, signal),
    staleTime: CATALOG_STALE_MS,
    retry: retryUnlessNotFound,
  });
}
