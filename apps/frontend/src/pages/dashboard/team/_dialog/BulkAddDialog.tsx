import { useState } from 'react';

import { t } from '@lingui/macro';
import { UsersThree } from '@phosphor-icons/react';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { useBulkCreateMembers } from '@frontend/hooks/useWorkspace';
import { useToastStore } from '@frontend/stores/toast';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
};

type ParsedMember = {
  username: string;
  password: string;
  displayName?: string;
};

function parseCsv(text: string): ParsedMember[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [username, password, displayName] = line.split(',').map((s) => s.trim());
      return { username, password, displayName: displayName || undefined };
    })
    .filter((m) => m.username && m.password);
}

export const BulkAddDialog = ({ open, onOpenChange, workspaceId }: Props) => {
  const addToast = useToastStore((s) => s.addToast);
  const [csvText, setCsvText] = useState('');
  const [preview, setPreview] = useState<ParsedMember[] | null>(null);
  const bulkCreate = useBulkCreateMembers();

  const parsed = parseCsv(csvText);

  const handleCreate = async () => {
    if (!preview) return;
    try {
      await bulkCreate.mutateAsync({ workspaceId, members: preview });
      addToast(t`${preview.length} members created`);
      setCsvText('');
      setPreview(null);
      onOpenChange(false);
    } catch {
      addToast(t`Failed to create members`, 'error');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) setPreview(null); onOpenChange(v); }}>
      <DialogContent className="max-w-lg gap-0 overflow-hidden p-0">
        {/* Header */}
        <DialogHeader className="px-5 pt-5 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
              <UsersThree size={18} weight="duotone" className="text-primary" />
            </div>
            <div>
              <DialogTitle>{t`Bulk Add Members`}</DialogTitle>
              <p className="text-muted-foreground/60 mt-0.5 text-xs">
                {t`One per line: username,password,displayName`}
              </p>
            </div>
          </div>
        </DialogHeader>

        {!preview ? (
          <>
            {/* CSV Input */}
            <div className="px-5 py-4">
              <div className="overflow-hidden rounded-xl border border-white/[0.06] bg-slate-950">
                <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.03] px-3 py-1.5">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <span className="h-2 w-2 rounded-full bg-white/10" />
                      <span className="h-2 w-2 rounded-full bg-white/10" />
                      <span className="h-2 w-2 rounded-full bg-white/10" />
                    </div>
                    <span className="text-[10px] text-white/30">
                      members.csv · {parsed.length} {parsed.length === 1 ? 'member' : 'members'} parsed
                    </span>
                  </div>
                </div>
                <textarea
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  rows={8}
                  className="scrollbar-subtle w-full resize-none bg-transparent px-4 py-3 font-mono text-xs leading-6 text-white/90 placeholder:text-white/20 focus:outline-none"
                  placeholder={`john.doe,Pass1234,John Doe\njane.smith,Pass5678,Jane Smith\nalex,SecurePass99`}
                  autoFocus
                  spellCheck={false}
                />
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-border/30 bg-muted/5 px-5 py-3">
              <p className="text-muted-foreground/40 text-[10px]">
                {parsed.length > 0 ? t`${parsed.length} valid members ready` : t`Enter CSV data above`}
              </p>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                  {t`Cancel`}
                </Button>
                <Button size="sm" disabled={parsed.length === 0} onClick={() => setPreview(parsed)}>
                  {t`Preview`}
                </Button>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Preview table */}
            <div className="px-5 py-4">
              <div className="max-h-[300px] overflow-auto rounded-xl border border-border/50">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-border/30 bg-muted/20 border-b text-left">
                      <th className="px-3 py-2 text-xs font-medium text-muted-foreground">{t`Username`}</th>
                      <th className="px-3 py-2 text-xs font-medium text-muted-foreground">{t`Display Name`}</th>
                      <th className="px-3 py-2 text-xs font-medium text-muted-foreground">{t`Role`}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((m, i) => (
                      <tr key={i} className="border-border/20 border-b last:border-0">
                        <td className="px-3 py-2 font-mono text-xs font-medium">{m.username}</td>
                        <td className="text-muted-foreground px-3 py-2 text-xs">{m.displayName || '—'}</td>
                        <td className="px-3 py-2">
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">MEMBER</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-border/30 bg-muted/5 px-5 py-3">
              <p className="text-muted-foreground/40 text-[10px]">
                {t`${preview.length} members will be created as MEMBER role`}
              </p>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setPreview(null)}>
                  {t`Back`}
                </Button>
                <Button size="sm" onClick={handleCreate} disabled={bulkCreate.isPending} className="gap-1.5">
                  <UsersThree size={12} />
                  {bulkCreate.isPending ? t`Creating...` : t`Create ${preview.length} Members`}
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
