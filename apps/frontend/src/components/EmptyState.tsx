import { cn } from '@frontend/lib/utils';
import { Button } from '@frontend/components/Button';

type Props = {
  icon: React.ElementType;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
};

export function EmptyState({ icon: Icon, title, description, actionLabel, onAction, className }: Props) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-20 text-center', className)}>
      <Icon size={48} weight="duotone" className="text-muted-foreground mb-4" />
      <h3 className="text-lg font-medium">{title}</h3>
      {description && (
        <p className="text-muted-foreground mt-1 max-w-sm text-sm">{description}</p>
      )}
      {actionLabel && onAction && (
        <Button className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
