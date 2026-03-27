import { useState } from 'react';

import { t } from '@lingui/macro';
import { BriefcaseIcon, PlusIcon } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import { useProjects } from '@frontend/hooks/useProjects';
import { useApiClient } from '@frontend/lib/api-client';
import { cn } from '@frontend/lib/utils';
import { useAuthStore } from '@frontend/stores/auth';
import type { Project } from '@frontend/types/project';

import { CreateProjectDialog } from './_dialog/CreateProjectDialog';

const statusTabs = ['ALL', 'ACTIVE', 'ARCHIVED', 'ON_HOLD'] as const;

const statusVariant = (status: string) => {
  switch (status) {
    case 'ACTIVE':
      return 'success';
    case 'ARCHIVED':
      return 'secondary';
    case 'ON_HOLD':
      return 'warning';
    default:
      return 'primary';
  }
};

export const ProjectsPage = () => {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showCreate, setShowCreate] = useState(false);
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);
  const { user, setUser } = useAuthStore();
  const workspaceId = user?.workspaceId;
  const { data: projects, isLoading, error } = useProjects(workspaceId);
  const apiClient = useApiClient();

  const filtered =
    statusFilter === 'ALL' ? projects : projects?.filter((p: Project) => p.status === statusFilter);

  const handleCreateWorkspace = async () => {
    setCreatingWorkspace(true);
    try {
      const result = await apiClient.post<any>('/workspaces', {
        name: `${user?.username}'s Workspace`,
      });
      if (!result.error && result.data?.data) {
        // Update user with new workspaceId
        setUser({ ...user!, workspaceId: result.data.data.id });
      }
    } catch {
      // handled
    } finally {
      setCreatingWorkspace(false);
    }
  };

  // No workspace yet — prompt to create one
  if (!workspaceId) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <BriefcaseIcon size={48} weight="duotone" className="text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium">{t`Welcome to Dimori`}</h3>
        <p className="text-muted-foreground mt-1 text-sm">
          {t`Create your workspace to start managing projects.`}
        </p>
        <Button className="mt-4" onClick={handleCreateWorkspace} disabled={creatingWorkspace}>
          <PlusIcon size={16} className="mr-2" />
          {creatingWorkspace ? t`Creating...` : t`Create Workspace`}
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t`Projects`}</h1>
        <Button onClick={() => setShowCreate(true)}>
          <PlusIcon size={16} className="mr-2" />
          {t`Create Project`}
        </Button>
      </div>

      {/* Status filter tabs */}
      <div className="mt-4 flex gap-2">
        {statusTabs.map((tab) => (
          <Button
            key={tab}
            variant={statusFilter === tab ? 'default' : 'outline'}
            size="sm"
            onClick={() => setStatusFilter(tab)}
          >
            {tab === 'ALL'
              ? t`All`
              : tab === 'ON_HOLD'
                ? t`On Hold`
                : tab.charAt(0) + tab.slice(1).toLowerCase()}
          </Button>
        ))}
      </div>

      {/* Table */}
      <div className="mt-6">
        {isLoading && (
          <div className="space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <motion.div
                key={i}
                className="bg-muted h-14 animate-pulse rounded-md"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.1 }}
              />
            ))}
          </div>
        )}

        {error && (
          <div className="bg-destructive/10 text-destructive rounded-md p-4 text-sm">
            {t`Failed to load projects. Please try again.`}
          </div>
        )}

        {!isLoading && !error && (!filtered || filtered.length === 0) && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <BriefcaseIcon size={48} weight="duotone" className="text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">{t`No projects yet`}</h3>
            <p className="text-muted-foreground mt-1 text-sm">
              {t`Add your first project to manage services and credentials.`}
            </p>
            <Button className="mt-4" onClick={() => setShowCreate(true)}>
              <PlusIcon size={16} className="mr-2" />
              {t`Create Project`}
            </Button>
          </div>
        )}

        {!isLoading && filtered && filtered.length > 0 && (
          <div className="border-border rounded-lg border">
            <table className="w-full">
              <thead>
                <tr className="border-border text-muted-foreground border-b text-left text-sm">
                  <th className="px-4 py-3 font-medium">{t`Name`}</th>
                  <th className="px-4 py-3 font-medium">{t`Status`}</th>
                  <th className="hidden px-4 py-3 font-medium sm:table-cell">{t`Services`}</th>
                  <th className="hidden px-4 py-3 font-medium md:table-cell">{t`Updated`}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((project: Project, index: number) => (
                  <motion.tr
                    key={project.id}
                    className="border-border hover:bg-muted/50 cursor-pointer border-b transition-colors last:border-0"
                    onClick={() => navigate(`/dashboard/projects/${project.id}`)}
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium">{project.name}</p>
                        {project.description && (
                          <p className="text-muted-foreground mt-0.5 line-clamp-1 text-sm">
                            {project.description}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={statusVariant(project.status) as any}>{project.status}</Badge>
                    </td>
                    <td className="text-muted-foreground hidden px-4 py-3 text-sm sm:table-cell">
                      {project.servicesCount ?? 0} {t`svc`}
                    </td>
                    <td className="text-muted-foreground hidden px-4 py-3 text-sm md:table-cell">
                      {new Date(project.updated_at).toLocaleDateString()}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CreateProjectDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        workspaceId={workspaceId || ''}
      />
    </div>
  );
};
