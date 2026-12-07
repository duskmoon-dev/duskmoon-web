/**
 * Show a grid icon's native tooltip on hover, keyboard focus, or a touch hold.
 * Delegate to the grid so refreshed rows get the same behavior.
 */
export function attachDataGridHints(grid: HTMLElement): () => void {
  const doc = grid.ownerDocument;
  const controller = new AbortController();
  const { signal } = controller;
  const capture = { signal, capture: true };
  const buttonFor = (target: EventTarget | null) => {
    const button = target instanceof Element ? target.closest<HTMLButtonElement>('button[interestfor]') : null;
    return button && grid.contains(button) ? button : null;
  };
  const hintFor = (button: HTMLButtonElement) => {
    const hint = doc.getElementById(button.getAttribute('interestfor')!);
    return hint?.matches('[popover][role="tooltip"]') ? hint : null;
  };

  let active: HTMLElement | null = null;
  let pointerFocus: HTMLButtonElement | null = null;
  let held: HTMLButtonElement | null = null;
  let press: { id: number; button: HTMLButtonElement; x: number; y: number; timer: number } | null = null;

  function hideHint() {
    if (active?.matches(':popover-open')) active.hidePopover();
    active = null;
  }

  function showHint(button: HTMLButtonElement) {
    const hint = hintFor(button);
    if (!hint || !button.getClientRects().length || button.disabled) return;
    if (hint !== active) hideHint();
    if (!hint.matches(':popover-open')) hint.showPopover({ source: button });
    active = hint;
  }

  function cancelPress() {
    if (press) window.clearTimeout(press.timer);
    press = null;
  }

  // The enhanced grid owns timing. Native interest must not reopen a
  // dismissed hint or interpret a touch tap as hover.
  for (const type of ['interest', 'loseinterest']) {
    grid.addEventListener(type, event => {
      if (event.target instanceof Element && event.target.matches('[popover][role="tooltip"]')) event.preventDefault();
    }, capture);
  }
  grid.addEventListener('pointerover', event => {
    const button = buttonFor(event.target);
    if (event.pointerType === 'mouse' && button && buttonFor(event.relatedTarget) !== button) showHint(button);
  }, { signal });
  grid.addEventListener('pointerout', event => {
    const button = buttonFor(event.target);
    if (event.pointerType === 'mouse' && button && hintFor(button) === active &&
        buttonFor(event.relatedTarget) !== button && !button.matches(':focus-visible')) hideHint();
  }, { signal });
  grid.addEventListener('focusin', event => {
    const button = buttonFor(event.target);
    if (button && button !== pointerFocus) showHint(button);
  }, { signal });
  grid.addEventListener('focusout', event => {
    const button = buttonFor(event.target);
    if (button && hintFor(button) === active) hideHint();
  }, { signal });

  doc.addEventListener('pointerdown', event => {
    cancelPress();
    hideHint();
    if (event.pointerType === 'touch' && !event.isPrimary) return;
    held = null;
    const button = buttonFor(event.target);
    pointerFocus = button;
    if (!button || event.pointerType !== 'touch' || !hintFor(button)) return;
    const timer = window.setTimeout(() => {
      showHint(button);
      held = button;
    }, 500);
    press = { id: event.pointerId, button, x: event.clientX, y: event.clientY, timer };
  }, capture);
  doc.addEventListener('pointermove', event => {
    if (press?.id === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8) {
      cancelPress();
      hideHint();
    }
  }, { signal, passive: true });
  doc.addEventListener('pointerup', event => {
    if (press?.id === event.pointerId) cancelPress();
  }, capture);
  doc.addEventListener('pointercancel', () => {
    cancelPress();
    pointerFocus = null;
  }, capture);
  grid.addEventListener('contextmenu', event => {
    const button = buttonFor(event.target);
    if (button && (press?.button === button || held === button)) event.preventDefault();
  }, { signal });

  grid.addEventListener('click', event => {
    const button = buttonFor(event.target);
    pointerFocus = null;
    if (button && button === held && (event.detail !== 0 || (event instanceof PointerEvent && event.pointerType === 'touch'))) {
      event.preventDefault();
      event.stopImmediatePropagation();
      held = null;
    } else {
      // A short tap/click still invokes the button's own action or popover.
      hideHint();
    }
  }, capture);
  doc.addEventListener('keydown', event => {
    pointerFocus = null;
    held = null;
    if (event.key === 'Escape' && active?.matches(':popover-open')) {
      event.preventDefault();
      hideHint();
    }
  }, capture);
  doc.addEventListener('scroll', () => {
    if (press || held) hideHint();
    cancelPress();
  }, { signal, capture: true, passive: true });

  return () => {
    controller.abort();
    cancelPress();
    hideHint();
  };
}
