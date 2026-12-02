import { apiRoutes } from '@eps/contracts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useLocale } from '@/features/i18n/locale-store';
import { PASSPORT_QUERY_KEY } from '@/features/passport/use-passport';
import { sendJson } from '@/shared/api/client';

const WEATHER_STALE_MS = 30 * 60_000;

/**
 * GET /weather: forecast or "tipic pentru perioadă", plus the rule-made plan. The rule texts
 * come in the visitor's language (Accept-Language). The server stamps "Plan de zbor".
 */
export function useWeather(eventId: string | undefined) {
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { path, response } = apiRoutes.getWeather;
  const query = useQuery({
    queryKey: ['weather', eventId, locale],
    queryFn: ({ signal }) =>
      sendJson(
        `${path}?${new URLSearchParams({ eventId: eventId ?? '' }).toString()}`,
        { headers: { 'Accept-Language': locale }, signal },
        response,
      ),
    enabled: eventId !== undefined,
    staleTime: WEATHER_STALE_MS,
  });
  const loadedAt = query.dataUpdatedAt;

  useEffect(() => {
    if (loadedAt) void queryClient.invalidateQueries({ queryKey: PASSPORT_QUERY_KEY });
  }, [loadedAt, queryClient]);

  return query;
}
