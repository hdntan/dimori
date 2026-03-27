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
        'hover:bg-muted/50 flex w-full items-center gap-3 px-4 py-3 text-left transition-colors',
        isSelected && 'bg-secondary/50'
      )}
    >
      <Icon
        size={18}
        weight={isSelected ? 'duotone' : 'regular'}
        className="text-muted-foreground shrink-0"
      />
      <div className="min-w-0 flex-1">
        <p className={cn('truncate text-sm', isSelected && 'font-medium')}>{service.name}</p>
        <p className="text-muted-foreground text-xs">{service.type}</p>
      </div>
      {isSelected && <span className="bg-primary h-2 w-2 shrink-0 rounded-full" />}
    </button>
  );
};
