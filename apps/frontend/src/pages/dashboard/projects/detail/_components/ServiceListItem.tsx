import { BrowserIcon, DatabaseIcon, GearIcon, GlobeIcon, HardDriveIcon, LightningIcon, PuzzlePieceIcon, QueueIcon } from '@phosphor-icons/react';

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
        'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50',
        isSelected && 'bg-secondary/50'
      )}
    >
      <Icon size={18} weight={isSelected ? 'duotone' : 'regular'} className="shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className={cn('text-sm truncate', isSelected && 'font-medium')}>{service.name}</p>
        <p className="text-xs text-muted-foreground">{service.type}</p>
      </div>
      {isSelected && (
        <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
      )}
    </button>
  );
};
