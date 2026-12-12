'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Check, Copy, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { TRASH_RETENTION_HOURS } from '../model';
import { deleteNameMatches } from '../lib/deleteConfirm';

/** What is about to be deleted. Kept after closing so the text doesn't blank out during the exit transition. */
export type DeleteRequest = { open: boolean; title: string; kind: string; name: string; details: string; onConfirm: () => void };
export const CLOSED_DELETE: DeleteRequest = { open: false, title: '', kind: '', name: '', details: '', onConfirm: () => undefined };

/**
 * Every delete of a named item (entry, project, action, milestone, task) asks the person to type or paste its name.
 * The item still goes to the Recycle Bin for 72 hours, and the toast still offers Undo.
 */
export function ConfirmDeleteDialog({ request, onClose }: { request: DeleteRequest; onClose: () => void }) {
  const inputId = useId(); const nameId = useId(); const hintId = useId();
  const [typed, setTyped] = useState('');
  const [copied, setCopied] = useState(false);
  const nameRef = useRef<HTMLParagraphElement>(null);
  // A new request starts empty, so a name typed for one item can never confirm the next.
  useEffect(() => { if (request.open) { setTyped(''); setCopied(false); } }, [request.open, request.name]);
  const matches = deleteNameMatches(typed, request.name);

  const copy = async () => {
    try { await navigator.clipboard.writeText(request.name); setCopied(true); }
    catch {
      // Clipboard blocked: select the name so Ctrl/Cmd+C copies it.
      const node = nameRef.current; if (!node) return;
      const range = document.createRange(); range.selectNodeContents(node);
      const selection = window.getSelection(); selection?.removeAllRanges(); selection?.addRange(range);
    }
  };
  const submit = (event: FormEvent) => { event.preventDefault(); if (!matches) return; request.onConfirm(); onClose(); };

  return <AlertDialog open={request.open} onOpenChange={open => { if (!open) onClose(); }}>
    <AlertDialogContent className="data-[size=default]:max-w-[calc(100%-2rem)] data-[size=default]:sm:max-w-lg">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <AlertDialogHeader>
          <AlertDialogTitle>{request.title}</AlertDialogTitle>
          <AlertDialogDescription>{request.details} It stays in the Recycle Bin for {TRASH_RETENTION_HOURS} hours, then it is removed permanently.</AlertDialogDescription>
        </AlertDialogHeader>
        <div className="rounded-xl border bg-muted/40 p-3">
          <p className="text-xs font-medium text-muted-foreground" id={nameId}>{request.kind} to delete</p>
          <div className="mt-1 flex items-start gap-2">
            <p ref={nameRef} aria-labelledby={nameId} className="min-w-0 flex-1 text-sm font-semibold [overflow-wrap:anywhere] select-all" data-testid="delete-name">{request.name}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => void copy()} aria-label={`Copy the name "${request.name}"`}>
              {copied ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}{copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
        </div>
        <Field className="gap-1.5">
          <FieldLabel htmlFor={inputId}>Type or paste the name to confirm</FieldLabel>
          <Input id={inputId} value={typed} onChange={event => setTyped(event.target.value)} autoComplete="off" spellCheck={false} aria-describedby={hintId} autoFocus />
          <FieldDescription id={hintId} className="text-xs" aria-live="polite">{matches ? 'The name matches. You can delete it now.' : 'Delete stays disabled until the name matches exactly.'}</FieldDescription>
        </Field>
        <AlertDialogFooter>
          <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
          <Button type="submit" variant="destructive" disabled={!matches}><Trash2 data-icon="inline-start" />Delete</Button>
        </AlertDialogFooter>
      </form>
    </AlertDialogContent>
  </AlertDialog>;
}
