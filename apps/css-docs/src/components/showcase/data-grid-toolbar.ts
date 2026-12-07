/** Keep the Orders and ledger toolbars responsive with the same focus-safe policy. */
export function initDataGridToolbar(grid: HTMLElement) {
  const toolbar = grid.querySelector<HTMLElement>('.data-grid-toolbar');
  const actionGroup = toolbar?.querySelector<HTMLElement>('.data-grid-toolbar-actions');
  const toolbarSettings = toolbar?.querySelector<HTMLElement>('.data-grid-toolbar-settings');
  const settingsTrigger = toolbar?.querySelector<HTMLButtonElement>('.data-grid-settings-trigger');
  const separator = toolbar?.querySelector<HTMLElement>('.data-grid-toolbar-separator');
  const overflowTrigger = actionGroup?.querySelector<HTMLButtonElement>('[data-grid-actions-overflow-trigger]');
  const overflowMenu = actionGroup?.querySelector<HTMLElement>('[data-grid-actions-overflow-menu]');

  if (toolbar && actionGroup && toolbarSettings && settingsTrigger && separator && overflowTrigger && overflowMenu) {
    const actions = Array.from(actionGroup.querySelectorAll<HTMLButtonElement>('[data-grid-toolbar-action]'));
    const collapsible = actions.filter(action => !action.hasAttribute('data-grid-action-primary'));
    const primary = actions.find(action => action.hasAttribute('data-grid-action-primary'));
    const items = Array.from(overflowMenu.querySelectorAll<HTMLButtonElement>('[data-grid-overflow-item]'));
    const controlWidth = (element: HTMLElement) => element.getBoundingClientRect().width || parseFloat(getComputedStyle(element).width);

    const updateOverflow = () => {
      if (toolbar.clientWidth === 0) {
        if (overflowMenu.matches(':popover-open')) overflowMenu.hidePopover();
        return;
      }
      const layout = getComputedStyle(toolbar);
      const groupLayout = getComputedStyle(actionGroup);
      const settingsLayout = getComputedStyle(toolbarSettings);
      const available = toolbar.clientWidth - parseFloat(layout.paddingLeft) - parseFloat(layout.paddingRight);
      const groupGap = parseFloat(groupLayout.columnGap) || 0;
      const protectedQuery = 15 * parseFloat(getComputedStyle(document.documentElement).fontSize);
      const fixedWidth = protectedQuery + (parseFloat(layout.columnGap) || 0)
        + controlWidth(settingsTrigger) + controlWidth(separator)
        + 2 * (parseFloat(settingsLayout.columnGap) || 0)
        + parseFloat(settingsLayout.paddingLeft) + parseFloat(settingsLayout.paddingRight);
      let inlineWidth = actions.reduce((total, action) => total + controlWidth(action), 0);
      let required = fixedWidth + inlineWidth + groupGap * (actions.length - 1);
      const collapsed = new Set<HTMLButtonElement>();
      for (const action of collapsible) {
        if (required <= available) break;
        collapsed.add(action);
        inlineWidth -= controlWidth(action);
        required = fixedWidth + inlineWidth + controlWidth(overflowTrigger)
          + groupGap * (actions.length - collapsed.size);
      }

      const active = document.activeElement;
      let nextFocus: HTMLButtonElement | undefined;
      for (const action of actions) {
        const hidden = collapsed.has(action);
        if (action.hidden !== hidden) {
          const hint = document.getElementById(action.getAttribute('interestfor') || '');
          if (hint?.matches(':popover-open')) hint.hidePopover();
          if (active === action && hidden) nextFocus = overflowTrigger;
          action.hidden = hidden;
        }
      }
      for (const item of items) {
        const inline = actions.find(action => action.dataset.gridActionKey === item.dataset.gridOverflowItem);
        const hidden = !inline || !collapsed.has(inline);
        if (active === item && hidden) nextFocus = inline;
        item.hidden = hidden;
      }
      overflowTrigger.hidden = collapsed.size === 0;
      if (overflowTrigger.hidden || nextFocus) {
        if (overflowMenu.matches(':popover-open')) overflowMenu.hidePopover();
      }
      overflowMenu.hidden = overflowTrigger.hidden;
      if (active === overflowTrigger && overflowTrigger.hidden) nextFocus = primary;
      nextFocus?.focus({ preventScroll: true });
      toolbar.setAttribute('data-grid-overflow-ready', '');
    };

    overflowMenu.addEventListener('beforetoggle', (event) => {
      if ((event as ToggleEvent).newState === 'closed' && overflowMenu.contains(document.activeElement)) {
        overflowTrigger.focus({ preventScroll: true });
      }
    });
    overflowMenu.addEventListener('toggle', () => {
      overflowTrigger.setAttribute('aria-expanded', String(overflowMenu.matches(':popover-open')));
    });
    let resizeFrame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(updateOverflow);
    });
    updateOverflow();
    observer.observe(toolbar);
    document.addEventListener('astro:before-swap', () => {
      observer.disconnect();
      cancelAnimationFrame(resizeFrame);
    }, { once: true });
  }
}
