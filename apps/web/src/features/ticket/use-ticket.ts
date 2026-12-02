import { apiRoutes } from '@eps/contracts';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { getJson, isNotFound, pathWith, retryUnlessNotFound } from '@/shared/api/client';
import { usePurchaseStore } from './purchase-store';

/**
 * GET /tickets/:id. A ticket the API answers 404 for leaves this session's list; a network
 * error keeps it, so a dropped connection never loses a bought ticket.
 */
export function useTicket(id: string | undefined) {
  const { path, response } = apiRoutes.getTicket;
  const forgetTicket = usePurchaseStore((s) => s.forgetTicket);
  const query = useQuery({
    queryKey: ['ticket', id],
    queryFn: ({ signal }) => getJson(pathWith(path, { id: id ?? '' }), response, signal),
    enabled: id !== undefined && id !== '',
    retry: retryUnlessNotFound,
  });
  const gone = isNotFound(query.error);

  useEffect(() => {
    if (gone && id) forgetTicket(id);
  }, [gone, id, forgetTicket]);

  return query;
}
