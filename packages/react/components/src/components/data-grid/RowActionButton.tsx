import React from "react";
import { GridIconButton } from "./GridIconButton";
import type { DataGridRowAction } from "./DataGrid.types";

export const defaultRowActions: readonly DataGridRowAction[] = [
  {
    name: "open",
    label: "Open",
    description: "View details for this row.",
  },
];

export function RowActionButton({
  action,
  onClick,
  disabled,
}: {
  action: DataGridRowAction;
  disabled?: boolean;
  onClick: () => void;
}) {
  const danger = action.danger ?? action.name === "delete";
  return (
    <GridIconButton
      className={`btn btn-sm btn-square btn-ghost${danger ? " btn-error" : ""}`}
      label={action.label}
      description={action.description}
      disabled={disabled}
      onClick={onClick}
    >
      <span aria-hidden="true">
        {action.icon ?? (
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {action.name === "open" ? (
              <>
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
              </>
            ) : (
              <path d="M5 12h14m-6-6 6 6-6 6" />
            )}
          </svg>
        )}
      </span>
    </GridIconButton>
  );
}
