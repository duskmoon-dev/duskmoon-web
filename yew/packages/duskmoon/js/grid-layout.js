import { attachDataGridStickyHeader } from "@duskmoon-dev/core/data-grid/sticky-header";
import { attachDataGridHints } from "@duskmoon-dev/core/data-grid/hints";

// Track browser geometry separately from the row model: horizontal scrolling
// and fitting toolbar buttons don't require a Rust render.
export function attachGridLayout(viewport) {
  const grid = viewport.closest(".data-grid");
  const toolbar = grid.querySelector(".data-grid-toolbar");
  const win = viewport.ownerDocument.defaultView;
  const removeHints = attachDataGridHints(grid);
  function updateEdges() {
    const end = viewport.scrollWidth - viewport.clientWidth;
    viewport.toggleAttribute("data-overflow-left", viewport.scrollLeft > 1);
    viewport.toggleAttribute("data-overflow-right", end - viewport.scrollLeft > 1);

  }
  function fitActions() {
    const group = toolbar.querySelector(".data-grid-toolbar-actions");
    if (!group || !toolbar.clientWidth) return;
    const more = group.querySelector(".data-grid-actions-overflow-trigger");
    const menu = group.querySelector(".data-grid-actions-overflow-menu");
    const buttons = [...group.querySelectorAll("[data-grid-toolbar-action]")];
    const items = group.querySelectorAll("[data-grid-overflow-item]");
    const active = toolbar.ownerDocument.activeElement;
    const gap = parseFloat(win.getComputedStyle(group).columnGap) || 0;
    const bar = win.getComputedStyle(toolbar);
    const right = group.parentElement;
    const rightStyle = win.getComputedStyle(right);
    const queryWidth = toolbar.querySelector(".data-grid-toolbar-query") ?
      15 * parseFloat(win.getComputedStyle(grid.ownerDocument.documentElement).fontSize) : 0;
    let space = toolbar.clientWidth - parseFloat(bar.paddingLeft) - parseFloat(bar.paddingRight) -
      (parseFloat(bar.columnGap) || 0) - queryWidth - parseFloat(rightStyle.paddingLeft) - parseFloat(rightStyle.paddingRight);
    for (const el of right.querySelectorAll(":scope > .data-grid-toolbar-separator, :scope > .data-grid-settings-trigger")) {
      space -= el.getBoundingClientRect().width + (parseFloat(rightStyle.columnGap) || 0);
    }
    const width = el => el.getBoundingClientRect().width || parseFloat(win.getComputedStyle(el).width) || 0;
    let needed = buttons.reduce((sum, el) => sum + width(el), gap * (buttons.length - 1));
    const hidden = new Set();
    for (const button of buttons) {
      if (needed <= space) break;
      if (button.hasAttribute("data-grid-action-primary")) continue;
      if (!hidden.size) needed += width(more) + gap;
      needed -= width(button) + gap;
      hidden.add(button.dataset.gridToolbarAction);
    }
    more.hidden = hidden.size === 0;
    for (const button of buttons) {
      button.hidden = hidden.has(button.dataset.gridToolbarAction);
      if (button.hidden && button === active) more.focus();
    }
    for (const item of items) item.hidden = !hidden.has(item.dataset.gridOverflowItem);
    if (!hidden.size && menu.matches(":popover-open")) menu.hidePopover();
  }
  let table;
  let head;
  let removeSticky = () => {};
  function syncTable() {
    const next = viewport.querySelector("table");
    if (next !== table) {
      if (table) resize.unobserve(table);
      table = next;
      if (table) resize.observe(table);
    }
    if (head !== table?.tHead) {
      removeSticky();
      head = table?.tHead;
      removeSticky = head ? attachDataGridStickyHeader(grid) : () => {};
    }
    updateEdges();
  }
  const resize = new win.ResizeObserver(() => {
    syncTable();
    fitActions();
    viewport.style.setProperty("--dm-data-grid-scrollbar-size",
      (viewport.offsetHeight - viewport.clientHeight) + "px");
  });
  resize.observe(viewport);
  resize.observe(toolbar);
  const toolbarChanges = new win.MutationObserver(fitActions);
  toolbarChanges.observe(toolbar, {childList: true, subtree: true});
  // The model supplies the initial table after the bridge has mounted.
  const tableChanges = new win.MutationObserver(syncTable);
  tableChanges.observe(viewport, {childList: true});
  syncTable();
  fitActions();
  viewport.addEventListener("scroll", updateEdges, {passive: true});
  return () => {
    resize.disconnect();
    toolbarChanges.disconnect();
    tableChanges.disconnect();
    viewport.removeEventListener("scroll", updateEdges);
    removeSticky();
    removeHints();
  };
}
