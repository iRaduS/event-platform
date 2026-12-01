import { apiRoutes } from '@eps/contracts';
import { useQuery } from '@tanstack/react-query';
import { getJson } from '@/lib/api-client';

const REFRESH_MS = 5_000;

export function useHealth() {
  const { path, response } = apiRoutes.health;
  return useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => getJson(path, response, signal),
    refetchInterval: REFRESH_MS,
  });
}
