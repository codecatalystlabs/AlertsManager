"use client"

import * as React from "react"
import type { Column } from "@tanstack/react-table"
import type { HeaderFilterOption } from "@/components/data-table/types"
import { stringifyValue } from "@/components/data-table/utils"

/**
 * Choices for a select / multi-select filter: the declared options, or every
 * distinct value in the loaded rows (most frequent first) with its count.
 */
export function useFilterOptions<TData>(
  column: Column<TData, unknown>,
  open: boolean,
  withCounts: boolean
): Array<HeaderFilterOption & { count?: number }> {
  const declared = column.columnDef.meta?.filterOptions
  const facets = open ? column.getFacetedUniqueValues() : undefined
  return React.useMemo(() => {
    if (declared) {
      if (!withCounts || !facets) return declared
      const counts = new Map<string, number>()
      facets.forEach((count, key) => {
        const k = stringifyValue(key).toLowerCase()
        counts.set(k, (counts.get(k) ?? 0) + count)
      })
      return declared.map((o) => ({ ...o, count: counts.get(o.value.toLowerCase()) ?? 0 }))
    }
    if (!facets) return []
    const merged = new Map<string, number>()
    facets.forEach((count, key) => {
      const values = Array.isArray(key) ? key : [key]
      for (const v of values) {
        const text = stringifyValue(v)
        if (!text) continue
        merged.set(text, (merged.get(text) ?? 0) + count)
      }
    })
    return Array.from(merged.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 300)
      .map(([value, count]) => ({ value, label: value, count: withCounts ? count : undefined }))
  }, [declared, facets, withCounts])
}

