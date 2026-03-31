import { useCallback, useState } from 'react';

import { t } from '@lingui/macro';
import { motion } from 'framer-motion';
import {
  ArrowSquareOutIcon,
  BrowserIcon,
  CheckIcon,
  CopyIcon,
  DatabaseIcon,
  GearIcon,
  GlobeIcon,
  HardDriveIcon,
  LightningIcon,
  PencilSimpleIcon,
  PuzzlePieceIcon,
  QueueIcon,
  TerminalIcon,
} from '@phosphor-icons/react';

import { cn } from '@frontend/lib/utils';
import { useToastStore } from '@frontend/stores/toast';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import type { ProjectService } from '@frontend/types/project';

import { EditUrlsDialog } from '../_dialog/EditUrlsDialog';
import { CredentialsViewer } from './CredentialsViewer';
import { EnvViewer } from './EnvViewer';
import { VaultGate } from './VaultGate';

type Props = {
  service: ProjectService;
  projectId: string;
};

const serviceTypeIcon: Record<string, React.ElementType> = {
  BACKEND: HardDriveIcon, FRONTEND: BrowserIcon, WORKER: GearIcon, DATABASE: DatabaseIcon,
  CACHE: LightningIcon, QUEUE: QueueIcon, GATEWAY: GlobeIcon, OTHER: PuzzlePieceIcon,
};

const serviceTypeColor: Record<string, { bg: string; text: string }> = {
  BACKEND: { bg: 'bg-blue-500/10', text: 'text-blue-400' },
  FRONTEND: { bg: 'bg-emerald-500/10', text: 'text-emerald-400' },
  WORKER: { bg: 'bg-amber-500/10', text: 'text-amber-400' },
  DATABASE: { bg: 'bg-violet-500/10', text: 'text-violet-400' },
  CACHE: { bg: 'bg-rose-500/10', text: 'text-rose-400' },
  QUEUE: { bg: 'bg-orange-500/10', text: 'text-orange-400' },
  GATEWAY: { bg: 'bg-cyan-500/10', text: 'text-cyan-400' },
  OTHER: { bg: 'bg-slate-500/10', text: 'text-slate-400' },
};

const ENVIRONMENTS = ['local', 'dev', 'production'] as const;
const ENV_LABELS: Record<string, string> = {
  local: 'Local',
  dev: 'Dev',
  production: 'Production',
};

const envColors: Record<string, { dot: string; bg: string }> = {
  local: { dot: 'bg-slate-400', bg: 'bg-slate-400/10' },
  dev: { dot: 'bg-amber-400', bg: 'bg-amber-400/10' },
  production: { dot: 'bg-emerald-400', bg: 'bg-emerald-400/10' },
};

