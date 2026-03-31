import { useState } from 'react';

import { t } from '@lingui/macro';

import { Button } from '@frontend/components/Button';
import { useToastStore } from '@frontend/stores/toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { useBulkCreateMembers } from '@frontend/hooks/useWorkspace';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
};

type ParsedMember = {
  username: string;
  password: string;
  displayName?: string;
  role: string;
};

function parseCsv(text: string): ParsedMember[] {
  const results: ParsedMember[] = [];
  const lines = text.split('\n');
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.split(',').map((p) => p.trim());
    if (parts.length < 2 || !parts[0] || !parts[1]) continue;
    results.push({
      username: parts[0],
      password: parts[1],
      displayName: parts[2] || undefined,
      role: 'MEMBER',
    });
  }
  return results;
}

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2';

export const BulkAddDialog = ({ open, onOpenChange, workspaceId }: Props) => {
  const addToast = useToastStore((s) => s.addToast);
  const [csvText, setCsvText] = useState('');
  const [preview, setPreview] = useState<ParsedMember[] | null>(null);
  const bulkCreate = useBulkCreateMembers();

  const parsed = parseCsv(csvText);

  const handlePreview = () => {
    setPreview(parsed);
  };

  const handleBack = () => {
    setPreview(null);
  };

  const handleCreate = async () => {
    if (!preview) return;
    try {
      await bulkCreate.mutateAsync({ workspaceId, members: preview });
      addToast(t`${preview.length} members created successfully`);
      setCsvText('');
      setPreview(null);
      onOpenChange(false);
    } catch {
      addToast(t`Failed to create members`, 'error');
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setPreview(null);
    }
    onOpenChange(open);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t`Bulk Add Members`}</DialogTitle>
          <DialogDescription>
            {t`Add multiple members at once using CSV format: username,password,displayName (one per line).`}
          </DialogDescription>
        </DialogHeader>

        {!preview ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="bulk-csv" className="text-sm font-medium">{t`Members (CSV)`}</label>
              <textarea
                id="bulk-csv"
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                rows={8}
                className="border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex w-full rounded-md border px-3 py-2 text-sm font-mono focus-visible:outline-none focus-visible:ring-2"
                placeholder={`john.doe,password123,John Doe\njane.smith,password456,Jane Smith`}
              />
              <p className="text-muted-foreground text-xs">
                {t`Parsed ${parsed.length} valid member(s)`}
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                {t`Cancel`}
              </Button>
              <Button onClick={handlePreview} disabled={parsed.length === 0}>
                {t`Preview`}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="border-border max-h-64 overflow-auto rounded-lg border">
              <table className="w-full">
                <thead>
                  <tr className="border-border text-muted-foreground border-b text-left text-sm">
                    <th className="px-3 py-2 font-medium">{t`Username`}</th>
                    <th className="px-3 py-2 font-medium">{t`Display Name`}</th>
                    <th className="px-3 py-2 font-medium">{t`Role`}</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map((m, i) => (
                    <tr key={i} className="border-border border-b text-sm last:border-0">
                      <td className="px-3 py-2 font-medium">{m.username}</td>
                      <td className="text-muted-foreground px-3 py-2">{m.displayName || '-'}</td>
                      <td className="px-3 py-2">{m.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={handleBack}>
                {t`Back`}
              </Button>
              <Button onClick={handleCreate} disabled={bulkCreate.isPending}>
                {bulkCreate.isPending ? t`Creating...` : t`Create ${preview.length} Members`}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
