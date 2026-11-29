import {
  defaultRangeExtractor,
  elementScroll,
  observeElementOffset,
  observeElementRect,
  Virtualizer,
  type VirtualizerOptions,
} from "@tanstack/virtual-core"

export interface VirtualWindowOptions {
  rowIds: readonly string[]
  rowHeight: number
  overscan?: number
  scrollMargin?: number
  scrollPaddingStart?: number
  focusedRowId?: string
}

export interface VirtualWindowSnapshot {
  items: { index: number; key: string; start: number; size: number }[]
  totalSize: number
}

function validateOptions(options: VirtualWindowOptions): void {
  if (!Number.isFinite(options.rowHeight) || options.rowHeight <= 0) {
    throw new TypeError("Virtual row height must be a finite positive number")
  }
  for (const distance of [options.scrollMargin ?? 0, options.scrollPaddingStart ?? 0]) {
    if (!Number.isFinite(distance) || distance < 0) throw new TypeError("Invalid virtual scroll offset")
  }
  const overscan = options.overscan ?? 5
  if (!Number.isSafeInteger(overscan) || overscan < 0) throw new TypeError("Invalid virtual overscan")
}

/** The viewport and fixed-height row geometry are owned by the caller. */
export function createVirtualWindow(
  element: HTMLElement,
  initial: VirtualWindowOptions,
  onChange: (snapshot: VirtualWindowSnapshot) => void,
) {
  validateOptions(initial)
  let options = initial
  let destroyed = false
  let updating = true
  let frame: number | undefined
  let pendingOffset: number | undefined
  const host = element.ownerDocument.defaultView
  const readZoom = () => element.currentCSSZoom ?? 1
  let zoom = readZoom()
  let stableScrollOffset = element.scrollTop

  const mountOptions: Pick<VirtualizerOptions<HTMLElement, Element>,
    "getScrollElement" | "scrollToFn" | "observeElementRect" | "observeElementOffset" | "onChange"> = {
    getScrollElement: () => element,
    scrollToFn: elementScroll,
    observeElementRect,
    observeElementOffset: (instance, callback) => observeElementOffset(instance, (offset, scrolling) => {
      // CSS zoom may update the DOM scroll position before a new layout is measured.
      if (pendingOffset !== undefined || readZoom() !== zoom) {
        callback(pendingOffset ?? stableScrollOffset, scrolling)
      } else {
        stableScrollOffset = offset
        callback(offset, scrolling)
      }
    }),
    onChange: () => {
      if (!destroyed && !updating) publish()
    },
  }

  let cachedOptions: VirtualizerOptions<HTMLElement, Element> | undefined
  let cachedIds: readonly string[] | undefined
  let cachedHeight: number | undefined
  let cachedFocus: string | undefined

  function virtualOptions(): VirtualizerOptions<HTMLElement, Element> {
    const { rowIds, rowHeight, focusedRowId } = options
    const keyChanged = rowIds !== cachedIds || !cachedOptions
    let rangeExtractor = cachedOptions?.rangeExtractor
    if (keyChanged || focusedRowId !== cachedFocus) {
      const focusIndex = focusedRowId === undefined ? -1 : rowIds.indexOf(focusedRowId)
      rangeExtractor = (range: Parameters<typeof defaultRangeExtractor>[0]) => {
        const indexes = defaultRangeExtractor(range)
        if (focusIndex < 0 || indexes.includes(focusIndex)) return indexes
        return focusIndex < indexes[0] ? [focusIndex, ...indexes] : [...indexes, focusIndex]
      }
    }
    cachedOptions = {
      ...mountOptions,
      count: rowIds.length,
      estimateSize: cachedHeight === rowHeight ? cachedOptions!.estimateSize : () => rowHeight,
      getItemKey: keyChanged ? (index) => rowIds[index] : cachedOptions!.getItemKey,
      overscan: options.overscan ?? 5,
      scrollMargin: options.scrollMargin ?? 0,
      scrollPaddingStart: options.scrollPaddingStart ?? 0,
      rangeExtractor,
    }
    cachedIds = rowIds
    cachedHeight = rowHeight
    cachedFocus = focusedRowId
    return cachedOptions
  }

  const virtualizer = new Virtualizer(virtualOptions())
  let current: VirtualWindowSnapshot | undefined

  function snapshot(): VirtualWindowSnapshot {
    const items = virtualizer.getVirtualItems()
    const totalSize = virtualizer.getTotalSize()
    const margin = options.scrollMargin ?? 0
    if (current?.totalSize === totalSize && current.items.length === items.length &&
      current.items.every((row, index) => {
        const item = items[index]
        return row.key === item.key && row.start === item.start - margin && row.size === item.size
      })) return current

    current = {
      totalSize,
      items: items.map(({ index, key, start, size }) => ({ index, key: String(key), start: start - margin, size })),
    }
    return current
  }

  let published: VirtualWindowSnapshot | undefined
  function publish() {
    const next = snapshot()
    if (published === next) return
    published = next
    onChange(next)
  }

  function applyScroll(offset: number) {
    pendingOffset = offset
    if (!host) {
      element.scrollTop = offset
      pendingOffset = undefined
      return
    }
    if (frame !== undefined) host.cancelAnimationFrame(frame)
    // Apply after the new spacer height reaches the DOM, otherwise the old
    // scrollHeight can clamp the anchor when compact rows become taller.
    frame = host.requestAnimationFrame(() => {
      frame = undefined
      pendingOffset = undefined
      if (!destroyed) element.scrollTop = offset
    })
  }

  const unmount = virtualizer._didMount()
  virtualizer._willUpdate()
  updating = false

  return {
    snapshot,
    update(next: VirtualWindowOptions, behavior: { resetScroll?: boolean } = {}): void {
      if (destroyed) return
      validateOptions(next)
      const before = options
      const nextZoom = readZoom()
      const zoomChanged = nextZoom !== zoom
      const layoutChanged = zoomChanged || before.rowHeight !== next.rowHeight ||
        before.scrollMargin !== next.scrollMargin || before.scrollPaddingStart !== next.scrollPaddingStart
      const offset = pendingOffset ?? (zoomChanged ? stableScrollOffset : element.scrollTop)
      const relative = offset + (before.scrollPaddingStart ?? 0) - (before.scrollMargin ?? 0)
      const anchorIndex = Math.floor(relative / before.rowHeight)
      const anchor = before.rowIds[anchorIndex]
      const nextIndex = layoutChanged && anchor !== undefined ?
        (before.rowIds === next.rowIds ? anchorIndex : next.rowIds.indexOf(anchor)) : -1

      options = next
      zoom = nextZoom
      updating = true
      virtualizer.setOptions(virtualOptions())
      if (before.rowHeight !== next.rowHeight) virtualizer.measure()
      virtualizer._willUpdate()
      updating = false

      if (behavior.resetScroll) applyScroll(0)
      else if (nextIndex >= 0) {
        const withinRow = Math.min(relative - anchorIndex * before.rowHeight, Math.max(0, next.rowHeight - 1))
        applyScroll(Math.max(0, nextIndex * next.rowHeight + withinRow +
          (next.scrollMargin ?? 0) - (next.scrollPaddingStart ?? 0)))
      }
      publish()
    },
    scrollToRow(rowId: string): boolean {
      if (destroyed) return false
      const index = options.rowIds.indexOf(rowId)
      if (index < 0) return false
      if (frame !== undefined) host?.cancelAnimationFrame(frame)
      frame = undefined
      pendingOffset = undefined
      virtualizer.scrollToIndex(index, { align: "start" })
      return true
    },
    destroy(): void {
      if (destroyed) return
      destroyed = true
      if (frame !== undefined) host?.cancelAnimationFrame(frame)
      unmount()
    },
  }
}
