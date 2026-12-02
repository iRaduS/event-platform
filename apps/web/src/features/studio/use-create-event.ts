import { apiRoutes, type OrganizerEventCreateRequest } from '@eps/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocale } from '@/features/i18n/locale-store';
import { sendJson } from '@/shared/api/client';

/**
 * POST /organizer/events. Accept-Language picks the language of the generated copy. The new
 * event joins the catalog and the recommendations, so both are refetched.
 */
export function useCreateEvent() {
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { path, response } = apiRoutes.createOrganizerEvent;

  return useMutation({
    mutationFn: (body: OrganizerEventCreateRequest) =>
      sendJson(
        path,
        { method: 'POST', body, headers: { 'Accept-Language': locale } },
        response,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['reco'] });
    },
  });
}
