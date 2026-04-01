import { useState } from 'react';

import { t } from '@lingui/macro';

import { Button } from '@frontend/components/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { DatePicker } from '@frontend/components/ui/date-picker';
import { useCreateProject } from '@frontend/hooks/useProjects';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
};

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2';

export const CreateProjectDialog = ({ open, onOpenChange, workspaceId }: Props) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const createProject = useCreateProject();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createProject.mutateAsync({
        workspaceId,
        name,
        description: description || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setName('');
      setDescription('');
      setStartDate('');
      setEndDate('');
      onOpenChange(false);
    } catch {
      // error handled by mutation
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t`Create Project`}</DialogTitle>
          <DialogDescription>{t`Add a new project to manage its services and credentials.`}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="project-name" className="text-sm font-medium">{t`Name`}</label>
            <input
              id="project-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
              className={inputClass}
              placeholder={t`e.g., E-commerce Platform`}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="project-desc" className="text-sm font-medium">{t`Description`}</label>
            <textarea
              id="project-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2"
              placeholder={t`Optional description...`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <label htmlFor="project-start" className="text-sm font-medium">{t`Start Date`}</label>
              <DatePicker
                id="project-start"
                value={startDate}
                onChange={setStartDate}
                placeholder={t`Start date`}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="project-end" className="text-sm font-medium">{t`End Date`}</label>
              <DatePicker
                id="project-end"
                value={endDate}
                onChange={setEndDate}
                placeholder={t`End date`}
                minDate={startDate || undefined}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t`Cancel`}
            </Button>
            <Button type="submit" disabled={!name.trim() || createProject.isPending}>
              {createProject.isPending ? t`Creating...` : t`Create`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
