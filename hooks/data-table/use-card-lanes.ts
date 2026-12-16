"use client"

import * as React from "react"

const CARD_MIN_WIDTH = 280
const GAP = 8

/** Cards laid out in lines of as many as fit the width. */
export function useCardLanes(ref: React.RefObject<HTMLDivElement | null>, forceSingle: boolean) {
  const [lanes, setLanes] = React.useState(1)
  React.useEffect(() => {
    const el = ref.current
    if (!el || forceSingle || typeof ResizeObserver === "undefined") {
      setLanes(1)
      return
    }
    const update = () => {
      const w = el.clientWidth - 16
      setLanes(Math.max(1, Math.floor((w + GAP) / (CARD_MIN_WIDTH + GAP))))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, forceSingle])
  return lanes
}

