'use client';

import { useEffect, useState } from 'react';
import { RotateCcw, ZoomIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Kbd } from './Kbd';
import { useUiScale } from '@/components/providers/ui-scale';
import { SCALE_DEFAULT, SCALE_OPTIONS } from '../lib/uiScale';
import { SelectField } from './fields';
import { Panel } from './ui';

/** Settings: the interface scale, with the keyboard shortcuts written for this computer (⌘ on a Mac, Ctrl elsewhere). */
export function InterfaceScalePanel() {
  const { scale, setScale } = useUiScale();
  const [mod, setMod] = useState('Ctrl');
  useEffect(() => { if (/Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent)) setMod('⌘'); }, []);
  return <Panel><div className="p-(--wl-pad)">
    <div className="mb-3 flex items-start justify-between gap-3"><div><h2 className="text-[1.05rem] font-medium">Interface scale</h2><p className="text-xs text-muted-foreground">Make everything larger or smaller. Saved on this device.</p></div><ZoomIn className="text-primary" aria-hidden /></div>
    <div className="flex flex-wrap items-end gap-2">
      <SelectField className="w-36" label="Scale" value={String(scale)} onValueChange={value => setScale(Number(value))} options={SCALE_OPTIONS.map(option => ({ value: String(option), label: `${option}%${option === SCALE_DEFAULT ? ' (default)' : ''}` }))} />
      <Button variant="outline" className="h-10" disabled={scale === SCALE_DEFAULT} onClick={() => setScale(SCALE_DEFAULT)}><RotateCcw data-icon="inline-start" />Reset to 100%</Button>
    </div>
    <p className="mt-3 text-xs text-muted-foreground">Shortcuts: <Kbd>{mod}</Kbd> <Kbd>+</Kbd> larger · <Kbd>{mod}</Kbd> <Kbd>−</Kbd> smaller · <Kbd>{mod}</Kbd> <Kbd>0</Kbd> reset. They replace the browser&apos;s own zoom while the app is open.</p>
  </div></Panel>;
}
