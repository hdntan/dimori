import { useMemo } from 'react';

import { useApiClient } from '@frontend/lib/api-client';
import { createProjectManagementService } from '@frontend/services/project';

export function useProjectService() {
  const apiClient = useApiClient();
  return useMemo(() => createProjectManagementService(apiClient), [apiClient]);
}
