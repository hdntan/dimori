import type { ApiClient, ApiResponse } from '@frontend/lib/api-client';

export async function getProjectServices(
  apiClient: ApiClient,
  projectId: string
): Promise<ApiResponse<any>> {
  return apiClient.get(`/projects/${projectId}/services`);
}

export async function getServiceById(
  apiClient: ApiClient,
  projectId: string,
  serviceId: string
): Promise<ApiResponse<any>> {
  return apiClient.get(`/projects/${projectId}/services/${serviceId}`);
}

export async function createService(
  apiClient: ApiClient,
  projectId: string,
  data: Record<string, unknown>
): Promise<ApiResponse<any>> {
  return apiClient.post(`/projects/${projectId}/services`, data);
}

export async function updateService(
  apiClient: ApiClient,
  projectId: string,
  serviceId: string,
  data: Record<string, unknown>
): Promise<ApiResponse<any>> {
  return apiClient.put(`/projects/${projectId}/services/${serviceId}`, data);
}

export async function deleteService(
  apiClient: ApiClient,
  projectId: string,
  serviceId: string
): Promise<ApiResponse<any>> {
  return apiClient.delete(`/projects/${projectId}/services/${serviceId}`);
}

export async function encryptSecret(
  apiClient: ApiClient,
  projectId: string,
  serviceId: string,
  data: {
    field: 'env' | 'credentials';
    environment: string;
    content: string;
    superPassword: string;
  }
): Promise<ApiResponse<any>> {
  return apiClient.post(`/projects/${projectId}/services/${serviceId}/encrypt-secret`, data);
}

export async function decryptSecret(
  apiClient: ApiClient,
  projectId: string,
  serviceId: string,
  data: { field: 'env' | 'credentials'; environment: string; superPassword: string }
): Promise<ApiResponse<any>> {
  return apiClient.post(`/projects/${projectId}/services/${serviceId}/decrypt-secret`, data);
}

export async function batchDecrypt(
  apiClient: ApiClient,
  projectId: string,
  data: { superPassword: string }
): Promise<ApiResponse<any>> {
  return apiClient.post(`/projects/${projectId}/services/batch-decrypt`, data);
}

export async function getEnvVersions(
  apiClient: ApiClient,
  projectId: string,
  serviceId: string,
  environment: string
): Promise<ApiResponse<any>> {
  return apiClient.get(
    `/projects/${projectId}/services/${serviceId}/env-versions?environment=${environment}`
  );
}

export async function decryptEnvVersion(
  apiClient: ApiClient,
  projectId: string,
  serviceId: string,
  versionId: string,
  data: { superPassword: string }
): Promise<ApiResponse<any>> {
  return apiClient.post(
    `/projects/${projectId}/services/${serviceId}/env-versions/${versionId}/decrypt`,
    data
  );
}
