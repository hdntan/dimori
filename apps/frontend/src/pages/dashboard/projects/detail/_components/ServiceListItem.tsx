import {
  BrowserIcon,
  DatabaseIcon,
  GearIcon,
  GlobeIcon,
  HardDriveIcon,
  LightningIcon,
  PuzzlePieceIcon,
  QueueIcon,
} from '@phosphor-icons/react';
import { motion } from 'framer-motion';

import { cn } from '@frontend/lib/utils';
import type { ProjectService } from '@frontend/types/project';

const serviceTypeIcon: Record<string, React.ElementType> = {
  BACKEND: HardDriveIcon,
  FRONTEND: BrowserIcon,
  WORKER: GearIcon,
  DATABASE: DatabaseIcon,
  CACHE: LightningIcon,
  QUEUE: QueueIcon,
  GATEWAY: GlobeIcon,
  OTHER: PuzzlePieceIcon,
};

const serviceTypeColor: Record<string, { bg: string; text: string; dot: string }> = {
  BACKEND: { bg: 'bg-blue-500/10', text: 'text-blue-400', dot: 'bg-blue-400' },
  FRONTEND: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', dot: 'bg-emerald-400' },
  WORKER: { bg: 'bg-amber-500/10', text: 'text-amber-400', dot: 'bg-amber-400' },
  DATABASE: { bg: 'bg-violet-500/10', text: 'text-violet-400', dot: 'bg-violet-400' },
  CACHE: { bg: 'bg-rose-500/10', text: 'text-rose-400', dot: 'bg-rose-400' },
  QUEUE: { bg: 'bg-orange-500/10', text: 'text-orange-400', dot: 'bg-orange-400' },
  GATEWAY: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', dot: 'bg-cyan-400' },
  OTHER: { bg: 'bg-slate-500/10', text: 'text-slate-400', dot: 'bg-slate-400' },
};

type Props = {
  service: ProjectService;
  isSelected: boolean;
  onClick: () => void;
};

export const ServiceListItem = ({ service, isSelected, onClick }: Props) => {
  const Icon = serviceTypeIcon[service.type] || PuzzlePieceIcon;
  const colors = serviceTypeColor[service.type] || serviceTypeColor.OTHER;

  return (
    <button
      onClick={onClick}
      className={cn(
        'relative flex w-full items-center gap-3 px-4 py-2.5 text-left transition-all duration-200',
        isSelected ? 'text-foreground' : 'text-foreground/70 hover:bg-white/[0.03] hover:text-foreground'
      )}
    >
      {isSelected && (
        <>
          <motion.div
            layoutId="service-selection"
            className="bg-secondary/40 absolute inset-0 rounded-lg"
            transition={{ type: 'spring', stiffness: 350, damping: 30 }}
          />
          <motion.div
            layoutId="service-accent"
            className={cn('absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full', colors.dot)}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
          />
        </>
      )}
      {/* Color-coded icon container */}
      <div className={cn('relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', colors.bg)}>
        <Icon
          size={16}
          weight={isSelected ? 'duotone' : 'regular'}
          className={colors.text}
        />
      </div>
      <div className="relative min-w-0 flex-1">
        <p className={cn('truncate text-sm', isSelected && 'font-medium')}>{service.name}</p>
        <div className="mt-0.5 flex items-center gap-1.5">
          <span className={cn('h-1.5 w-1.5 rounded-full', colors.dot)} />
          <span className={cn('text-[10px] font-medium uppercase tracking-wider', colors.text)}>
            {service.type}
          </span>
        </div>
      </div>
      {isSelected && (
        <motion.span
          layoutId="service-dot"
          className={cn('relative h-2 w-2 shrink-0 rounded-full', colors.dot)}
          transition={{ type: 'spring', stiffness: 350, damping: 30 }}
        />
      )}
    </button>
  );
};
