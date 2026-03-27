import type { ApiClient } from '@frontend/lib/api-client';

import * as activityApi from './activity';
import * as projectApi from './project';
import * as serviceApi from './service';
import * as vaultApi from './vault';

export function createProjectManagementService(apiClient: ApiClient) {
  return {
    // Projects
    getWorkspaceProjects: (workspaceId: string) =>
      projectApi.getWorkspaceProjects(apiClient, workspaceId),
    getProjectById: (projectId: string) => projectApi.getProjectById(apiClient, projectId),
    createProject: (data: { workspaceId: string; name: string; description?: string }) =>
      projectApi.createProject(apiClient, data),
    updateProject: (
      projectId: string,
      data: { name?: string; description?: string; status?: string }
    ) => projectApi.updateProject(apiClient, projectId, data),
    deleteProject: (projectId: string) => projectApi.deleteProject(apiClient, projectId),
    // Services
    getProjectServices: (projectId: string) => serviceApi.getProjectServices(apiClient, projectId),
    getServiceById: (projectId: string, serviceId: string) =>
      serviceApi.getServiceById(apiClient, projectId, serviceId),
    createService: (projectId: string, data: Record<string, unknown>) =>
      serviceApi.createService(apiClient, projectId, data),
    updateService: (projectId: string, serviceId: string, data: Record<string, unknown>) =>
      serviceApi.updateService(apiClient, projectId, serviceId, data),
    deleteService: (projectId: string, serviceId: string) =>
      serviceApi.deleteService(apiClient, projectId, serviceId),
    // Secrets
    encryptSecret: (
      projectId: string,
      serviceId: string,
      data: {
        field: 'env' | 'credentials';
        environment: string;
        content: string;
        superPassword: string;
      }
    ) => serviceApi.encryptSecret(apiClient, projectId, serviceId, data),
    decryptSecret: (
      projectId: string,
      serviceId: string,
      data: { field: 'env' | 'credentials'; environment: string; superPassword: string }
    ) => serviceApi.decryptSecret(apiClient, projectId, serviceId, data),
    batchDecrypt: (projectId: string, data: { superPassword: string }) =>
      serviceApi.batchDecrypt(apiClient, projectId, data),
    // Env versions
    getEnvVersions: (projectId: string, serviceId: string, environment: string) =>
      serviceApi.getEnvVersions(apiClient, projectId, serviceId, environment),
    decryptEnvVersion: (
      projectId: string,
      serviceId: string,
      versionId: string,
      data: { superPassword: string }
    ) => serviceApi.decryptEnvVersion(apiClient, projectId, serviceId, versionId, data),
    // Vault
    getVaultStatus: (workspaceId: string) => vaultApi.getVaultStatus(apiClient, workspaceId),
    setupVault: (data: { workspaceId: string; superPassword: string }) =>
      vaultApi.setupVault(apiClient, data),
    verifyVaultPassword: (data: { workspaceId: string; superPassword: string }) =>
      vaultApi.verifyVaultPassword(apiClient, data),
    changeVaultPassword: (data: {
      workspaceId: string;
      currentPassword: string;
      newPassword: string;
    }) => vaultApi.changeVaultPassword(apiClient, data),
    // Activity
    getProjectActivity: (projectId: string, params?: { limit?: number; offset?: number }) =>
      activityApi.getProjectActivity(apiClient, projectId, params),
  };
}

export type ProjectManagementService = ReturnType<typeof createProjectManagementService>;
