import { cn } from '@frontend/lib/utils';

type Props = {
  className?: string;
};

export const Copyright = ({ className }: Props) => (
  <div
    className={cn(
      'prose prose-sm dark:prose-invert flex max-w-none flex-col gap-y-1 text-xs opacity-40',
      className
    )}
  >
    <span>{`Dimori`} v0.0.1</span>
  </div>
);
