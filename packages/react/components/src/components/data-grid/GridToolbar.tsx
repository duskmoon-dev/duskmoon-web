import { attachDataGridHints } from "@duskmoon-dev/core/data-grid/hints";
import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { GridIconButton } from "./GridIconButton";

export interface DataGridToolbarAction {
  name: string;
  label: string;
  description: string;
  icon: ReactNode;
  onClick: () => void;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
}

interface GridToolbarProps {
  title?: ReactNode;
  query: ReactNode;
  settings: ReactNode;
  extra?: ReactNode;
  actions?: readonly DataGridToolbarAction[];
  disabled?: boolean;
}

const noActions: readonly DataGridToolbarAction[] = [];

export function GridToolbar({
  title,
  query,
  settings,
  extra,
  actions = noActions,
  disabled,
}: GridToolbarProps) {
  const toolbar = useRef<HTMLDivElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const id = useId();
  const anchor = `--dm-grid-more-${id.replace(/[^\w-]/g, "")}`;
  const showSettings = title == null;
  const showActions = actions.length > 0;

  useEffect(() => {
    const grid = toolbar.current?.closest<HTMLElement>(".data-grid");
    if (grid) return attachDataGridHints(grid);
  }, []);

  useLayoutEffect(() => {
    const bar = toolbar.current;
    const container = group.current;
    const trigger = more.current;
    const panel = menu.current;
    if (!bar || !container || !trigger || !panel) return;

    const buttons = Array.from(
      container.querySelectorAll<HTMLButtonElement>(
        "[data-grid-toolbar-action]",
      ),
    );
    const items = Array.from(
      panel.querySelectorAll<HTMLButtonElement>("[data-grid-overflow-item]"),
    );
    const width = (element: HTMLElement) =>
      element.getBoundingClientRect().width ||
      parseFloat(getComputedStyle(element).width) ||
      0;

    const fit = () => {
      if (!bar.clientWidth) {
        if (panel.matches(":popover-open")) panel.hidePopover();
        return;
      }
      const barStyle = getComputedStyle(bar);
      const right = container.parentElement!;
      const rightStyle = getComputedStyle(right);
      const actionGap = parseFloat(getComputedStyle(container).columnGap) || 0;
      const otherControls = Array.from(
        right.querySelectorAll<HTMLElement>(
          ":scope > :is(.data-grid-toolbar-separator, .data-grid-settings-trigger)",
        ),
      );
      const otherWidth = otherControls.reduce(
        (sum, child) => sum + width(child),
        0,
      );
      const extraWidth =
        bar
          .querySelector<HTMLElement>(".data-grid-toolbar-extra")
          ?.getBoundingClientRect().width ?? 0;
      const available =
        bar.clientWidth -
        (parseFloat(barStyle.paddingLeft) || 0) -
        (parseFloat(barStyle.paddingRight) || 0) -
        (parseFloat(barStyle.columnGap) || 0) * (extraWidth ? 2 : 1) -
        extraWidth -
        otherWidth -
        (parseFloat(rightStyle.columnGap) || 0) * otherControls.length -
        (parseFloat(rightStyle.paddingLeft) || 0) -
        (parseFloat(rightStyle.paddingRight) || 0) -
        (showSettings
          ? 15 *
            parseFloat(
              getComputedStyle(bar.ownerDocument.documentElement).fontSize,
            )
          : 0);
      let needed =
        buttons.reduce((sum, button) => sum + width(button), 0) +
        actionGap * (buttons.length - 1);
      const hidden = new Set<string>();
      for (const button of buttons) {
        if (needed <= available) break;
        if (button.hasAttribute("data-grid-action-primary")) continue;
        if (!hidden.size) needed += width(trigger) + actionGap;
        hidden.add(button.dataset.gridToolbarAction!);
        needed -= width(button) + actionGap;
      }

      const active = bar.ownerDocument.activeElement;
      let focus: HTMLButtonElement | undefined;
      for (const button of buttons) {
        const hide = hidden.has(button.dataset.gridToolbarAction!);
        if (hide && active === button) focus = trigger;
        if (hide && !button.hidden) {
          const hint = bar.ownerDocument.getElementById(
            button.getAttribute("interestfor")!,
          );
          if (hint?.matches(":popover-open")) hint.hidePopover();
        }
        button.hidden = hide;
      }
      for (const item of items) {
        item.hidden = !hidden.has(item.dataset.gridOverflowItem!);
        if (active === item && item.hidden) {
          focus = buttons.find(
            (button) =>
              button.dataset.gridToolbarAction ===
              item.dataset.gridOverflowItem,
          );
        }
      }
      trigger.hidden = !hidden.size;
      if (active === trigger && trigger.hidden) {
        focus =
          buttons.find((button) =>
            button.hasAttribute("data-grid-action-primary"),
          ) ?? buttons[0];
      }
      if ((!hidden.size || disabled || focus) && panel.matches(":popover-open"))
        panel.hidePopover();
      focus?.focus({ preventScroll: true });
    };

    fit();
    const Observer = bar.ownerDocument.defaultView?.ResizeObserver;
    if (!Observer) return;
    const observer = new Observer(fit);
    observer.observe(bar);
    const extraControls = bar.querySelector(".data-grid-toolbar-extra");
    if (extraControls) observer.observe(extraControls);
    return () => observer.disconnect();
  }, [actions, disabled, extra, showSettings]);

  return (
    <div className="data-grid-toolbar" ref={toolbar}>
      {title ?? <div className="data-grid-toolbar-query">{query}</div>}
      {extra != null && <div className="data-grid-toolbar-extra">{extra}</div>}
      {(showActions || showSettings) && (
        <div className="data-grid-toolbar-settings">
          {showActions && (
            <div
              ref={group}
              className="data-grid-toolbar-actions"
              role="group"
              aria-label="Grid actions"
            >
              <GridIconButton
                ref={more}
                hidden
                disabled={disabled}
                anchor={anchor}
                popoverTarget={id}
                className="btn btn-xs btn-square btn-ghost data-grid-actions-overflow-trigger"
                label="More actions"
                description="Show actions that do not fit in the toolbar."
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-controls={id}
              >
                <svg
                  aria-hidden="true"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <circle cx="4" cy="12" r="2" />
                  <circle cx="12" cy="12" r="2" />
                  <circle cx="20" cy="12" r="2" />
                </svg>
              </GridIconButton>
              <div
                ref={menu}
                id={id}
                popover="auto"
                role="dialog"
                aria-label="More actions"
                className="popover popover-top popover-end data-grid-actions-overflow-menu"
                style={{ positionAnchor: anchor }}
                onToggle={(event) => setOpen(event.newState === "open")}
              >
                {actions
                  .filter((action) => !action.primary)
                  .map((action) => (
                    <button
                      key={action.name}
                      type="button"
                      hidden
                      data-grid-overflow-item={action.name}
                      className={`data-grid-actions-menu-item${action.danger ? " data-grid-actions-menu-item-danger" : ""}`}
                      aria-label={action.label}
                      aria-disabled={action.disabled || undefined}
                      disabled={disabled}
                      onClick={() => {
                        if (action.disabled) return;
                        menu.current?.hidePopover();
                        more.current?.focus({ preventScroll: true });
                        action.onClick();
                      }}
                    >
                      {action.icon}
                      <span>
                        <span className="data-grid-actions-menu-label">
                          {action.label}
                        </span>
                        <span className="data-grid-actions-menu-description">
                          {action.description}
                        </span>
                      </span>
                    </button>
                  ))}
              </div>
              {actions.map((action) => (
                <GridIconButton
                  key={action.name}
                  data-grid-toolbar-action={action.name}
                  data-grid-action-primary={action.primary ? "" : undefined}
                  className={`btn btn-xs btn-square ${action.primary ? "btn-primary" : "btn-ghost"}${action.danger ? " btn-error" : ""}`}
                  label={action.label}
                  description={action.description}
                  disabled={disabled}
                  aria-disabled={action.disabled || undefined}
                  onClick={() => {
                    if (!action.disabled) action.onClick();
                  }}
                >
                  {action.icon}
                </GridIconButton>
              ))}
            </div>
          )}
          {showActions && showSettings && (
            <span className="data-grid-toolbar-separator" aria-hidden="true" />
          )}
          {showSettings && settings}
        </div>
      )}
    </div>
  );
}
