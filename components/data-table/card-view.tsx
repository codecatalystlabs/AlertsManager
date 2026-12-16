"use client"

import * as React from "react"
import { useCardLanes } from "@/hooks/data-table/use-card-lanes"
import { type Cell, type Row, flexRender } from "@tanstack/react-table"
import { useVirtualizer } from "@tanstack/react-virtual"
import { ChevronDown, ChevronRight } from "lucide-react"

import { Card, cardActiveClassName, cardInteractiveClassName } from "@/components/ui/card"
import { cn } from "@/lib/utils"

import type { DisplayItem, VirtualApi } from "./table-rows"
import {
  ACTIONS_COLUMN_ID,
  SELECT_COLUMN_ID,
  formatNumber,
  getColumnLabel,
  isSyntheticColumn,
} from "./utils"

const FIELD_LIMIT = 8

interface CardProps<TData> {
  row: Row<TData>
  cells: Cell<TData, unknown>[]
  domId: string
  selected: boolean
  active: boolean
  expanded: boolean
  clickable: boolean
  className?: string
  renderCard?: (row: Row<TData>) => React.ReactNode
  renderSubComponent?: (row: Row<TData>) => React.ReactNode
}

function RowCardImpl<TData>({
  row,
  cells,
  domId,
  selected,
  active,
  expanded,
  clickable,
  className,
  renderCard,
  renderSubComponent,
}: CardProps<TData>) {
  const [showAll, setShowAll] = React.useState(false)
  const byId = new Map(cells.map((c) => [c.column.id, c]))
  const select = byId.get(SELECT_COLUMN_ID)
  const actions = byId.get(ACTIONS_COLUMN_ID)
  const fields = cells.filter(
    (c) => !isSyntheticColumn(c.column.id) && c.column.id !== ACTIONS_COLUMN_ID && !c.column.columnDef.meta?.hideInCard
  )
  const titleCell = fields.find((c) => c.column.columnDef.meta?.cardTitle) ?? fields[0]
  const rest = fields.filter((c) => c !== titleCell)
  const shown = showAll ? rest : rest.slice(0, FIELD_LIMIT)

  return (
    <Card
      id={domId}
      data-row-id={row.id}
      data-state={selected ? "selected" : undefined}
      data-active={active || undefined}
      data-clickable={clickable || undefined}
      className={cn(
        "dt-card",
        clickable && cardInteractiveClassName,
        (selected || active) && cardActiveClassName,
        className
      )}
    >
      {renderCard ? (
        renderCard(row)
      ) : (
        <>
          <div className="flex items-start gap-2">
            {select && <div className="pt-0.5">{flexRender(select.column.columnDef.cell, select.getContext())}</div>}
            {titleCell && (
              <div className="min-w-0 flex-1 text-sm font-semibold" data-dt-cell>
                {flexRender(titleCell.column.columnDef.cell, titleCell.getContext())}
              </div>
            )}
            {actions && <div className="-mr-1 -mt-0.5 shrink-0">{flexRender(actions.column.columnDef.cell, actions.getContext())}</div>}
          </div>
          {shown.length > 0 && (
            <dl id={`${domId}-fields`} className="mt-2 grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-3 gap-y-1">
              {shown.map((cell) => (
                <React.Fragment key={cell.id}>
                  <dt className="truncate text-[11px] font-medium leading-4 text-muted-foreground">
                    {getColumnLabel(cell.column)}
                  </dt>
                  <dd className="min-w-0 truncate text-xs leading-4" data-dt-cell>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </dd>
                </React.Fragment>
              ))}
            </dl>
          )}
          {rest.length > FIELD_LIMIT && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              aria-expanded={showAll}
              aria-controls={`${domId}-fields`}
              className="mt-1.5 inline-flex items-center gap-1 rounded-sm text-[11px] font-medium text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
            >
              {showAll ? <ChevronDown className="h-3 w-3" aria-hidden /> : <ChevronRight className="h-3 w-3" aria-hidden />}
              {showAll ? "Fewer fields" : `${rest.length - FIELD_LIMIT} more fields`}
            </button>
          )}
          {expanded && renderSubComponent && <div className="mt-2 border-t pt-2">{renderSubComponent(row)}</div>}
        </>
      )}
    </Card>
  )
}

export const RowCard = React.memo(RowCardImpl) as typeof RowCardImpl

