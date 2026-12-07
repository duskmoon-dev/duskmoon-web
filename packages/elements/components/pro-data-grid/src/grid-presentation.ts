export interface GridElementToolbarAction {
  name: string;
  label: string;
  description?: string;
  icon?: Node;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
}

const paths = new Map([
  ['open', 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z M15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0'],
  ['edit', 'm15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15l-1 5z'],
  ['delete', 'M4 7h16m-14 0 1 14h10l1-14M9 7V4h6v3m-5 4v6m4-6v6'],
  ['add', 'M12 5v14M5 12h14'],
]);

export function gridIcon(path: string): string {
  return `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
}

export function actionIcon(name: string): string {
  return gridIcon(paths.get(name) ?? 'M5 12h14m-6-6 6 6-6 6');
}

export function stateIcon(error: boolean): string {
  const content = error
    ? '<path d="M14 10h25l9 9v15m-12 18H17a3 3 0 0 1-3-3Z" fill="currentColor" fill-opacity=".07"/><path d="M38 10v10h10M21 26h16M21 33h12M21 40h7"/><circle cx="46" cy="45" r="12" fill="var(--color-surface,Canvas)"/><path d="M46 38v8"/><circle cx="46" cy="51" r="1.4" fill="currentColor" stroke="none"/>'
    : '<path d="m9 37 9-18h28l9 18v12a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3Z" fill="currentColor" fill-opacity=".08"/><path d="M9 37h14l3 5h12l3-5h14M25 26h14M23 32h18M32 8v4m-10-2 2 4m18-4-2 4"/>';
  return `<svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
}

export class GridToolbarActions {
  #actions?: readonly GridElementToolbarAction[];
  #buttons: HTMLButtonElement[] = [];
  #items: HTMLButtonElement[] = [];
  #bar: HTMLElement;
  #group: HTMLElement;
  #more: HTMLButtonElement;
  #menu: HTMLElement;

  constructor(bar: HTMLElement) {
    this.#bar = bar;
    this.#group = bar.querySelector('[data-toolbar-actions]')!;
    this.#more = bar.querySelector('[data-more]')!;
    this.#menu = bar.querySelector('#grid-more-actions')!;
    this.#menu.addEventListener('toggle', (event) => {
      this.#more.setAttribute('aria-expanded', String((event as ToggleEvent).newState === 'open'));
    });
  }

  update(actions: readonly GridElementToolbarAction[] | undefined, locked: boolean): void {
    if (actions !== this.#actions) {
      this.#actions = actions;
      this.#buttons.forEach((button) => button.remove());
      this.#buttons = [];
      this.#items = [];
      this.#menu.replaceChildren();
      for (const action of actions ?? []) {
        const button = this.#bar.ownerDocument.createElement('button');
        button.type = 'button';
        button.dataset.toolbarAction = action.name;
        button.setAttribute('aria-label', action.label);
        button.setAttribute('aria-disabled', String(!!action.disabled));
        button.dataset.hint = action.description ?? action.label;
        button.setAttribute('aria-description', button.dataset.hint);
        button.toggleAttribute('data-danger', !!action.danger);
        button.toggleAttribute('data-primary', !!action.primary);
        if (action.icon) button.append(action.icon.cloneNode(true));
        else button.innerHTML = actionIcon(action.name);
        this.#buttons.push(button);
        this.#group.append(button);
        if (action.primary) continue;
        const item = button.cloneNode(true) as HTMLButtonElement;
        item.removeAttribute('data-hint');
        item.hidden = true;
        const caption = this.#bar.ownerDocument.createElement('span');
        caption.textContent = action.label;
        if (action.description) {
          const description = this.#bar.ownerDocument.createElement('small');
          description.textContent = action.description;
          caption.append(description);
        }
        item.append(caption);
        this.#items.push(item);
        this.#menu.append(item);
      }
    }
    this.#group.hidden = !this.#buttons.length;
    for (const button of [...this.#buttons, ...this.#items, this.#more]) button.disabled = locked;
    if (locked) this.close();
    this.fit();
  }

  close(): void {
    if (this.#menu.matches(':popover-open')) this.#menu.hidePopover();
  }

  fit(): void {
    if (!this.#buttons.length || !this.#bar.clientWidth) return;
    const style = getComputedStyle(this.#bar);
    const query = this.#bar.querySelector<HTMLElement>('[data-tools-query]')!;
    const settings = this.#bar.querySelector<HTMLElement>('[data-open-settings]')!;
    const groupStyle = getComputedStyle(this.#group);
    const reserve = query.hidden
      ? 0
      : 15 * parseFloat(getComputedStyle(this.#bar.ownerDocument.documentElement).fontSize);
    const gap = parseFloat(groupStyle.columnGap) || 0;
    const available =
      this.#bar.clientWidth -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight) -
      reserve -
      settings.offsetWidth -
      (settings.hidden ? 0 : 2 * (parseFloat(style.columnGap) || 0) + 1);
    const width = (button: HTMLButtonElement) =>
      parseFloat(getComputedStyle(button).inlineSize) || 24;
    let needed = this.#buttons.reduce((sum, button) => sum + width(button) + gap, -gap);
    const hidden = new Set<string>();
    for (const button of this.#buttons) {
      if (needed <= available) break;
      if (button.hasAttribute('data-primary')) continue;
      if (!hidden.size) needed += width(this.#more) + gap;
      hidden.add(button.dataset.toolbarAction!);
      needed -= width(button) + gap;
    }
    const active = (this.#bar.getRootNode() as ShadowRoot).activeElement;
    let focus: HTMLButtonElement | undefined;
    for (const button of this.#buttons) {
      button.hidden = hidden.has(button.dataset.toolbarAction!);
      if (button.hidden && active === button) focus = this.#more;
    }
    for (const item of this.#items) {
      item.hidden = !hidden.has(item.dataset.toolbarAction!);
      if (item.hidden && active === item)
        focus = this.#buttons.find(
          (button) => button.dataset.toolbarAction === item.dataset.toolbarAction,
        );
    }
    this.#more.hidden = !hidden.size;
    if (this.#more.hidden && active === this.#more)
      focus = this.#buttons.find((button) => !button.hidden);
    if (this.#more.hidden || focus) this.close();
    focus?.focus({ preventScroll: true });
  }
}
