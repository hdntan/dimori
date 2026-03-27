import { useCallback, useState } from 'react';

import { t } from '@lingui/macro';
import { CheckIcon, CopyIcon, TerminalIcon } from '@phosphor-icons/react';
import { motion } from 'framer-motion';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@frontend/components/Tabs';
import type { ProjectService } from '@frontend/types/project';

import { EnvironmentTab } from './EnvironmentTab';

type Props = {
  service: ProjectService;
  projectId: string;
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' } },
};

export const ServiceDetailPanel = ({ service, projectId }: Props) => {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, []);

  return (
    <motion.div
      className="p-6"
      variants={stagger}
      initial="hidden"
      animate="show"
    >
      <motion.div className="mb-6" variants={fadeUp}>
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-bold">{service.name}</h2>
          <Badge variant="secondary">{service.type}</Badge>
        </div>
        {service.description && (
          <p className="text-muted-foreground mt-1 text-sm">{service.description}</p>
        )}
      </motion.div>

      {(service.server_info || service.ssh_command || service.tech_stack.length > 0) && (
        <motion.div
          className="border-border bg-muted/30 mb-6 space-y-3 rounded-lg border p-4"
          variants={fadeUp}
        >
          {service.server_info && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground min-w-[52px]">{t`Server:`}</span>
              <span className="font-medium">{service.server_info}</span>
            </div>
          )}
          {service.ssh_command && (
            <div className="flex items-center gap-2 text-sm">
              <TerminalIcon size={16} className="text-muted-foreground shrink-0" />
              <code className="bg-muted flex-1 rounded px-2 py-1.5 font-mono text-xs">
                {service.ssh_command}
              </code>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0"
                onClick={() => copyToClipboard(service.ssh_command!)}
              >
                {copied ? (
                  <motion.span
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    className="text-emerald-500"
                  >
                    <CheckIcon size={14} />
                  </motion.span>
                ) : (
                  <CopyIcon size={14} />
                )}
              </Button>
            </div>
          )}
          {service.tech_stack.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {service.tech_stack.map((tech) => (
                <Badge key={tech} variant="secondary" className="text-xs">
                  {tech}
                </Badge>
              ))}
            </div>
          )}
        </motion.div>
      )}

      <motion.div variants={fadeUp}>
        <Tabs defaultValue="local">
          <TabsList>
            <TabsTrigger value="local">{t`Local`}</TabsTrigger>
            <TabsTrigger value="dev">{t`Dev`}</TabsTrigger>
            <TabsTrigger value="production">{t`Production`}</TabsTrigger>
          </TabsList>

          <TabsContent value="local">
            <EnvironmentTab service={service} projectId={projectId} environment="local" />
          </TabsContent>
          <TabsContent value="dev">
            <EnvironmentTab service={service} projectId={projectId} environment="dev" />
          </TabsContent>
          <TabsContent value="production">
            <EnvironmentTab service={service} projectId={projectId} environment="production" />
          </TabsContent>
        </Tabs>
      </motion.div>
    </motion.div>
  );
};
