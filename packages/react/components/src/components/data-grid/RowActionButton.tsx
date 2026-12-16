import { DmIcon } from "../icon";
import dmArrowRightIcon from "@duskmoon-dev/icons/ui/arrow-right";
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
        {action.icon ?? <DmIcon icon={dmArrowRightIcon} size={16} />}
      </span>
    </GridIconButton>
  );
}
