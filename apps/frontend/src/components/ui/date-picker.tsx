import { useState } from 'react';
import dayjs from 'dayjs';

import { cn } from '@frontend/lib/utils';
import { Button } from '@frontend/components/ui/button';
import { Calendar } from '@frontend/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@frontend/components/ui/popover';

type DatePickerProps = {
  value?: string; // ISO date string (YYYY-MM-DD)
  onChange?: (date: string) => void;
  placeholder?: string;
  disabled?: boolean;
  minDate?: string;
  id?: string;
  className?: string;
};

export function DatePicker({
  value,
  onChange,
  placeholder = 'Pick a date',
  disabled,
  minDate,
  id,
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);

  const selected = value ? new Date(value + 'T00:00:00') : undefined;
  const fromDate = minDate ? new Date(minDate + 'T00:00:00') : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen} modal={false}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            'h-10 w-full justify-start text-left font-normal',
            !value && 'text-muted-foreground',
            className
          )}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="mr-2 h-4 w-4 opacity-50"
          >
            <path d="M8 2v4" />
            <path d="M16 2v4" />
            <rect width="18" height="18" x="3" y="4" rx="2" />
            <path d="M3 10h18" />
          </svg>
          {value ? dayjs(value).format('MMM D, YYYY') : <span>{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start" side="bottom" sideOffset={8}>
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(date) => {
            if (date) {
              onChange?.(dayjs(date).format('YYYY-MM-DD'));
            } else {
              onChange?.('');
            }
            setOpen(false);
          }}
          disabled={fromDate ? { before: fromDate } : undefined}
          defaultMonth={selected || new Date()}
        />
      </PopoverContent>
    </Popover>
  );
}
