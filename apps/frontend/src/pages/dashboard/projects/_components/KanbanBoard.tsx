import { useState } from 'react';

import { t } from '@lingui/macro';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useDroppable } from '@dnd-kit/core';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import {
  CalendarBlank,
  DotsThree,
  FolderSimple,
} from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router';

import { Badge } from '@frontend/components/Badge';
import { cn } from '@frontend/lib/utils';
import type { Project } from '@frontend/types/project';

const columns = [
  { id: 'ACTIVE', label: 'Active', variant: 'success', accentClass: 'bg-emerald-500' },
  { id: 'COMPLETED', label: 'Completed', variant: 'primary', accentClass: 'bg-blue-500' },
  { id: 'ON_HOLD', label: 'On Hold', variant: 'warning', accentClass: 'bg-amber-500' },
  { id: 'ARCHIVED', label: 'Archived', variant: 'secondary', accentClass: 'bg-slate-400' },
] as const;

type KanbanBoardProps = {
  projects: Project[];
  onStatusChange: (projectId: string, newStatus: string) => void;
};

// --- Draggable Card ---

function ProjectCard({ project, isDragging }: { project: Project; isDragging?: boolean }) {
  const navigate = useNavigate();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging: isCurrentlyDragging,
  } = useDraggable({ id: project.id, data: { project } });

  const style = transform
    ? { transform: CSS.Translate.toString(transform), opacity: isCurrentlyDragging ? 0.4 : 1 }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        'group relative cursor-grab rounded-lg border border-border/60 bg-background p-3.5 shadow-sm transition-all',
        'hover:border-border hover:shadow-md',
        'active:cursor-grabbing active:shadow-lg active:scale-[1.02]',
        isDragging && 'shadow-xl ring-2 ring-primary/30'
      )}
      onClick={() => navigate(`/dashboard/projects/${project.id}`)}
    >
      {/* Project name */}
      <p className="font-medium text-sm leading-snug pr-6">{project.name}</p>

      {/* Description */}
      {project.description && (
        <p className="text-muted-foreground mt-1.5 text-xs leading-relaxed line-clamp-2">
          {project.description}
        </p>
      )}

      {/* Meta row */}
      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-3 text-muted-foreground">
          {/* Services count */}
          <span className="flex items-center gap-1 text-xs">
            <FolderSimple size={13} weight="duotone" />
            {project.servicesCount ?? 0}
          </span>

          {/* Date */}
          {project.start_date && (
            <span className="flex items-center gap-1 text-xs">
              <CalendarBlank size={13} weight="duotone" />
              {dayjs(project.start_date).format('MMM D')}
            </span>
          )}
        </div>

        {/* Dots menu indicator */}
        <DotsThree
          size={16}
          weight="bold"
          className="text-muted-foreground opacity-0 transition-opacity group-hover:opacity-60"
        />
      </div>
    </div>
  );
}

// --- Overlay Card (shown while dragging) ---

function DragOverlayCard({ project }: { project: Project }) {
  return (
    <div className="rounded-lg border border-primary/40 bg-background p-3.5 shadow-2xl ring-2 ring-primary/20 w-[280px]">
      <p className="font-medium text-sm leading-snug">{project.name}</p>
      {project.description && (
        <p className="text-muted-foreground mt-1.5 text-xs leading-relaxed line-clamp-2">
          {project.description}
        </p>
      )}
      <div className="mt-3 flex items-center gap-3 text-muted-foreground">
        <span className="flex items-center gap-1 text-xs">
          <FolderSimple size={13} weight="duotone" />
          {project.servicesCount ?? 0}
        </span>
      </div>
    </div>
  );
}

// --- Droppable Column ---

function KanbanColumn({
  column,
  projects,
  isOver,
}: {
  column: (typeof columns)[number];
  projects: Project[];
  isOver: boolean;
}) {
  const { setNodeRef } = useDroppable({ id: column.id });

  return (
    <div className="flex min-w-[280px] flex-1 flex-col">
      {/* Column header */}
      <div className="mb-3 flex items-center gap-2.5 px-1">
        <div className={cn('h-2.5 w-2.5 rounded-full', column.accentClass)} />
        <span className="text-sm font-semibold text-foreground">{column.label}</span>
        <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
          {projects.length}
        </span>
      </div>

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        className={cn(
          'flex flex-1 flex-col gap-2.5 rounded-xl border-2 border-dashed p-2.5 transition-all duration-200 min-h-[200px]',
          isOver
            ? 'border-primary/50 bg-primary/5'
            : 'border-transparent bg-muted/30'
        )}
      >
        {projects.map((project, index) => (
          <motion.div
            key={project.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.04, duration: 0.2 }}
          >
            <ProjectCard project={project} />
          </motion.div>
        ))}

        {projects.length === 0 && (
          <div className="flex flex-1 items-center justify-center py-8">
            <p className="text-xs text-muted-foreground/60">{t`Drop projects here`}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// --- Main Board ---

export function KanbanBoard({ projects, onStatusChange }: KanbanBoardProps) {
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [overColumn, setOverColumn] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const projectsByStatus = columns.reduce(
    (acc, col) => {
      acc[col.id] = projects.filter((p) => p.status === col.id);
      return acc;
    },
    {} as Record<string, Project[]>
  );

  const handleDragStart = (event: DragStartEvent) => {
    const project = event.active.data.current?.project as Project;
    setActiveProject(project);
  };

  const handleDragOver = (event: any) => {
    setOverColumn(event.over?.id ?? null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveProject(null);
    setOverColumn(null);

    if (!over) return;

    const project = active.data.current?.project as Project;
    const newStatus = over.id as string;

    if (project && newStatus !== project.status) {
      onStatusChange(project.id, newStatus);
    }
  };

  const handleDragCancel = () => {
    setActiveProject(null);
    setOverColumn(null);
  };

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-subtle">
        {columns.map((column) => (
          <KanbanColumn
            key={column.id}
            column={column}
            projects={projectsByStatus[column.id] || []}
            isOver={overColumn === column.id}
          />
        ))}
      </div>

      <DragOverlay dropAnimation={{ duration: 200, easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)' }}>
        {activeProject ? <DragOverlayCard project={activeProject} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
