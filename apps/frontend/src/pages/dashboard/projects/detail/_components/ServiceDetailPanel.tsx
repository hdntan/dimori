import { t } from '@lingui/macro';
import { CopyIcon, TerminalIcon } from '@phosphor-icons/react';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@frontend/components/Tabs';
import type { ProjectService } from '@frontend/types/project';

import { EnvironmentTab } from './EnvironmentTab';

type Props = {
  service: ProjectService;
  projectId: string;
};

export const ServiceDetailPanel = ({ service, projectId }: Props) => {
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="p-6">
      {/* Service header */}
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-bold">{service.name}</h2>
          <Badge variant="secondary">{service.type}</Badge>
        </div>
        {service.description && (
          <p className="text-muted-foreground mt-1 text-sm">{service.description}</p>
        )}

        <div className="mt-4 space-y-2 text-sm">
          {service.server_info && (
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">{t`Server:`}</span>
              <span>{service.server_info}</span>
            </div>
          )}
          {service.ssh_command && (
            <div className="flex items-center gap-2">
              <TerminalIcon size={16} className="text-muted-foreground" />
              <code className="bg-muted flex-1 rounded px-2 py-1 font-mono text-xs">
                {service.ssh_command}
              </code>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => copyToClipboard(service.ssh_command!)}
              >
                <CopyIcon size={14} />
              </Button>
            </div>
          )}
          {service.tech_stack.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {service.tech_stack.map((tech) => (
                <Badge key={tech} variant="secondary" className="text-xs">
                  {tech}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Environment tabs */}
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
    </div>
  );
};
