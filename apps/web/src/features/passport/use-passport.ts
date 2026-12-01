import { apiRoutes, type PassportResponse } from '@eps/contracts';
import { useQuery } from '@tanstack/react-query';
import { getJson } from '@/shared/api/client';

export const PASSPORT_QUERY_KEY = ['passport'] as const;

export function usePassport() {
  const { path, response } = apiRoutes.getPassport;
  return useQuery({
    queryKey: PASSPORT_QUERY_KEY,
    queryFn: ({ signal }) => getJson(path, response, signal),
  });
}

export function earnedCount(passport: PassportResponse | undefined): number {
  return passport?.stamps.filter((s) => s.earnedAt !== null).length ?? 0;
}