type RenderCard<TData> = (item: DisplayItem<TData>) => React.ReactNode

export function GroupCardHeader<TData>({ row, expanded }: { row: Row<TData>; expanded: boolean }) {
  const groupedCell = row.getAllCells().find((c) => c.getIsGrouped())
  return (
    <button
      type="button"
      onClick={row.getToggleExpandedHandler()}
      aria-expanded={expanded}
      className="flex w-full items-center gap-2 rounded-md border bg-muted/60 px-3 py-1.5 text-left text-xs"
      style={{ marginLeft: row.depth * 12 }}
    >
      <ChevronRight className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform", expanded && "rotate-90")} aria-hidden />
      {groupedCell && (
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{getColumnLabel(groupedCell.column)}</span>
      )}
      <span className="truncate font-medium">{String(groupedCell?.getValue() ?? "—") || "—"}</span>
      <span className="ml-auto rounded-full bg-action/10 px-1.5 text-[10px] font-semibold tabular-nums text-action">
        {formatNumber(row.getLeafRows().length)}
      </span>
    </button>
  )
}

type Line<TData> = { key: string; items: DisplayItem<TData>[]; group: boolean }

function toLines<TData>(items: DisplayItem<TData>[], lanes: number): Line<TData>[] {
  const lines: Line<TData>[] = []
  let current: DisplayItem<TData>[] = []
  const flush = () => {
    if (current.length) lines.push({ key: current.map((i) => i.key).join("+"), items: current, group: false })
    current = []
  }
  for (const item of items) {
    if (item.kind === "detail") continue
    if (item.kind === "group") {
      flush()
      lines.push({ key: item.key, items: [item], group: true })
      continue
    }
    current.push(item)
    if (current.length === lanes) flush()
  }
  flush()
  return lines
}

export function CardGrid<TData>({
  items,
  renderItem,
  scrollRef,
  virtual,
  single,
  estimateSize,
  apiRef,
}: {
  items: DisplayItem<TData>[]
  renderItem: RenderCard<TData>
  scrollRef: React.RefObject<HTMLDivElement | null>
  virtual: boolean
  single: boolean
  estimateSize: number
  apiRef: React.MutableRefObject<VirtualApi | null>
}) {
  const lanes = useCardLanes(scrollRef, single)
  const lines = React.useMemo(() => toLines(items, lanes), [items, lanes])
  const lineOf = React.useMemo(() => {
    const map = new Map<number, number>()
    let itemIndex = 0
    lines.forEach((line, li) => {
      for (const _ of line.items) map.set(itemIndex++, li)
    })
    return map
  }, [lines])

  const virtualizer = useVirtualizer({
    count: lines.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => estimateSize,
    overscan: 4,
    getItemKey: (i) => lines[i]?.key ?? i,
    enabled: virtual,
  })

  apiRef.current = {
    scrollToIndex: (index) => {
      const line = lineOf.get(index) ?? 0
      if (virtual) virtualizer.scrollToIndex(line, { align: "auto" })
    },
    scrollToTop: () => (virtual ? virtualizer.scrollToOffset(0) : scrollRef.current?.scrollTo({ top: 0 })),
  }

  const gridStyle = { gridTemplateColumns: `repeat(${lanes}, minmax(0, 1fr))` }

  if (!virtual) {
    return (
      <div className="space-y-2">
        {lines.map((line) =>
          line.group ? (
            <div key={line.key}>{renderItem(line.items[0])}</div>
          ) : (
            <div key={line.key} className="grid gap-2" style={gridStyle}>
              {line.items.map((item) => (
                <React.Fragment key={item.key}>{renderItem(item)}</React.Fragment>
              ))}
            </div>
          )
        )}
      </div>
    )
  }

  const virtualItems = virtualizer.getVirtualItems()
  return (
    <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
      {virtualItems.map((vi) => {
        const line = lines[vi.index]
        return (
          <div
            key={vi.key}
            ref={virtualizer.measureElement}
            data-index={vi.index}
            className="absolute inset-x-0 pb-2"
            style={{ transform: `translateY(${vi.start}px)` }}
          >
            {line.group ? (
              renderItem(line.items[0])
            ) : (
              <div className="grid gap-2" style={gridStyle}>
                {line.items.map((item) => (
                  <React.Fragment key={item.key}>{renderItem(item)}</React.Fragment>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
