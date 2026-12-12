'use client';

import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type Announcements, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, Check, GripVertical, LayoutTemplate, Minus, MoveDiagonal2, Plus, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { GRID_COLUMNS, HEIGHT_MAX, HEIGHT_MIN, HEIGHT_STEP, clampHeight, clampWidth, isDefaultLayout, mergeOrder, moveSection, pruneSizes, readLayouts, withSize, writeLayout, type PageLayout, type WidgetSize } from '../lib/layout';
import { WidgetHeightContext } from './WidgetHeight';
import { rem } from './ui';

/** One widget: a card, chart, table or panel. `w` is its default width in columns of the 12-column grid. */
export type Section = { id: string; label: string; node: ReactNode; w?: number };

// Static class names, so Tailwind can see them. Below the large breakpoint small widgets pair up and the rest stack.
const SPAN: Record<number, string> = { 2: 'lg:col-span-2', 3: 'lg:col-span-3', 4: 'lg:col-span-4', 5: 'lg:col-span-5', 6: 'lg:col-span-6', 7: 'lg:col-span-7', 8: 'lg:col-span-8', 9: 'lg:col-span-9', 10: 'lg:col-span-10', 11: 'lg:col-span-11', 12: 'lg:col-span-12' };
const spanClass = (w: number) => cn(w <= 4 ? 'col-span-12 sm:col-span-6' : 'col-span-12', SPAN[w]);
const GRID = 'grid grid-cols-12 gap-(--wl-gap)';

/**
 * A page's widgets on a 12-column grid, flowing left to right and top to bottom in the person's order. Arranging is a
 * mode ("Customize layout") so nothing moves by accident. In it every widget can be dragged to a new place and resized
 * (drag its corner, or use the width and height buttons; with the keyboard, focus the corner handle and use the arrow
 * keys). The layout is saved per page on this device, and "Reset layout" restores the default. Rearranging or resizing
 * never changes any data.
 */
