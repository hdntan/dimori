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

type Props = {
  service: ProjectService;
  isSelected: boolean;
  onClick: () => void;
};

export const ServiceListItem = ({ service, isSelected, onClick }: Props) => {
  const Icon = serviceTypeIcon[service.type] || PuzzlePieceIcon;

  return (
    <button
      onClick={onClick}
      className={cn(
        'relative flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150',
        isSelected ? 'text-foreground' : 'text-foreground/80 hover:bg-muted/50'
      )}
    >
      {isSelected && (
        <motion.div
          layoutId="service-selection"
          className="bg-secondary/50 absolute inset-0"
          transition={{ type: 'spring', stiffness: 350, damping: 30 }}
        />
      )}
      <Icon
        size={18}
        weight={isSelected ? 'duotone' : 'regular'}
        className={cn('relative shrink-0', isSelected ? 'text-primary' : 'text-muted-foreground')}
      />
      <div className="relative min-w-0 flex-1">
        <p className={cn('truncate text-sm', isSelected && 'font-medium')}>{service.name}</p>
        <p className="text-muted-foreground text-xs">{service.type}</p>
      </div>
      {isSelected && (
        <motion.span
          layoutId="service-dot"
          className="bg-primary relative h-2 w-2 shrink-0 rounded-full"
          transition={{ type: 'spring', stiffness: 350, damping: 30 }}
        />
      )}
    </button>
  );
};
