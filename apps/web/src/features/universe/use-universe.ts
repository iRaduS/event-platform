import type { CatalogEvent, RecoItem } from '@eps/contracts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useEvents } from '@/features/catalog/use-events';
import { useLocale } from '@/features/i18n/locale-store';
import { PASSPORT_QUERY_KEY } from '@/features/passport/use-passport';
import { recoQuery } from '@/features/profile/profile-api';
import { useProfile } from '@/features/profile/profile-store';
import { measureUniverseRendered } from './latency';

export interface Match {
  event: CatalogEvent;
  reco: RecoItem;
}

/** Recommendations joined with the catalog; opening the universe earns a stamp on the server. */
export function useUniverse() {
  const profile = useProfile();
  const reco = useQuery(recoQuery(profile, useLocale()));
  const events = useEvents();
  const queryClient = useQueryClient();

  const byId = new Map(events.data?.items.map((e) => [e.id, e]));
  const matches: Match[] = (reco.data?.items ?? []).flatMap((item) => {
    const event = byId.get(item.eventId);
    return event ? [{ event, reco: item }] : [];
  });
  const ready = matches.length > 0;
  const recoUpdatedAt = reco.dataUpdatedAt;

  useEffect(() => {
    if (!ready) return;
    measureUniverseRendered();
    void queryClient.invalidateQueries({ queryKey: PASSPORT_QUERY_KEY });
  }, [ready, recoUpdatedAt, queryClient]);

  return {
    profile,
    matches,
    loading: !ready && (reco.isPending || events.isPending),
    error: reco.isError || events.isError,
    empty: reco.isSuccess && events.isSuccess && !ready,
    retry: () => {
      void reco.refetch();
      void events.refetch();
    },
  };
}
