import { useLayoutEffect, type RefObject } from "react";

/** Core uses the physical edges of the scrolling viewport to shade pinned cells. */
export function useGridPinShadows(
  viewport: RefObject<HTMLDivElement | null>,
  enabled: boolean,
) {
  useLayoutEffect(() => {
    const element = viewport.current;
    const table = element?.querySelector("table");
    if (!element || !table || !enabled) return;

    const measure = () => {
      const zoom = element.currentCSSZoom || 1;
      const left =
        element.getBoundingClientRect().left + element.clientLeft * zoom;
      const right = left + element.clientWidth * zoom;
      const bounds = table.getBoundingClientRect();
      element.toggleAttribute(
        "data-overflow-left",
        element.clientWidth > 0 && bounds.left < left - 1,
      );
      element.toggleAttribute(
        "data-overflow-right",
        element.clientWidth > 0 && bounds.right > right + 1,
      );
    };

    const Observer = element.ownerDocument.defaultView?.ResizeObserver;
    const observer = Observer && new Observer(measure);
    observer?.observe(element);
    observer?.observe(table);
    element.addEventListener("scroll", measure, { passive: true });
    measure();
    return () => {
      observer?.disconnect();
      element.removeEventListener("scroll", measure);
      element.removeAttribute("data-overflow-left");
      element.removeAttribute("data-overflow-right");
    };
  }, [viewport, enabled]);
}
