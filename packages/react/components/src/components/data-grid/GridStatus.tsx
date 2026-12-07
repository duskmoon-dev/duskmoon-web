import React, { type ReactNode } from "react";

export function GridSkeletonRows({
  count,
  columns,
  selectable,
  actions,
}: {
  count: number;
  columns: number;
  selectable: boolean;
  actions: boolean;
}) {
  return Array.from({ length: count }, (_, row) => (
    <tr key={row} aria-hidden="true">
      {Array.from({ length: columns }, (_, column) => {
        const control =
          (selectable && column === 0) || (actions && column === columns - 1);
        return (
          <td key={column}>
            <div
              className={control ? "skeleton" : "skeleton skeleton-sm"}
              style={
                control
                  ? { width: "1rem", height: "1rem", marginInline: "auto" }
                  : { width: `${55 + ((row + column * 2) % 5) * 7}%` }
              }
            />
          </td>
        );
      })}
    </tr>
  ));
}

export function GridStatus({
  error,
  message,
  children,
}: {
  error?: boolean;
  message: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={
        error ? "data-grid-state data-grid-state-error" : "data-grid-state"
      }
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {error ? (
          <>
            <path
              d="M14 10h25l9 9v15m-12 18H17a3 3 0 0 1-3-3Z"
              fill="currentColor"
              fillOpacity=".07"
            />
            <path d="M38 10v10h10M21 26h16M21 33h12M21 40h7" />
            <circle cx="46" cy="45" r="12" fill="var(--color-surface)" />
            <path d="M46 38v8" />
            <circle cx="46" cy="51" r="1.4" fill="currentColor" stroke="none" />
          </>
        ) : (
          <>
            <path
              d="m9 37 9-18h28l9 18v12a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3Z"
              fill="currentColor"
              fillOpacity=".08"
            />
            <path d="M9 37h14l3 5h12l3-5h14M25 26h14M23 32h18M32 8v4m-10-2 2 4m18-4-2 4" />
          </>
        )}
      </svg>
      <p role={error ? "alert" : "status"}>{message}</p>
      {children}
    </div>
  );
}
