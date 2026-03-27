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
import { useCreateService } from '@frontend/hooks/useProjectServices';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
};

const SERVICE_TYPES = [
  'BACKEND',
  'FRONTEND',
  'WORKER',
  'DATABASE',
  'CACHE',
  'QUEUE',
  'GATEWAY',
  'OTHER',
];

export const CreateServiceDialog = ({ open, onOpenChange, projectId }: Props) => {
  const [name, setName] = useState('');
  const [type, setType] = useState('BACKEND');
  const [description, setDescription] = useState('');
  const [serverInfo, setServerInfo] = useState('');
  const [sshCommand, setSshCommand] = useState('');
  const [techStack, setTechStack] = useState('');
  const [urlLocal, setUrlLocal] = useState('');
  const [urlDev, setUrlDev] = useState('');
  const [urlProd, setUrlProd] = useState('');
  const createService = useCreateService();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createService.mutateAsync({
        projectId,
        name,
        type,
        description: description || undefined,
        serverInfo: serverInfo || undefined,
        sshCommand: sshCommand || undefined,
        techStack: techStack ? techStack.split(',').map((s) => s.trim()) : [],
        urls: {
          ...(urlLocal && { local: urlLocal }),
          ...(urlDev && { dev: urlDev }),
          ...(urlProd && { production: urlProd }),
        },
      });
      // Reset form
      setName('');
      setType('BACKEND');
      setDescription('');
      setServerInfo('');
      setSshCommand('');
      setTechStack('');
      setUrlLocal('');
      setUrlDev('');
      setUrlProd('');
      onOpenChange(false);
    } catch {
      // handled by mutation
    }
  };

  const inputClass =
    'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t`Add Service`}</DialogTitle>
          <DialogDescription>{t`Add a new service to this project.`}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t`Name`}</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
                className={inputClass}
                placeholder={t`e.g., API Server`}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t`Type`}</label>
              <select value={type} onChange={(e) => setType(e.target.value)} className={inputClass}>
                {SERVICE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Description`}</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className={inputClass}
              placeholder={t`Optional...`}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Server Info`}</label>
            <input
              type="text"
              value={serverInfo}
              onChange={(e) => setServerInfo(e.target.value)}
              className={inputClass}
              placeholder={t`e.g., AWS EC2 t3.medium / us-east-1`}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t`SSH Command`}</label>
            <input
              type="text"
              value={sshCommand}
              onChange={(e) => setSshCommand(e.target.value)}
              className={inputClass}
              placeholder={t`e.g., ssh user@1.2.3.4 -i key.pem`}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Tech Stack`}</label>
            <input
              type="text"
              value={techStack}
              onChange={(e) => setTechStack(e.target.value)}
              className={inputClass}
              placeholder={t`e.g., NestJS, PostgreSQL, Redis (comma-separated)`}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t`URLs`}</label>
            <div className="space-y-2">
              <input
                type="url"
                value={urlLocal}
                onChange={(e) => setUrlLocal(e.target.value)}
                className={inputClass}
                placeholder={t`Local: http://localhost:3000`}
              />
              <input
                type="url"
                value={urlDev}
                onChange={(e) => setUrlDev(e.target.value)}
                className={inputClass}
                placeholder={t`Dev: https://dev.example.com`}
              />
              <input
                type="url"
                value={urlProd}
                onChange={(e) => setUrlProd(e.target.value)}
                className={inputClass}
                placeholder={t`Production: https://example.com`}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >{t`Cancel`}</Button>
            <Button type="submit" disabled={!name.trim() || createService.isPending}>
              {createService.isPending ? t`Creating...` : t`Create Service`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
