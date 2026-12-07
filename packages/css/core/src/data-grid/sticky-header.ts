/**
 * Keep the native table header in view when the document scrolls past the
 * grid's own scrollport. Pass a fixed or sticky site header to leave it room.
 * Scrolling inside the grid itself uses CSS sticky positioning.
 */
export function attachDataGridStickyHeader(grid: HTMLElement, siteHeader?: HTMLElement | null) {
  const viewport = grid.querySelector<HTMLElement>('.data-grid-viewport');
  const head = viewport?.querySelector('table')?.tHead;
  if (!viewport || !head) return () => {};

  const doc = grid.ownerDocument;
  const win = doc.defaultView!;
  let frame = 0;
  const update = () => {
    frame = 0;
    const boundary = Math.max(0, siteHeader?.getBoundingClientRect().bottom ?? 0);
    const overlap = boundary - viewport.getBoundingClientRect().top - viewport.clientTop;
    const limit = Math.max(0, viewport.clientHeight - head.offsetHeight);
    head.style.setProperty('--dm-data-grid-header-offset',
      `clamp(0px, calc(var(--dm-data-grid-sticky-top, 0px) + ${overlap}px), ${limit}px)`);
  };
  const schedule = () => { if (!frame) frame = win.requestAnimationFrame(update); };
  const onScroll = (event: Event) => {
    if (event.target === doc || (event.target instanceof Element && event.target.contains(grid))) schedule();
  };
  const measureBodyStart = () => {
    // A sticky pager can travel within the rows, below the toolbar and column headers.
    const zoom = grid.currentCSSZoom || 1;
    const viewportTop = (viewport.getBoundingClientRect().top - grid.getBoundingClientRect().top) / zoom;
    const bodyStart = viewportTop - grid.clientTop + viewport.clientTop + head.offsetHeight;
    grid.style.setProperty('--dm-data-grid-body-start', `${bodyStart}px`);
  };
  const resize = new ResizeObserver(() => {
    measureBodyStart();
    schedule();
  });
  const toolbar = grid.querySelector('.data-grid-toolbar');
  for (const element of [grid, toolbar, viewport, head, siteHeader]) if (element) resize.observe(element);
  doc.addEventListener('scroll', onScroll, { capture: true, passive: true });
  win.addEventListener('resize', schedule);
  measureBodyStart();
  update();
  return () => {
    doc.removeEventListener('scroll', onScroll, true);
    win.removeEventListener('resize', schedule);
    resize.disconnect();
    win.cancelAnimationFrame(frame);
    grid.style.removeProperty('--dm-data-grid-body-start');
    head.style.removeProperty('--dm-data-grid-header-offset');
  };
}
