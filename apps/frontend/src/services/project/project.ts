import type { ApiClient, ApiResponse } from '@frontend/lib/api-client';

export async function getWorkspaceProjects(
  apiClient: ApiClient,
  workspaceId: string
): Promise<ApiResponse<any>> {
  return apiClient.get(`/projects?workspaceId=${workspaceId}`);
}

export async function getProjectById(
  apiClient: ApiClient,
  projectId: string
): Promise<ApiResponse<any>> {
  return apiClient.get(`/projects/${projectId}`);
}

export async function createProject(
  apiClient: ApiClient,
  data: { workspaceId: string; name: string; description?: string; startDate?: string; endDate?: string }
): Promise<ApiResponse<any>> {
  return apiClient.post('/projects', data);
}

export async function updateProject(
  apiClient: ApiClient,
  projectId: string,
  data: { name?: string; description?: string; status?: string; startDate?: string; endDate?: string }
): Promise<ApiResponse<any>> {
  return apiClient.put(`/projects/${projectId}`, data);
}

export async function deleteProject(
  apiClient: ApiClient,
  projectId: string
): Promise<ApiResponse<any>> {
  return apiClient.delete(`/projects/${projectId}`);
}
