import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useProjectService } from '@frontend/hooks/useProjectService';
import { useVaultStore } from '@frontend/stores/vault';
import type { VaultStatus } from '@frontend/types/project';

export const vaultQueryKeys = {
  status: (workspaceId: string) => ['vault-status', workspaceId] as const,
};

export function useVaultStatus(workspaceId: string | undefined) {
  const service = useProjectService();

  return useQuery({
    queryKey: vaultQueryKeys.status(workspaceId || ''),
    queryFn: async () => {
      const result = await service.getVaultStatus(workspaceId!);
      if (result.error) throw result.error;
      return (result.data as any)?.data as VaultStatus;
    },
    enabled: !!workspaceId,
  });
}

export function useSetupVault() {
  const service = useProjectService();
  const queryClient = useQueryClient();
  const unlock = useVaultStore((s) => s.unlock);

  return useMutation({
    mutationFn: async (data: { workspaceId: string; superPassword: string }) => {
      const result = await service.setupVault(data);
      if (result.error) throw result.error;
      return result.data;
    },
    onSuccess: (_data, variables) => {
      unlock(variables.superPassword);
      queryClient.invalidateQueries({ queryKey: vaultQueryKeys.status(variables.workspaceId) });
    },
  });
}

export function useVerifyVault() {
  const service = useProjectService();
  const unlock = useVaultStore((s) => s.unlock);

  return useMutation({
    mutationFn: async (data: { workspaceId: string; superPassword: string }) => {
      const result = await service.verifyVaultPassword(data);
      if (result.error) throw result.error;
      const responseData = (result.data as any)?.data;
      if (!responseData?.valid) throw new Error('Invalid password');
      return responseData;
    },
    onSuccess: (_data, variables) => {
      unlock(variables.superPassword);
    },
  });
}

export function useChangeVaultPassword() {
  const service = useProjectService();
  const lock = useVaultStore((s) => s.lock);

  return useMutation({
    mutationFn: async (data: {
      workspaceId: string;
      currentPassword: string;
      newPassword: string;
    }) => {
      const result = await service.changeVaultPassword(data);
      if (result.error) throw result.error;
      return result.data;
    },
    onSuccess: () => {
      lock();
    },
  });
}
