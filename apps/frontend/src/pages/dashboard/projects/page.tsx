import { useState } from 'react';

import { t } from '@lingui/macro';
import { BriefcaseIcon, Kanban, ListBullets, PlusIcon } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import { EmptyState } from '@frontend/components/EmptyState';
import { PageTransition } from '@frontend/components/PageTransition';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@frontend/components/ui/dropdown-menu';
import { useProjects, useUpdateProject } from '@frontend/hooks/useProjects';
import { useApiClient } from '@frontend/lib/api-client';
import { cn } from '@frontend/lib/utils';
import { useAuthStore } from '@frontend/stores/auth';
import { useToastStore } from '@frontend/stores/toast';
import type { Project } from '@frontend/types/project';

import { KanbanBoard } from './_components/KanbanBoard';
import { CreateProjectDialog } from './_dialog/CreateProjectDialog';

const statusTabs = ['ALL', 'ACTIVE', 'COMPLETED', 'ON_HOLD', 'ARCHIVED'] as const;

const statusConfig: Record<string, { variant: string; label: string }> = {
  ACTIVE: { variant: 'success', label: 'Active' },
  COMPLETED: { variant: 'primary', label: 'Completed' },
  ON_HOLD: { variant: 'warning', label: 'On Hold' },
  ARCHIVED: { variant: 'secondary', label: 'Archived' },
};

const statusVariant = (status: string) => statusConfig[status]?.variant ?? 'primary';
const statusLabel = (status: string) => statusConfig[status]?.label ?? status;

type ViewMode = 'table' | 'kanban';

export const ProjectsPage = () => {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<ViewMode>('kanban');
  const [showCreate, setShowCreate] = useState(false);
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);
  const { user, setUser } = useAuthStore();
  const workspaceId = user?.workspaceId;
  const { data: projects, isLoading, error } = useProjects(workspaceId);
  const updateProject = useUpdateProject();
  const apiClient = useApiClient();

  const filtered =
    statusFilter === 'ALL' ? projects : projects?.filter((p: Project) => p.status === statusFilter);

  const addToast = useToastStore((s) => s.addToast);

  const handleStatusChange = (projectId: string, newStatus: string) => {
    const label = statusLabel(newStatus);
    updateProject.mutate(
      { projectId, status: newStatus },
      {
        onSuccess: () => addToast(t`Project moved to ${label}`),
        onError: () => addToast(t`Failed to update status`, 'error'),
      }
    );
  };

  const handleCreateWorkspace = async () => {
    setCreatingWorkspace(true);
    try {
      const result = await apiClient.post<any>('/workspaces', {
        name: `${user?.username}'s Workspace`,
      });
      if (!result.error && result.data?.data) {
        setUser({ ...user!, workspaceId: result.data.data.id });
      }
    } catch {
      // handled
    } finally {
      setCreatingWorkspace(false);
    }
  };

  // No workspace yet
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
    <PageTransition>
    <div className="pb-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t`Projects`}</h1>
          {projects && (
            <p className="text-muted-foreground mt-1 text-sm">
              {projects.length} {projects.length === 1 ? t`project` : t`projects`}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="relative flex rounded-lg border border-border bg-muted/40 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={cn(
                'relative z-10 flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                viewMode === 'table'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <ListBullets size={14} weight="bold" />
              {t`List`}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={cn(
                'relative z-10 flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                viewMode === 'kanban'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Kanban size={14} weight="bold" />
              {t`Board`}
            </button>
            {/* Animated active background */}
            <motion.div
              layoutId="view-toggle"
              className="absolute top-0.5 h-[calc(100%-4px)] rounded-md bg-background shadow-sm"
              style={{
                left: viewMode === 'table' ? '2px' : '50%',
                width: 'calc(50% - 4px)',
              }}
              transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            />
          </div>

          <Button onClick={() => setShowCreate(true)}>
            <PlusIcon size={16} className="mr-2" />
            {t`Create Project`}
          </Button>
        </div>
      </div>

      {/* Status filter tabs — only shown in table view */}
      {viewMode === 'table' && (
        <div className="mt-4 flex flex-wrap gap-2">
          {statusTabs.map((tab) => (
            <Button
              key={tab}
              variant={statusFilter === tab ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter(tab)}
            >
              {tab === 'ALL' ? t`All` : statusLabel(tab)}
            </Button>
          ))}
        </div>
      )}

      {/* Content */}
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
          <div className="bg-error/10 text-error rounded-md p-4 text-sm">
            {t`Failed to load projects. Please try again.`}
          </div>
        )}

        {!isLoading && !error && (!projects || projects.length === 0) && (
          <EmptyState
            icon={BriefcaseIcon}
            title={t`No projects yet`}
            description={t`Add your first project to manage services and credentials.`}
            actionLabel={t`Create Project`}
            onAction={() => setShowCreate(true)}
          />
        )}

        {/* Kanban View */}
        {!isLoading && !error && projects && projects.length > 0 && viewMode === 'kanban' && (
          <KanbanBoard projects={projects} onStatusChange={handleStatusChange} />
        )}

        {/* Table View */}
        {!isLoading && !error && filtered && filtered.length > 0 && viewMode === 'table' && (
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
                        <p className="font-medium truncate">{project.name}</p>
                        {project.description && (
                          <p className="text-muted-foreground mt-0.5 line-clamp-1 text-sm">
                            {project.description}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <button type="button" className="cursor-pointer">
                            <Badge variant={statusVariant(project.status) as any}>
                              {statusLabel(project.status)}
                            </Badge>
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="bg-background border-border min-w-[140px]">
                          {Object.entries(statusConfig).map(([key, config]) => (
                            <DropdownMenuItem
                              key={key}
                              disabled={project.status === key}
                              className="cursor-pointer gap-2 hover:bg-muted focus:bg-muted"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStatusChange(project.id, key);
                              }}
                            >
                              <Badge variant={config.variant as any} className="text-xs">
                                {config.label}
                              </Badge>
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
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
    </PageTransition>
  );
};
