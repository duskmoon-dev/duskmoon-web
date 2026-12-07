export function initDataGridPinning(grid: Element | null) {
  const viewport = grid?.querySelector<HTMLElement>('.data-grid-viewport');
  const table = viewport?.querySelector<HTMLTableElement>('table');
  const header = table?.tHead?.rows[0];
  const colgroup = table?.querySelector('colgroup');
  if (!grid || !viewport || !table || !header || !colgroup) return;

  const columns = Array.from(header.cells, cell => cell.dataset.gridColumn!);
  if (columns.some(key => !key)) return;
  const controls = Array.from(grid.querySelectorAll<HTMLSelectElement>('[data-grid-pin-column]'));
  const controlByColumn = new Map(controls.map(control => [control.dataset.gridPinColumn, control]));
  let pinnedLeft: string[] = [];
  let pinnedRight: string[] = [];

  const updateOverflow = () => {
    const bounds = viewport.getBoundingClientRect();
    const content = table.getBoundingClientRect();
    const left = bounds.left + viewport.clientLeft;
    const right = left + viewport.clientWidth;
    viewport.toggleAttribute('data-overflow-left', viewport.clientWidth > 0 && content.left < left - 1);
    viewport.toggleAttribute('data-overflow-right', viewport.clientWidth > 0 && content.right > right + 1);
  };

  const measurePins = () => {
    if (viewport.clientWidth === 0) return;
    const rtl = getComputedStyle(table).direction === 'rtl';
    const headers = new Map(Array.from(header.cells, cell => [cell.dataset.gridColumn, cell]));
    const positions = new Map<string, { side: 'left' | 'right'; offset: number; edge: boolean }>();
    const groups = [
      { side: 'left' as const, columns: rtl ? pinnedLeft.toReversed() : pinnedLeft },
      { side: 'right' as const, columns: rtl ? pinnedRight : pinnedRight.toReversed() },
    ];
    for (const group of groups) {
      let offset = 0;
      for (const [index, key] of group.columns.entries()) {
        positions.set(key, { side: group.side, offset, edge: index === group.columns.length - 1 });
        offset += headers.get(key)!.getBoundingClientRect().width;
      }
    }
    for (const cell of table.querySelectorAll<HTMLTableCellElement>('th[data-grid-column], td[data-grid-column]')) {
      const position = positions.get(cell.dataset.gridColumn!);
      cell.classList.toggle('table-pin-left', position?.side === 'left');
      cell.classList.toggle('table-pin-right', position?.side === 'right');
      cell.toggleAttribute('data-pin-edge', position?.edge ?? false);
      if (position) cell.style.setProperty('--dm-table-pin-offset', `${position.offset}px`);
      else cell.style.removeProperty('--dm-table-pin-offset');
    }
    updateOverflow();
  };

  const applyPins = () => {
    pinnedLeft = columns.filter(key => key === 'select' || (key !== 'actions' && controlByColumn.get(key)?.value === 'left'));
    pinnedRight = columns.filter(key => key === 'actions' || (key !== 'select' && controlByColumn.get(key)?.value === 'right'));
    const center = columns.filter(key => !pinnedLeft.includes(key) && !pinnedRight.includes(key));
    const order = getComputedStyle(table).direction === 'rtl'
      ? [...pinnedRight, ...center, ...pinnedLeft]
      : [...pinnedLeft, ...center, ...pinnedRight];
    const active = document.activeElement;
    for (const container of [colgroup, ...Array.from(table.rows)]) {
      const cells = new Map(Array.from(container.children, cell => [(cell as HTMLElement).dataset.gridColumn, cell]));
      for (const [index, key] of order.entries()) {
        const cell = cells.get(key)!;
        if (container.children[index] !== cell) container.insertBefore(cell, container.children[index] || null);
      }
    }
    measurePins();
    if (active instanceof HTMLElement && table.contains(active) && active !== document.activeElement) {
      active.focus({ preventScroll: true });
    }
  };

  for (const control of controls) control.addEventListener('change', applyPins);
  viewport.addEventListener('scroll', updateOverflow, { passive: true });
  let resizeFrame = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(measurePins);
  });
  observer.observe(viewport);
  observer.observe(table);
  applyPins();
  document.addEventListener('astro:before-swap', () => {
    observer.disconnect();
    cancelAnimationFrame(resizeFrame);
  }, { once: true });
  return applyPins;
}
