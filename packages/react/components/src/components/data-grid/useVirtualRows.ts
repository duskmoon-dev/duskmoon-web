import { defaultRangeExtractor, useVirtualizer } from "@tanstack/react-virtual";
import type { Row } from "@tanstack/react-table";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";

export interface DataGridVirtualOptions {
  height: number;
  overscan?: number;
  /** Override the fixed CSS-derived row height in pixels. */
  rowHeight?: number;
}

export function useVirtualRows<T>(
  rows: readonly Row<T>[],
  query: string,
  options: DataGridVirtualOptions | undefined,
  focusedId?: string,
) {
  const viewport = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLTableSectionElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const [geometry, setGeometry] = useState({
    rowHeight: 53,
    header: 0,
    zoom: 1,
  });
  const rowHeight = options?.rowHeight ?? geometry.rowHeight;
  const indexById = useMemo(
    () =>
      options ? new Map(rows.map((row, index) => [row.id, index])) : undefined,
    [rows, Boolean(options)],
  );
  const focusedIndex =
    focusedId === undefined ? undefined : indexById?.get(focusedId);

  const getItemKey = useCallback((index: number) => rows[index].id, [rows]);
  const rangeExtractor: typeof defaultRangeExtractor = useCallback(
    (range) => {
      const indexes = defaultRangeExtractor(range);
      if (focusedIndex === undefined || indexes.includes(focusedIndex))
        return indexes;
      return [...indexes, focusedIndex].sort((left, right) => left - right);
    },
    [focusedIndex],
  );

  const virtualizer = useVirtualizer<HTMLDivElement, HTMLTableRowElement>({
    enabled: Boolean(options),
    count: rows.length,
    getItemKey,
    getScrollElement: () => viewport.current,
    estimateSize: () => rowHeight,
    initialRect: { width: 0, height: options?.height ?? 0 },
    overscan: options?.overscan ?? 5,
    scrollMargin: geometry.header,
    scrollPaddingStart: geometry.header,
    rangeExtractor,
    useFlushSync: false,
  });

  useLayoutEffect(() => {
    const heading = header.current;
    const sizer = probe.current;
    const scroller = viewport.current;
    if (!options || !heading || !sizer || !scroller) return;
    let disposed = false;

    function read() {
      if (disposed) return;
      // The virtualizer and scrollTop use CSS pixels, while DOM rects include CSS zoom.
      const cssHeight = (element: HTMLElement) =>
        element.getBoundingClientRect().height / (element.currentCSSZoom ?? 1);
      const next = {
        header: cssHeight(heading!),
        rowHeight: cssHeight(sizer!) || 53,
        zoom: scroller!.currentCSSZoom ?? 1,
      };
      setGeometry((previous) =>
        previous.header === next.header &&
        previous.rowHeight === next.rowHeight &&
        previous.zoom === next.zoom
          ? previous
          : next,
      );
    }

    read();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(read);
    observer.observe(heading);
    observer.observe(sizer);
    observer.observe(scroller);
    return () => {
      disposed = true;
      observer.disconnect();
    };
  }, [Boolean(options)]);

  const { zoom } = geometry;
  const previous = useRef({ query, rowHeight, zoom });
  useLayoutEffect(() => {
    const element = viewport.current;
    const layout = previous.current;
    previous.current = { query, rowHeight, zoom };
    if (!element) return;
    if (layout.rowHeight !== rowHeight) virtualizer.measure();
    if (layout.query !== query) {
      element.scrollTop = 0;
    } else if (layout.rowHeight !== rowHeight || layout.zoom !== zoom) {
      // Some browsers keep the physical scroll position when CSS zoom changes.
      const oldTop =
        layout.zoom !== zoom
          ? (virtualizer.scrollOffset ?? element.scrollTop)
          : element.scrollTop;
      // A fixed-size body has a stable row index while presentation changes.
      element.scrollTop =
        Math.floor(oldTop / layout.rowHeight) * rowHeight +
        (oldTop % layout.rowHeight);
    }
  }, [query, rowHeight, virtualizer, zoom]);

  function scrollToRow(rowId: string) {
    const index = indexById?.get(rowId);
    if (index === undefined) return false;
    virtualizer.scrollToIndex(index, { align: "start" });
    return true;
  }

  return {
    viewport,
    header,
    probe,
    rowHeight,
    scrollToRow,
    items: options ? virtualizer.getVirtualItems() : undefined,
    totalSize: options ? virtualizer.getTotalSize() : 0,
    margin: geometry.header,
  };
}
