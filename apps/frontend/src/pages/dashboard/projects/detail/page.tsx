import { useState } from 'react';

import { t } from '@lingui/macro';
import { ArrowLeftIcon, CalendarBlank, FolderSimple, LockSimple, LockSimpleOpen, PlusIcon } from '@phosphor-icons/react';
import dayjs from 'dayjs';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useParams } from 'react-router';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import { ScrollArea } from '@frontend/components/ScrollArea';
import { useProject } from '@frontend/hooks/useProjects';
import { useProjectServices } from '@frontend/hooks/useProjectServices';
import { useVaultStore } from '@frontend/stores/vault';
import { cn } from '@frontend/lib/utils';
import type { ProjectService } from '@frontend/types/project';

import { ServiceDetailPanel } from './_components/ServiceDetailPanel';
import { ServiceListItem } from './_components/ServiceListItem';
import { CreateServiceDialog } from './_dialog/CreateServiceDialog';

export const ProjectDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { data: project, isLoading: projectLoading, error: projectError } = useProject(id);
  const { data: services, isLoading: servicesLoading } = useProjectServices(id);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [showCreateService, setShowCreateService] = useState(false);
  const vaultUnlocked = useVaultStore((s) => s.isUnlocked);

  const selectedService = services?.find((s: ProjectService) => s.id === selectedServiceId);

  if (projectLoading) {
    return (
      <div className="space-y-4 p-6">
        <div className="bg-muted h-8 w-48 animate-pulse rounded" />
        <div className="bg-muted h-4 w-96 animate-pulse rounded" />
        <div className="mt-8 flex flex-col gap-4 md:flex-row">
          <div className="bg-muted h-[40vh] w-full animate-pulse rounded-lg md:h-[60vh] md:w-[280px]" />
          <div className="bg-muted h-[40vh] flex-1 animate-pulse rounded-lg md:h-[60vh]" />
        </div>
      </div>
    );
  }

  if (projectError || !project) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-error">{t`Failed to load project`}</p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/dashboard/projects">{t`Back to Projects`}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col">
      {/* Header */}
      <div className="border-border flex flex-wrap items-center gap-3 border-b bg-gradient-to-b from-transparent to-muted/10 px-4 py-3 sm:gap-4 sm:px-6">
        <Button asChild variant="ghost" size="icon">
          <Link to="/dashboard/projects">
            <ArrowLeftIcon size={20} />
          </Link>
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-xl font-bold">{project.name}</h1>
            <Badge variant={
              project.status === 'ACTIVE' ? 'success' :
              project.status === 'COMPLETED' ? 'primary' :
              project.status === 'ON_HOLD' ? 'warning' : 'secondary'
            }>
              {project.status === 'ON_HOLD' ? t`On Hold` : project.status.charAt(0) + project.status.slice(1).toLowerCase()}
            </Badge>
          </div>
          {project.description && (
            <p className="text-muted-foreground mt-0.5 text-xs line-clamp-1">{project.description}</p>
          )}
          <div className="text-muted-foreground/50 mt-1 flex items-center gap-3 text-[11px]">
            {services && (
              <span className="flex items-center gap-1">
                <FolderSimple size={11} weight="duotone" />
                {services.length} {t`services`}
              </span>
            )}
            {project.start_date && (
              <span className="flex items-center gap-1">
                <CalendarBlank size={11} weight="duotone" />
                {dayjs(project.start_date).format('MMM D')}
                {project.end_date && ` — ${dayjs(project.end_date).format('MMM D')}`}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {vaultUnlocked ? (
            <div className="flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-3 py-1 text-xs font-medium text-success">
              <LockSimpleOpen size={12} weight="duotone" />
              {t`Unlocked`}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground">
              <LockSimple size={12} weight="duotone" />
              {t`Locked`}
            </div>
          )}
        </div>
      </div>

      {/* Master-detail split */}
      <div className="flex flex-1 overflow-hidden">
        {/* Service list panel (left) — full width on mobile, fixed on md+ */}
        <div className={cn(
          'border-border bg-muted/10 shrink-0 border-r',
          'w-full md:w-[280px]',
          selectedServiceId ? 'hidden md:block' : 'block'
        )}>
          <div className="border-border/50 flex items-center justify-between px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">{t`Services`}</span>
              {services && services.length > 0 && (
                <span className="bg-primary/10 text-primary rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                  {services.length}
                </span>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              onClick={() => setShowCreateService(true)}
            >
              <PlusIcon size={14} />
            </Button>
          </div>

          <ScrollArea className="h-[calc(100vh-155px)]">
            {servicesLoading && (
              <div className="space-y-1 p-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="bg-muted/50 h-14 animate-pulse rounded-lg" />
                ))}
              </div>
            )}

            {!servicesLoading && (!services || services.length === 0) && (
              <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
                <FolderSimple size={28} weight="duotone" className="text-muted-foreground/30 mb-3" />
                <p className="text-muted-foreground/60 text-xs">{t`No services yet`}</p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-3 gap-1 text-xs"
                  onClick={() => setShowCreateService(true)}
                >
                  <PlusIcon size={12} />
                  {t`Add Service`}
                </Button>
              </div>
            )}

            {services?.map((svc: ProjectService) => (
              <ServiceListItem
                key={svc.id}
                service={svc}
                isSelected={svc.id === selectedServiceId}
                onClick={() => setSelectedServiceId(svc.id)}
              />
            ))}
          </ScrollArea>
        </div>

        {/* Service detail panel (right) — full width on mobile when selected */}
        <div className={cn(
          'flex flex-1 flex-col overflow-x-hidden overflow-y-auto',
          selectedServiceId ? 'block' : 'hidden md:flex'
        )}>
          <AnimatePresence mode="wait">
            {selectedService ? (
              <motion.div
                key={selectedService.id}
                className="flex-1"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
              >
                {/* Mobile back to service list */}
                <div className="flex items-center gap-2 border-b border-border/50 px-4 py-2 md:hidden">
                  <Button variant="ghost" size="sm" className="gap-1 text-xs" onClick={() => setSelectedServiceId(null)}>
                    <ArrowLeftIcon size={14} />
                    {t`Services`}
                  </Button>
                </div>
                <ServiceDetailPanel service={selectedService} projectId={id!} />
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="flex h-full flex-col items-center justify-center gap-3"
              >
                <div className="bg-muted flex h-16 w-16 items-center justify-center rounded-2xl">
                  <FolderSimple size={28} weight="duotone" className="text-muted-foreground" />
                </div>
                <div className="text-center">
                  <p className="font-medium">{t`No service selected`}</p>
                  <p className="text-muted-foreground mt-1 text-sm">{t`Choose a service from the left panel to view details`}</p>
                </div>
                {services && services.length === 0 && (
                  <Button variant="outline" size="sm" className="mt-2" onClick={() => setShowCreateService(true)}>
                    <PlusIcon size={14} className="mr-1" />
                    {t`Create First Service`}
                  </Button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <CreateServiceDialog
        open={showCreateService}
        onOpenChange={setShowCreateService}
        projectId={id!}
      />
    </div>
  );
};
