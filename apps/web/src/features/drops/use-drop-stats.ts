import { apiRoutes } from '@eps/contracts';
import { useQuery } from '@tanstack/react-query';
import { getJson } from '@/shared/api/client';

const POLL_MS = 1000;

/** GET /drops/stats every second; TanStack stops polling while the tab is hidden. */
export function useDropStats() {
  const { path, response } = apiRoutes.getDropStats;
  return useQuery({
    queryKey: ['drops', 'stats'],
    queryFn: ({ signal }) => getJson(path, response, signal),
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
    retry: false,
  });
}
