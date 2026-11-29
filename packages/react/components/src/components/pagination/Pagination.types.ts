import type { ComponentProps, ReactNode } from "react";

export type PaginationSize = "sm" | "md" | "lg";

export type PaginationShowTotal = (
  total: number,
  range: [number, number],
) => ReactNode;

export interface PaginationProps extends Omit<
  ComponentProps<"nav">,
  "children" | "onChange"
> {
  current?: number;
  defaultCurrent?: number;
  pageSize?: number;
  defaultPageSize?: number;
  total?: number;
  /** Enables unknown-total navigation when total is omitted. */
  hasNextPage?: boolean;
  onChange?: (page: number, pageSize: number) => void;
  disabled?: boolean;
  /** Disable page navigation while leaving page size changes available. */
  navigationDisabled?: boolean;
  simple?: boolean;
  showSizeChanger?: boolean;
  pageSizeOptions?: readonly number[];
  showQuickJumper?: boolean;
  showTotal?: PaginationShowTotal;
  size?: PaginationSize;
}
