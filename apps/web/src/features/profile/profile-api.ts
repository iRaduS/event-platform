import {
  apiRoutes,
  type InteractionRequest,
  type Locale,
  type Profile,
  type RecoRequest,
} from '@eps/contracts';
import { keepPreviousData, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { PASSPORT_QUERY_KEY } from '@/features/passport/use-passport';
import { postJson, postNoContent } from '@/shared/api/client';

/** Top match plus three more, as on the design's "Universul tău". */
const RECO_COUNT = 4;

export function recoQuery(profile: Profile, locale: Locale) {
  const { path, response } = apiRoutes.recommend;
  const body: RecoRequest = { ...profile, context: {}, k: RECO_COUNT, locale };
  return queryOptions({
    queryKey: ['reco', locale, profile],
    queryFn: ({ signal }) => postJson(path, body, response, signal),
    staleTime: Number.POSITIVE_INFINITY,
    placeholderData: keepPreviousData,
  });
}

/** POST /profile; the server records the "Universul tău" stamp, so the passport is refetched. */
export function useSaveProfile() {
  const queryClient = useQueryClient();
  const { path, response } = apiRoutes.saveProfile;
  return useMutation({
    mutationFn: (profile: Profile) => postJson(path, profile, response),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PASSPORT_QUERY_KEY }),
  });
}

/** POST /interactions: like or skip from the vibe swipe. Fire and forget. */
export function useRecordInteraction() {
  return useMutation({
    mutationFn: (interaction: InteractionRequest) =>
      postNoContent(apiRoutes.recordInteraction.path, interaction),
  });
}
