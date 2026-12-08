'use client';

import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusChip } from './StatusChip';

/** An inline status dropdown that reads as its chip (the arrow is hidden when printing). */
export function StatusSelect({ value, options, onChange, label }: { value: string; options: readonly string[]; onChange: (value: string) => void; label: string }) {
  return <Select value={value} onValueChange={onChange}>
    <SelectTrigger size="sm" aria-label={label} className="h-auto w-auto shrink-0 gap-1 border-0 bg-transparent px-1 py-0.5 shadow-none hover:bg-accent dark:bg-transparent dark:hover:bg-accent">
      <SelectValue><StatusChip label={value} /></SelectValue>
    </SelectTrigger>
    <SelectContent position="popper"><SelectGroup>{options.map(item => <SelectItem key={item} value={item}><StatusChip label={item} /></SelectItem>)}</SelectGroup></SelectContent>
  </Select>;
}
