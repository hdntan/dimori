import { useState } from 'react';

import { t } from '@lingui/macro';
import { motion } from 'framer-motion';
import {
  BrowserIcon,
  CaretDown,
  DatabaseIcon,
  GearIcon,
  GlobeIcon,
  HardDriveIcon,
  LightningIcon,
  PlusIcon,
  PuzzlePieceIcon,
  QueueIcon,
  X,
} from '@phosphor-icons/react';

import { Button } from '@frontend/components/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { useCreateService } from '@frontend/hooks/useProjectServices';
import { useServers } from '@frontend/hooks/useServers';
import { useCreateTechStack, useTechStacks } from '@frontend/hooks/useTechStacks';
import { useAuthStore } from '@frontend/stores/auth';
import { useToastStore } from '@frontend/stores/toast';
import { cn } from '@frontend/lib/utils';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
};

const SERVICE_TYPES = [
  { value: 'BACKEND', label: 'Backend', icon: HardDriveIcon, color: 'text-blue-400', bg: 'bg-blue-500/10', ring: 'ring-blue-500/40' },
  { value: 'FRONTEND', label: 'Frontend', icon: BrowserIcon, color: 'text-emerald-400', bg: 'bg-emerald-500/10', ring: 'ring-emerald-500/40' },
  { value: 'WORKER', label: 'Worker', icon: GearIcon, color: 'text-amber-400', bg: 'bg-amber-500/10', ring: 'ring-amber-500/40' },
  { value: 'DATABASE', label: 'Database', icon: DatabaseIcon, color: 'text-violet-400', bg: 'bg-violet-500/10', ring: 'ring-violet-500/40' },
  { value: 'CACHE', label: 'Cache', icon: LightningIcon, color: 'text-rose-400', bg: 'bg-rose-500/10', ring: 'ring-rose-500/40' },
  { value: 'QUEUE', label: 'Queue', icon: QueueIcon, color: 'text-orange-400', bg: 'bg-orange-500/10', ring: 'ring-orange-500/40' },
  { value: 'GATEWAY', label: 'Gateway', icon: GlobeIcon, color: 'text-cyan-400', bg: 'bg-cyan-500/10', ring: 'ring-cyan-500/40' },
  { value: 'OTHER', label: 'Other', icon: PuzzlePieceIcon, color: 'text-slate-400', bg: 'bg-slate-500/10', ring: 'ring-slate-500/40' },
] as const;

const envDots: Record<string, string> = {
  local: 'bg-slate-400',
  dev: 'bg-amber-400',
  production: 'bg-emerald-400',
};

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 transition-colors';

