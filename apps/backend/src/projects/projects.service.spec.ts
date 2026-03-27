import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ProjectsService } from './projects.service';
import { NotFoundException } from '@nestjs/common';

const createMockClient = () => {
  const client: any = {
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    is: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    single: vi.fn(),
  };
  return client;
};

const mockSupabaseService = {
  getClientWithToken: vi.fn(),
  getServiceRoleClient: vi.fn(),
};

describe('ProjectsService', () => {
  let projectsService: ProjectsService;
  let mockClient: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockClient = createMockClient();
    mockSupabaseService.getClientWithToken.mockReturnValue(mockClient);
    projectsService = new ProjectsService(mockSupabaseService as any);
  });

  // Test 20
  it('getWorkspaceProjects returns projects list', async () => {
    mockClient.order.mockResolvedValueOnce({
      data: [
        { id: 'p1', name: 'Project 1', project_services: [{ count: 3 }] },
        { id: 'p2', name: 'Project 2', project_services: [{ count: 0 }] },
      ],
      error: null,
    });

    const result = await projectsService.getWorkspaceProjects('token', 'ws-1');
    expect(result).toHaveLength(2);
    expect(result![0].servicesCount).toBe(3);
    expect(result![1].servicesCount).toBe(0);
  });

  // Test 22
  it('createProject inserts and returns project', async () => {
    mockClient.single.mockResolvedValueOnce({
      data: { id: 'p1', name: 'New Project', workspace_id: 'ws-1' },
      error: null,
    });

    const result = await projectsService.createProject('token', {
      workspaceId: 'ws-1',
      name: 'New Project',
    });

    expect(result.name).toBe('New Project');
  });

  // Test 24
  it('deleteProject soft deletes project and its services', async () => {
    // The service chain: from().select().eq() needs eq to return the resolved data
    // First call: update project deleted_at
    // Second call: from('project_services').select('id').eq('project_id', id) → returns services
    const chainableWithData = {
      ...mockClient,
      eq: vi.fn().mockResolvedValueOnce({
        data: [{ id: 's1' }, { id: 's2' }],
        error: null,
      }),
    };
    mockClient.select.mockReturnValueOnce(chainableWithData);

    await projectsService.deleteProject('token', 'p1');

    // Verify update was called (soft delete)
    expect(mockClient.update).toHaveBeenCalled();
  });

  // Test 25
  it('getProjectById throws NotFoundException for deleted project', async () => {
    mockClient.single.mockResolvedValueOnce({
      data: null,
      error: { message: 'Not found' },
    });

    await expect(projectsService.getProjectById('token', 'nonexistent')).rejects.toThrow(
      NotFoundException
    );
  });
});
