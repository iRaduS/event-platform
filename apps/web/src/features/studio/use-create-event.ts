import { apiRoutes, ORGANIZER_KEY_HEADER, type OrganizerEventCreateRequest } from '@eps/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocale } from '@/features/i18n/locale-store';
import { sendJson } from '@/shared/api/client';

interface CreateEventInput {
  body: OrganizerEventCreateRequest;
  /** Sent only when there is one: a deployment without ORGANIZER_KEY needs none. */
  organizerKey: string;
}

/**
 * POST /organizer/events, with the interface language for the generated copy. The new event joins
 * the catalog and the recommendations, so both are refetched.
 */
export function useCreateEvent() {
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { path, response } = apiRoutes.createOrganizerEvent;

  return useMutation({
    mutationFn: ({ body, organizerKey }: CreateEventInput) =>
      sendJson(
        path,
        {
          method: 'POST',
          body: { ...body, locale },
          ...(organizerKey !== '' && { headers: { [ORGANIZER_KEY_HEADER]: organizerKey } }),
        },
        response,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['reco'] });
    },
  });
}
