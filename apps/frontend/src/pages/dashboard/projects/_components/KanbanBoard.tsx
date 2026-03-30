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
import { motion, AnimatePresence } from 'framer-motion';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router';

import { Badge } from '@frontend/components/Badge';
import { cn } from '@frontend/lib/utils';
import type { Project } from '@frontend/types/project';

const columns = [
  { id: 'ACTIVE', label: 'Active', accentColor: 'emerald', dotClass: 'bg-emerald-400 shadow-emerald-400/50', borderGlow: 'border-emerald-500/40 shadow-[0_0_15px_rgba(52,211,153,0.1)]', barClass: 'bg-emerald-400' },
  { id: 'COMPLETED', label: 'Completed', accentColor: 'blue', dotClass: 'bg-blue-400 shadow-blue-400/50', borderGlow: 'border-blue-500/40 shadow-[0_0_15px_rgba(96,165,250,0.1)]', barClass: 'bg-blue-400' },
  { id: 'ON_HOLD', label: 'On Hold', accentColor: 'amber', dotClass: 'bg-amber-400 shadow-amber-400/50', borderGlow: 'border-amber-500/40 shadow-[0_0_15px_rgba(251,191,36,0.1)]', barClass: 'bg-amber-400' },
  { id: 'ARCHIVED', label: 'Archived', accentColor: 'slate', dotClass: 'bg-slate-400 shadow-slate-400/50', borderGlow: 'border-slate-500/30 shadow-[0_0_15px_rgba(148,163,184,0.05)]', barClass: 'bg-slate-400' },
] as const;

type KanbanBoardProps = {
  projects: Project[];
  onStatusChange: (projectId: string, newStatus: string) => void;
};

// --- Timeline progress helper ---

function getTimelineProgress(startDate?: string | null, endDate?: string | null): number | null {
  if (!startDate || !endDate) return null;
  const start = dayjs(startDate);
  const end = dayjs(endDate);
  const now = dayjs();
  const total = end.diff(start, 'day');
  if (total <= 0) return 100;
  const elapsed = now.diff(start, 'day');
  return Math.max(0, Math.min(100, Math.round((elapsed / total) * 100)));
}

// --- Draggable Card ---

function ProjectCard({
  project,
  column,
  isDragging,
}: {
  project: Project;
  column: (typeof columns)[number];
  isDragging?: boolean;
}) {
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

  const progress = getTimelineProgress(project.start_date, project.end_date);

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        'group relative cursor-grab overflow-hidden rounded-lg border border-white/[0.06] bg-white/[0.03] backdrop-blur-sm p-3.5 transition-all',
        'hover:border-white/[0.12] hover:bg-white/[0.05] hover:shadow-lg hover:shadow-black/20',
        'active:cursor-grabbing active:scale-[1.02]',
        isDragging && 'shadow-xl ring-2 ring-primary/30'
      )}
      onClick={() => navigate(`/dashboard/projects/${project.id}`)}
    >
      {/* Left accent stripe */}
      <div className={cn('absolute left-0 top-0 bottom-0 w-[3px]', column.barClass)} />

      {/* Project name */}
      <p className="font-display font-medium text-sm leading-snug pr-6 pl-1.5">{project.name}</p>

      {/* Description */}
      {project.description && (
        <p className="text-muted-foreground/70 mt-1.5 text-xs leading-relaxed line-clamp-2 pl-1.5">
          {project.description}
        </p>
      )}

      {/* Meta row */}
      <div className="mt-3 flex items-center justify-between pl-1.5">
        <div className="flex items-center gap-3 text-muted-foreground/60">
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

      {/* Timeline progress bar */}
      {progress !== null && (
        <div className="mt-3 h-[2px] w-full overflow-hidden rounded-full bg-white/[0.06]">
          <motion.div
            className={cn('h-full rounded-full', column.barClass)}
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          />
        </div>
      )}
    </div>
  );
}

// --- Overlay Card (shown while dragging) ---

function DragOverlayCard({ project }: { project: Project }) {
  return (
    <div className="rounded-lg border border-primary/30 backdrop-blur-md bg-white/[0.06] p-3.5 shadow-2xl shadow-primary/10 ring-1 ring-primary/20 w-[280px] rotate-[2deg]">
      <p className="font-display font-medium text-sm leading-snug">{project.name}</p>
      {project.description && (
        <p className="text-muted-foreground/70 mt-1.5 text-xs leading-relaxed line-clamp-2">
          {project.description}
        </p>
      )}
      <div className="mt-3 flex items-center gap-3 text-muted-foreground/60">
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
        <div
          className={cn(
            'h-2 w-2 rounded-full shadow-[0_0_6px]',
            column.dotClass,
            column.id === 'ACTIVE' && 'animate-pulse'
          )}
        />
        <span className="text-sm font-semibold text-foreground">{column.label}</span>
        <span className="ml-auto rounded-full bg-white/[0.06] px-2 py-0.5 text-xs font-medium text-muted-foreground/60 tabular-nums">
          {projects.length}
        </span>
      </div>

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        className={cn(
          'flex flex-1 flex-col gap-2.5 rounded-xl border-2 border-dashed p-2.5 transition-all duration-200 min-h-[200px]',
          isOver
            ? column.borderGlow
            : 'border-transparent bg-white/[0.01]'
        )}
      >
        <AnimatePresence mode="popLayout">
          {projects.map((project, index) => (
            <motion.div
              key={project.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{
                layout: { type: 'spring', stiffness: 350, damping: 30 },
                delay: index * 0.04,
                duration: 0.2,
              }}
            >
              <ProjectCard project={project} column={column} />
            </motion.div>
          ))}
        </AnimatePresence>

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

      <DragOverlay dropAnimation={{ duration: 250, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' }}>
        {activeProject ? <DragOverlayCard project={activeProject} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
