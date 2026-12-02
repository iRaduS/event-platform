import { apiRoutes } from '@eps/contracts';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { getJson, pathWith } from '@/shared/api/client';
import { usePurchaseStore } from './purchase-store';

/** GET /tickets/:id; a ticket the API no longer knows leaves this session's list. */
export function useTicket(id: string | undefined) {
  const { path, response } = apiRoutes.getTicket;
  const forgetTicket = usePurchaseStore((s) => s.forgetTicket);
  const query = useQuery({
    queryKey: ['ticket', id],
    queryFn: ({ signal }) => getJson(pathWith(path, { id: id ?? '' }), response, signal),
    enabled: id !== undefined && id !== '',
    retry: false,
  });
  const failed = query.isError;

  useEffect(() => {
    if (failed && id) forgetTicket(id);
  }, [failed, id, forgetTicket]);

  return query;
}