export function ArrangeableSections({ page, sections }: { page: string; sections: Section[] }) {
  const defaults = useMemo(() => sections.map(section => section.id), [sections]);
  const defaultWidth = useMemo(() => new Map(sections.map(section => [section.id, clampWidth(section.w ?? GRID_COLUMNS)])), [sections]);
  const [saved, setSaved] = useState<PageLayout | undefined>(() => readLayouts()[page]);
  const [arranging, setArranging] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const grid = useRef<HTMLOListElement>(null);
  const order = mergeOrder(saved?.order, defaults);
  const sizes = pruneSizes(saved?.sizes ?? {}, defaults);
  const byId = new Map(sections.map(section => [section.id, section]));
  const custom = !isDefaultLayout({ order, sizes }, defaults);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const commit = (next: PageLayout) => { const isDefault = isDefaultLayout(next, defaults); setSaved(isDefault ? undefined : next); writeLayout(page, isDefault ? null : next); };
  const move = (id: string, index: number) => { const next = moveSection(order, id, index); if (next !== order) commit({ order: next, sizes }); };
  const resize = (id: string, change: WidgetSize) => commit({ order, sizes: withSize(sizes, id, change, defaultWidth.get(id) ?? GRID_COLUMNS) });
  const widthOf = (id: string) => clampWidth(sizes[id]?.w ?? defaultWidth.get(id) ?? GRID_COLUMNS);
  const label = (id: unknown) => byId.get(String(id))?.label ?? 'widget';
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up the ${label(active.id)} section.`,
    onDragOver: ({ active, over }) => (over ? `${label(active.id)} is over position ${order.indexOf(String(over.id)) + 1} of ${order.length}.` : `${label(active.id)} is not over a position.`),
    onDragEnd: ({ active, over }) => (over ? `Dropped ${label(active.id)} at position ${order.indexOf(String(over.id)) + 1} of ${order.length}.` : `${label(active.id)} was put back.`),
    onDragCancel: ({ active }) => `Moving ${label(active.id)} was cancelled.`
  };
  const onDragEnd = ({ active, over }: DragEndEvent) => { setActiveId(null); if (over) move(String(active.id), order.indexOf(String(over.id))); };

  const widget = (id: string, arrangingNow: boolean, index: number) => {
    const section = byId.get(id)!;
    const height = sizes[id]?.h ?? null;
    const content = <WidgetHeightContext.Provider value={height}>{section.node}</WidgetHeightContext.Provider>;
    return arrangingNow
      ? <SortableWidget key={id} section={section} index={index} count={order.length} width={widthOf(id)} height={height} grid={grid} onMove={move} onResize={resize}>{content}</SortableWidget>
      : <div key={id} data-section={id} className={cn(spanClass(widthOf(id)), 'min-w-0', height === null ? '[&>*]:h-full [&>*]:!mb-0' : 'overflow-auto [&>*]:min-h-full [&>*]:!mb-0')} style={height === null ? undefined : { height: rem(height * 16) }}>{content}</div>;
  };

  return <div data-layout-page={page}>
    <div className="no-print mb-3 flex flex-wrap items-center justify-end gap-2">
      {arranging && <p className="mr-auto text-sm text-muted-foreground" role="status">Drag a widget by its handle to move it, drag its corner to resize it, or use the buttons. Saved on this device.</p>}
      {arranging && custom && <Button size="sm" variant="ghost" onClick={() => commit({ order: defaults, sizes: {} })}><RotateCcw data-icon="inline-start" />Reset layout</Button>}
      <Button size="sm" variant={arranging ? 'default' : 'ghost'} aria-pressed={arranging} onClick={() => setArranging(value => !value)}>
        {arranging ? <Check data-icon="inline-start" /> : <LayoutTemplate data-icon="inline-start" />}{arranging ? 'Done arranging' : 'Customize layout'}
      </Button>
    </div>
    {arranging
      ? <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={({ active }) => setActiveId(String(active.id))} onDragEnd={onDragEnd} onDragCancel={() => setActiveId(null)}
          accessibility={{ announcements, screenReaderInstructions: { draggable: 'To move this widget, press Space. Use the arrow keys to move it, Space to drop it, or Escape to cancel.' } }}>
          <SortableContext items={order} strategy={rectSortingStrategy}>
            <ol ref={grid} className={cn(GRID, 'm-0 list-none p-0')} aria-label="Page sections">{order.map((id, index) => widget(id, true, index))}</ol>
          </SortableContext>
          <DragOverlay>{activeId ? <div className="rounded-3xl border-2 border-primary bg-card px-4 py-3 text-sm font-semibold shadow-lg">{label(activeId)}</div> : null}</DragOverlay>
        </DndContext>
      : <div className={GRID}>{order.map((id, index) => widget(id, false, index))}</div>}
  </div>;
}

function SortableWidget({ section, index, count, width, height, grid, onMove, onResize, children }: {
  section: Section; index: number; count: number; width: number; height: number | null; grid: React.RefObject<HTMLOListElement | null>;
  onMove: (id: string, index: number) => void; onResize: (id: string, change: WidgetSize) => void; children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  const box = useRef<HTMLLIElement | null>(null);
  // While dragging the corner the size follows the pointer; it is saved when the pointer is released.
  const [draft, setDraft] = useState<WidgetSize | null>(null);
  const shownWidth = draft?.w ?? width;
  const shownHeight = draft?.h !== undefined ? draft.h : height;

  const startResize = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const li = box.current; const container = grid.current; if (!li || !container) return;
    event.preventDefault(); event.stopPropagation();
    const handle = event.currentTarget; handle.setPointerCapture(event.pointerId);
    const rect = li.getBoundingClientRect(); const gridRect = container.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(container).columnGap) || 0;
    const column = (gridRect.width + gap) / GRID_COLUMNS; // one column plus its gap
    const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    let latest: WidgetSize = {};
    const move = (e: PointerEvent) => {
      latest = { w: clampWidth((e.clientX - rect.left + gap) / column), h: clampHeight((e.clientY - rect.top) / rootPx) };
      setDraft(latest);
    };
    const done = () => { handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', done); handle.removeEventListener('pointercancel', done); setDraft(null); if (latest.w !== undefined) onResize(section.id, latest); };
    handle.addEventListener('pointermove', move); handle.addEventListener('pointerup', done); handle.addEventListener('pointercancel', done);
  };
  const resizeKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = { ArrowRight: { w: width + 1 }, ArrowLeft: { w: width - 1 }, ArrowDown: { h: (height ?? 20) + 4 }, ArrowUp: { h: (height ?? 20) - 4 } }[event.key];
    if (step) { event.preventDefault(); onResize(section.id, step); }
  };

  return <li ref={node => { setNodeRef(node); box.current = node; }} data-section={section.id} data-width={shownWidth} style={{ transform: CSS.Translate.toString(transform), transition, height: shownHeight === null ? undefined : rem(shownHeight * 16) }}
    className={cn(spanClass(shownWidth), 'relative flex min-w-0 flex-col rounded-3xl border-2 border-dashed border-primary/40 bg-background/40 p-1.5', isDragging && 'opacity-40')}>
    <div className="mb-1.5 flex flex-wrap items-center gap-1 px-0.5">
      <Button ref={setActivatorNodeRef} variant="ghost" size="icon-xs" className="cursor-grab touch-none active:cursor-grabbing" aria-label={`Drag the ${section.label} section`} {...attributes} {...listeners}><GripVertical /></Button>
      <p className="min-w-0 flex-1 truncate text-xs font-semibold">{section.label}</p>
      <span className="flex items-center" role="group" aria-label={`${section.label} width`}>
        <Button variant="ghost" size="icon-xs" disabled={shownWidth <= 2} onClick={() => onResize(section.id, { w: width - 1 })} aria-label={`Make the ${section.label} section narrower`}><Minus /></Button>
        <span className="min-w-9 text-center text-[0.6875rem] tabular-nums text-muted-foreground" aria-live="polite">{shownWidth}/12</span>
        <Button variant="ghost" size="icon-xs" disabled={shownWidth >= GRID_COLUMNS} onClick={() => onResize(section.id, { w: width + 1 })} aria-label={`Make the ${section.label} section wider`}><Plus /></Button>
      </span>
      <span className="flex items-center" role="group" aria-label={`${section.label} height`}>
        <Button variant="ghost" size="icon-xs" disabled={height !== null && height <= HEIGHT_MIN} onClick={() => onResize(section.id, { h: (height ?? 20) - 4 })} aria-label={`Make the ${section.label} section shorter`}><Minus /></Button>
        <span className="min-w-9 text-center text-[0.6875rem] tabular-nums text-muted-foreground" aria-live="polite">{shownHeight === null ? 'Auto' : `${shownHeight}rem`}</span>
        <Button variant="ghost" size="icon-xs" disabled={height !== null && height >= HEIGHT_MAX} onClick={() => onResize(section.id, { h: (height ?? 20) + 4 })} aria-label={`Make the ${section.label} section taller`}><Plus /></Button>
        {height !== null && <Button variant="ghost" size="icon-xs" onClick={() => onResize(section.id, { h: undefined })} aria-label={`Fit the ${section.label} section to its content`}><RotateCcw /></Button>}
      </span>
      <Button variant="ghost" size="icon-xs" disabled={index === 0} onClick={() => onMove(section.id, index - 1)} aria-label={`Move the ${section.label} section up`}><ArrowUp /></Button>
      <Button variant="ghost" size="icon-xs" disabled={index === count - 1} onClick={() => onMove(section.id, index + 1)} aria-label={`Move the ${section.label} section down`}><ArrowDown /></Button>
    </div>
    {/* The real widget, switched off while arranging so a click or key never reaches it. */}
    <div className="pointer-events-none min-h-0 flex-1 overflow-hidden select-none [&>*]:h-full [&>*]:!mb-0" aria-hidden inert><WidgetHeightContext.Provider value={shownHeight}>{children}</WidgetHeightContext.Provider></div>
    <button type="button" onPointerDown={startResize} onKeyDown={resizeKey} aria-label={`Resize the ${section.label} section. Arrow keys change its width and height.`} title="Drag to resize"
      className="absolute right-0.5 bottom-0.5 z-10 grid size-6 cursor-nwse-resize touch-none place-items-center rounded-md border bg-card text-muted-foreground hover:text-foreground focus-visible:outline-2"><MoveDiagonal2 className="size-3.5" /></button>
  </li>;
}