export const CreateServiceDialog = ({ open, onOpenChange, projectId }: Props) => {
  const [name, setName] = useState('');
  const [type, setType] = useState('BACKEND');
  const [description, setDescription] = useState('');
  const [selectedServerId, setSelectedServerId] = useState('');
  const [selectedTechs, setSelectedTechs] = useState<string[]>([]);
  const [newTechName, setNewTechName] = useState('');
  const [urlLocal, setUrlLocal] = useState('');
  const [urlDev, setUrlDev] = useState('');
  const [urlProd, setUrlProd] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const createService = useCreateService();
  const addToast = useToastStore((s) => s.addToast);
  const workspaceId = useAuthStore((s) => s.user?.workspaceId);
  const { data: servers } = useServers(workspaceId);
  const { data: techStacks } = useTechStacks(workspaceId);
  const createTechStack = useCreateTechStack();

  const handleServerSelect = (serverId: string) => {
    setSelectedServerId(serverId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedServer = servers?.find((s) => s.id === selectedServerId);
    const derivedServerInfo = selectedServer
      ? `${selectedServer.name} — ${selectedServer.ip_address} (${selectedServer.provider})`
      : undefined;
    const derivedSshCommand = selectedServer?.ssh_user
      ? `ssh ${selectedServer.ssh_user}@${selectedServer.ip_address}${selectedServer.ssh_port !== 22 ? ` -p ${selectedServer.ssh_port}` : ''}`
      : undefined;

    try {
      await createService.mutateAsync({
        projectId,
        name,
        type,
        description: description || undefined,
        serverInfo: derivedServerInfo,
        sshCommand: derivedSshCommand,
        techStack: selectedTechs,
        urls: {
          ...(urlLocal && { local: urlLocal }),
          ...(urlDev && { dev: urlDev }),
          ...(urlProd && { production: urlProd }),
        },
      });
      addToast(t`Service "${name}" created`);
      setName('');
      setType('BACKEND');
      setDescription('');
      setSelectedServerId('');
      setSelectedTechs([]);
      setNewTechName('');
      setUrlLocal('');
      setUrlDev('');
      setUrlProd('');
      onOpenChange(false);
    } catch {
      addToast(t`Failed to create service`, 'error');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto scrollbar-subtle">
        <DialogHeader>
          <div className="flex items-center gap-3">
            {(() => {
              const st = SERVICE_TYPES.find((s) => s.value === type) || SERVICE_TYPES[0];
              return (
                <motion.div
                  key={type}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', st.bg)}
                >
                  <st.icon size={20} weight="duotone" className={st.color} />
                </motion.div>
              );
            })()}
            <div>
              <DialogTitle>{t`Add Service`}</DialogTitle>
              <DialogDescription>{t`Add a new service to this project.`}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Name */}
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

          {/* Service Type Grid */}
          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Type`}</label>
            <div className="grid grid-cols-4 gap-2">
              {SERVICE_TYPES.map((st) => {
                const isSelected = type === st.value;
                return (
                  <button
                    key={st.value}
                    type="button"
                    onClick={() => setType(st.value)}
                    className={cn(
                      'relative flex flex-col items-center gap-1.5 rounded-lg border p-2.5 text-xs font-medium transition-colors',
                      isSelected
                        ? 'border-transparent text-foreground'
                        : 'border-border hover:bg-muted/50 text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {isSelected && (
                      <motion.div
                        layoutId="service-type-bg"
                        className={cn('absolute inset-0 rounded-lg ring-2', st.bg, st.ring)}
                        transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                      />
                    )}
                    <st.icon size={20} weight={isSelected ? 'duotone' : 'regular'} className={cn('relative', isSelected ? st.color : '')} />
                    <span className="relative">{st.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Description`}</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className={cn(inputClass, 'h-auto')}
              placeholder={t`Optional...`}
            />
          </div>

          {/* Tech Stack */}
          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Tech Stack`}</label>
            {/* Selected tags */}
            {selectedTechs.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedTechs.map((tech) => (
                  <span
                    key={tech}
                    className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
                  >
                    {tech}
                    <button
                      type="button"
                      onClick={() => setSelectedTechs((prev) => prev.filter((t) => t !== tech))}
                      className="hover:text-primary/70 transition-colors"
                    >
                      <X size={10} />
                    </button>
                  </span>
                ))}
              </div>
            )}
            {/* Available tags + inline add */}
            <div className="flex flex-wrap gap-1.5">
              {techStacks
                ?.filter((ts) => !selectedTechs.includes(ts.name))
                .map((ts) => (
                  <button
                    key={ts.id}
                    type="button"
                    onClick={() => setSelectedTechs((prev) => [...prev, ts.name])}
                    className="rounded-md border border-border/50 px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground hover:bg-primary/5"
                  >
                    {ts.name}
                  </button>
                ))}
              {/* Inline create */}
              <div className="inline-flex items-center gap-1">
                <input
                  type="text"
                  value={newTechName}
                  onChange={(e) => setNewTechName(e.target.value)}
                  onKeyDown={async (e) => {
                    if (e.key === 'Enter' && newTechName.trim() && workspaceId) {
                      e.preventDefault();
                      try {
                        await createTechStack.mutateAsync({ workspaceId, name: newTechName.trim() });
                        setSelectedTechs((prev) => [...prev, newTechName.trim()]);
                        setNewTechName('');
                      } catch {
                        addToast(t`Failed to add tech`, 'error');
                      }
                    }
                  }}
                  className="h-6 w-24 rounded-md border border-dashed border-border/50 bg-transparent px-2 text-xs placeholder:text-muted-foreground/30 focus:border-primary/50 focus:outline-none"
                  placeholder={t`Add new...`}
                />
                {newTechName.trim() && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!workspaceId) return;
                      try {
                        await createTechStack.mutateAsync({ workspaceId, name: newTechName.trim() });
                        setSelectedTechs((prev) => [...prev, newTechName.trim()]);
                        setNewTechName('');
                      } catch {
                        addToast(t`Failed to add tech`, 'error');
                      }
                    }}
                    className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-primary transition-colors hover:bg-primary/20"
                  >
                    <PlusIcon size={10} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Advanced toggle */}
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="text-muted-foreground hover:text-foreground flex w-full items-center gap-2 text-xs font-medium transition-colors"
          >
            <motion.span
              animate={{ rotate: showAdvanced ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <CaretDown size={14} />
            </motion.span>
            {t`Infrastructure & URLs`}
            <span className="bg-border h-px flex-1" />
          </button>

          {showAdvanced && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="space-y-4 overflow-hidden"
            >
              {/* Server selection */}
              <div className="space-y-2">
                {servers && servers.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="text-muted-foreground text-xs font-medium">{t`Select Server`}</label>
                    <select
                      value={selectedServerId}
                      onChange={(e) => handleServerSelect(e.target.value)}
                      className={inputClass}
                    >
                      <option value="">{t`None — enter manually`}</option>
                      {servers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.ip_address}) — {s.provider}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* URLs with colored env dots */}
              <div className="space-y-2">
                <label className="text-muted-foreground text-xs font-medium">{t`URLs`}</label>
                {[
                  { key: 'local', label: 'Local', value: urlLocal, set: setUrlLocal, placeholder: 'http://localhost:3000' },
                  { key: 'dev', label: 'Dev', value: urlDev, set: setUrlDev, placeholder: 'https://dev.example.com' },
                  { key: 'production', label: 'Prod', value: urlProd, set: setUrlProd, placeholder: 'https://example.com' },
                ].map((url) => (
                  <div key={url.key} className="flex items-center gap-2">
                    <div className="flex w-16 shrink-0 items-center gap-1.5">
                      <span className={cn('h-2 w-2 rounded-full', envDots[url.key])} />
                      <span className="text-muted-foreground text-xs">{url.label}</span>
                    </div>
                    <input
                      type="url"
                      value={url.value}
                      onChange={(e) => url.set(e.target.value)}
                      className={cn(inputClass, 'flex-1')}
                      placeholder={url.placeholder}
                    />
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Actions */}
          <div className="border-border flex items-center justify-between border-t pt-4">
            <p className="text-muted-foreground/50 text-xs">
              {name.trim() ? t`Ready to create` : t`Enter a name to continue`}
            </p>
            <div className="flex gap-3">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                {t`Cancel`}
              </Button>
              <Button type="submit" disabled={!name.trim() || createService.isPending}>
                {createService.isPending ? t`Creating...` : t`Create Service`}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
