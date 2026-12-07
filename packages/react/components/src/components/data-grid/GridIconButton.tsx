import React, { useId, type ComponentProps } from "react";

interface GridIconButtonProps extends ComponentProps<"button"> {
  label: string;
  description: string;
  anchor?: string;
}

/** Use a sibling hint so the actual button remains the layout and focus target. */
export function GridIconButton({
  label,
  description,
  anchor,
  style,
  children,
  "aria-describedby": describedBy,
  ...props
}: GridIconButtonProps) {
  const id = useId();
  const hint = `${id}-hint`;
  const anchorName = anchor ?? `--dm-grid-hint-${id.replace(/[^\w-]/g, "")}`;
  return (
    <>
      <button
        type="button"
        {...props}
        {...{ interestfor: hint }}
        aria-label={label}
        aria-describedby={[describedBy, hint].filter(Boolean).join(" ")}
        style={{ ...style, anchorName }}
      >
        {children}
      </button>
      <span
        id={hint}
        role="tooltip"
        popover="hint"
        className="tooltip tooltip-rich tooltip-top"
        style={{ positionAnchor: anchorName }}
      >
        <span className="tooltip-rich-title">{label}</span>
        <span className="tooltip-rich-description">{description}</span>
      </span>
    </>
  );
}
