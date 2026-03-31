import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '@frontend/lib/api-client';
import { searchWorkspace, type SearchResults } from '@frontend/services/workspace/search';

export function useSearch(
  workspaceId: string | undefined,
  query: string,
  params?: { type?: string; status?: string }
) {
  const apiClient = useApiClient();
  const [debouncedQuery, setDebouncedQuery] = useState(query);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  return useQuery({
    queryKey: ['search', workspaceId, debouncedQuery, params?.type, params?.status],
    queryFn: async () => {
      const result = await searchWorkspace(apiClient, workspaceId!, debouncedQuery, params);
      if (result.error) throw result.error;
      return (result.data as any)?.data as SearchResults;
    },
    enabled: !!workspaceId && debouncedQuery.length >= 2,
    staleTime: 10_000,
  });
}