export const ServiceDetailPanel = ({ service, projectId }: Props) => {
  const [copied, setCopied] = useState(false);
  const [showEditUrls, setShowEditUrls] = useState(false);
  const [activeEnv, setActiveEnv] = useState<string>('local');
  const addToast = useToastStore((s) => s.addToast);

  const copyToClipboard = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    addToast(t`Copied to clipboard`);
    setTimeout(() => setCopied(false), 2000);
  }, [addToast]);

  const urls = service.urls as Record<string, string> | undefined;
  const hasAnyUrl = urls && ENVIRONMENTS.some((env) => urls[env]);

  return (
    <div className="flex min-h-full flex-col">
      {/* Header with gradient accent */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="border-border/30 relative overflow-hidden rounded-b-2xl border-b bg-gradient-to-b from-transparent to-muted/20 px-6 pb-4 pt-5"
      >
        <div className="flex items-center gap-4">
          <div className={cn('flex h-12 w-12 items-center justify-center rounded-2xl shadow-sm', (serviceTypeColor[service.type] || serviceTypeColor.OTHER).bg)}>
            {(() => { const Icon = serviceTypeIcon[service.type] || PuzzlePieceIcon; return <Icon size={22} weight="duotone" className={(serviceTypeColor[service.type] || serviceTypeColor.OTHER).text} />; })()}
          </div>
          <div>
            <h2 className="font-display text-xl font-bold">{service.name}</h2>
            <div className="mt-0.5 flex items-center gap-2">
              <span className={cn('text-xs font-medium uppercase tracking-wider', (serviceTypeColor[service.type] || serviceTypeColor.OTHER).text)}>
                {service.type}
              </span>
              {service.tech_stack.length > 0 && (
                <span className="text-muted-foreground/40 text-xs">·</span>
              )}
              {service.tech_stack.length > 0 && (
                <span className="text-muted-foreground/60 text-xs">
                  {service.tech_stack.slice(0, 3).join(', ')}
                  {service.tech_stack.length > 3 && ` +${service.tech_stack.length - 3}`}
                </span>
              )}
            </div>
          </div>
        </div>
        {service.description && (
          <p className="text-muted-foreground mt-3 text-sm">{service.description}</p>
        )}
      </motion.div>

      <div className="flex-1 space-y-4 px-6 pb-6">

      {/* SSH command + Tech stack badges */}
      {(service.ssh_command || service.tech_stack.length > 0 || service.server_info) && (
        <div className="space-y-3">
          {service.server_info && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>{t`Server:`}</span>
              <span className="font-medium text-foreground">{service.server_info}</span>
            </div>
          )}
          {service.ssh_command && (
            <div className="group flex items-center gap-2">
              <TerminalIcon size={14} className="text-emerald-400 shrink-0" />
              <code className="bg-muted/40 border-border/30 flex-1 rounded-lg border px-3 py-2 font-mono text-[11px]">
                {service.ssh_command}
              </code>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                onClick={() => copyToClipboard(service.ssh_command!)}
              >
                {copied ? (
                  <CheckIcon size={14} className="text-success" />
                ) : (
                  <CopyIcon size={14} />
                )}
              </Button>
            </div>
          )}
          {service.tech_stack.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {service.tech_stack.map((tech) => (
                <Badge key={tech} variant="secondary" className="text-[10px] px-2 py-0.5">
                  {tech}
                </Badge>
              ))}
            </div>
          )}
        </div>
      )}

      {/* URLs */}
      <motion.div
        className="border-border/50 rounded-xl border px-4 py-3 transition-colors hover:border-border"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.25 }}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">{t`URLs`}</h3>
          <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground" onClick={() => setShowEditUrls(true)}>
            <PencilSimpleIcon size={12} />
            {hasAnyUrl ? t`Edit` : t`Add URLs`}
          </Button>
        </div>
        {hasAnyUrl ? (
          <div className="mt-3 space-y-1">
            {ENVIRONMENTS.map((env) => {
              const url = urls?.[env];
              if (!url) return null;
              const colors = envColors[env] || envColors.local;
              return (
                <div key={env} className="-mx-2 flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-muted/30">
                  <div className="flex w-24 shrink-0 items-center gap-1.5">
                    <span className={cn('h-2 w-2 rounded-full', colors.dot)} />
                    <span className="text-muted-foreground font-mono text-xs">
                      {ENV_LABELS[env]}
                    </span>
                  </div>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary group flex items-center gap-1.5 truncate hover:underline"
                  >
                    <span className="truncate">{url}</span>
                    <ArrowSquareOutIcon size={12} className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                  </a>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-muted-foreground/40 mt-2 text-xs">{t`No URLs configured yet`}</p>
        )}
        <EditUrlsDialog
          open={showEditUrls}
          onOpenChange={setShowEditUrls}
          projectId={projectId}
          serviceId={service.id}
          currentUrls={(urls || {}) as Record<string, string>}
        />
      </motion.div>

      {/* Secrets — environment tabs + .env & credentials */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.25 }}
      >
        <VaultGate>
          {/* Environment tab switcher */}
          <div className="mb-4 space-y-2">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/40">{t`Environment`}</span>
          <div className="flex items-center gap-1 rounded-xl border border-border/30 bg-muted/20 p-1">
            {ENVIRONMENTS.map((env) => {
              const colors = envColors[env] || envColors.local;
              const isActive = activeEnv === env;
              return (
                <button
                  key={env}
                  type="button"
                  onClick={() => setActiveEnv(env)}
                  className={cn(
                    'relative z-10 flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors',
                    isActive
                      ? 'text-foreground'
                      : 'text-muted-foreground/50 hover:text-muted-foreground'
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="env-tab-bg"
                      className="absolute inset-0 rounded-lg border border-border/50 bg-background shadow-md"
                      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                    />
                  )}
                  <span className={cn(
                    'relative h-2 w-2 rounded-full transition-shadow',
                    colors.dot,
                    isActive && 'shadow-[0_0_6px] shadow-current'
                  )} />
                  <span className="relative">{ENV_LABELS[env]}</span>
                </button>
              );
            })}
          </div>
          </div>

          {/* .env + Credentials for active environment */}
          <motion.div
            key={activeEnv}
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-3"
          >
            <div className="border-border/50 rounded-xl border px-4 py-3 transition-colors hover:border-border">
              <div className="mb-2 flex items-center gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t`.env`}</h3>
                <span className={cn('h-1 w-1 rounded-full', (envColors[activeEnv] || envColors.local).dot)} />
                <span className="text-[10px] text-muted-foreground/40">{ENV_LABELS[activeEnv]}</span>
              </div>
              <EnvViewer service={service} projectId={projectId} environment={activeEnv} />
            </div>

            <div className="border-border/50 rounded-xl border px-4 py-3 transition-colors hover:border-border">
              <div className="mb-2 flex items-center gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t`Credentials`}</h3>
                <span className={cn('h-1 w-1 rounded-full', (envColors[activeEnv] || envColors.local).dot)} />
                <span className="text-[10px] text-muted-foreground/40">{ENV_LABELS[activeEnv]}</span>
              </div>
              <CredentialsViewer service={service} projectId={projectId} environment={activeEnv} />
            </div>
          </motion.div>
        </VaultGate>
      </motion.div>
      </div>
    </div>
  );
};
