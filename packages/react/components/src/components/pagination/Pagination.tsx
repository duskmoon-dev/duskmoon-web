import React, {
  forwardRef,
  useMemo,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import {
  getPaginationClasses,
  getPaginationItemClasses,
  paginationEllipsisClass,
  paginationInfoClass,
  paginationInfoTextClass,
  paginationInputClass,
  paginationJumperClass,
  paginationNextClass,
  paginationPrevClass,
  paginationSizeChangerClass,
} from "../../classes/pagination";
import type { PaginationProps } from "./Pagination.types";

type PageToken = number | "ellipsis";

const defaultPageSizeOptions = [10, 20, 50, 100];

function toPositiveInteger(value: number | undefined, fallback: number) {
  if (!Number.isFinite(value) || value === undefined) {
    return fallback;
  }

  return Math.max(1, Math.floor(value));
}

function clampPage(page: number, pageCount: number) {
  return Math.min(pageCount, Math.max(1, Math.floor(page)));
}

function getPageCount(total: number, pageSize: number) {
  return Math.max(1, Math.ceil(Math.max(0, total) / pageSize));
}

function getRange(current: number, pageSize: number, total: number) {
  if (total <= 0) {
    return [0, 0] as [number, number];
  }

  const start = (current - 1) * pageSize + 1;
  const end = Math.min(total, current * pageSize);

  return [start, end] as [number, number];
}

function getPageTokens(current: number, pageCount: number): PageToken[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }

  const pages = new Set([1, pageCount, current - 1, current, current + 1]);

  if (current <= 4) {
    [2, 3, 4, 5].forEach((page) => pages.add(page));
  }

  if (current >= pageCount - 3) {
    [pageCount - 4, pageCount - 3, pageCount - 2, pageCount - 1].forEach(
      (page) => pages.add(page),
    );
  }

  const sortedPages = Array.from(pages)
    .filter((page) => page >= 1 && page <= pageCount)
    .sort((first, second) => first - second);

  return sortedPages.reduce<PageToken[]>((tokens, page) => {
    const previous = tokens[tokens.length - 1];

    if (typeof previous === "number") {
      const gap = page - previous;

      if (gap === 2) {
        tokens.push(previous + 1);
      } else if (gap > 2) {
        tokens.push("ellipsis");
      }
    }

    tokens.push(page);
    return tokens;
  }, []);
}

function getSizeOptions(pageSize: number, options: readonly number[]) {
  return Array.from(new Set([...options, pageSize])).sort(
    (first, second) => first - second,
  );
}

export const Pagination = forwardRef<HTMLElement, PaginationProps>(
  (
    {
      current,
      defaultCurrent = 1,
      pageSize,
      defaultPageSize = 10,
      total: suppliedTotal,
      hasNextPage,
      onChange,
      disabled,
      navigationDisabled = false,
      showNavigationButtons = true,
      simple,
      showSizeChanger,
      pageSizeOptions = defaultPageSizeOptions,
      showQuickJumper,
      showTotal,
      size = "md",
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const isCurrentControlled = current !== undefined;
    const isPageSizeControlled = pageSize !== undefined;
    const [internalCurrent, setInternalCurrent] = useState(defaultCurrent);
    const [internalPageSize, setInternalPageSize] = useState(defaultPageSize);
    const [quickJumpValue, setQuickJumpValue] = useState("");

    const mergedPageSize = toPositiveInteger(
      pageSize ?? internalPageSize,
      defaultPageSize,
    );
    const selectedPage = toPositiveInteger(
      current ?? internalCurrent,
      defaultCurrent,
    );
    const total = suppliedTotal ?? 0;
    const unknownTotal =
      suppliedTotal === undefined && hasNextPage !== undefined;
    const pageCount = unknownTotal ? null : getPageCount(total, mergedPageSize);
    const maxPage = pageCount ?? selectedPage + (hasNextPage ? 1 : 0);
    const mergedCurrent = clampPage(selectedPage, maxPage);
    const pageTokens = useMemo(
      () => (pageCount === null ? [] : getPageTokens(mergedCurrent, pageCount)),
      [mergedCurrent, pageCount],
    );

    function changePage(nextPage: number, nextPageSize = mergedPageSize) {
      const limit = unknownTotal ? maxPage : getPageCount(total, nextPageSize);
      const normalizedPage = clampPage(nextPage, limit);

      if (!isCurrentControlled) {
        setInternalCurrent(normalizedPage);
      }

      if (!isPageSizeControlled) {
        setInternalPageSize(nextPageSize);
      }

      onChange?.(normalizedPage, nextPageSize);
    }

    function handlePageSizeChange(event: ChangeEvent<HTMLSelectElement>) {
      const nextPageSize = toPositiveInteger(
        Number(event.currentTarget.value),
        mergedPageSize,
      );
      changePage(mergedCurrent, nextPageSize);
    }

    function jumpToInputPage(value: string) {
      if (value === "") return;

      const nextPage = Number(value);

      if (!Number.isFinite(nextPage)) {
        return;
      }
      if (
        unknownTotal &&
        (!Number.isInteger(nextPage) || nextPage < 1 || nextPage > maxPage)
      ) {
        return;
      }

      changePage(nextPage);
      setQuickJumpValue("");
    }

    function handleQuickJumpKeyDown(event: KeyboardEvent<HTMLInputElement>) {
      if (event.key !== "Enter") {
        return;
      }

      event.preventDefault();
      jumpToInputPage(event.currentTarget.value);
    }

    const navigationLocked = disabled || navigationDisabled;
    const previousDisabled = navigationLocked || mergedCurrent <= 1;
    const nextDisabled = navigationLocked || mergedCurrent >= maxPage;

    return (
      <nav
        {...props}
        ref={ref}
        className={getPaginationClasses({ size, compact: simple, className })}
      >
        {showTotal && !unknownTotal ? (
          <div className={paginationInfoClass}>
            <span className={paginationInfoTextClass}>
              {showTotal(total, getRange(mergedCurrent, mergedPageSize, total))}
            </span>
          </div>
        ) : null}

        {showNavigationButtons && (
          <button
            type="button"
            className={paginationPrevClass}
            disabled={previousDisabled}
            aria-label="Previous page"
            onClick={() => changePage(mergedCurrent - 1)}
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m15 19-7-7 7-7" />
            </svg>
          </button>
        )}

        {simple ? (
          <div className={paginationInputClass}>
            <input
              aria-label="Current page"
              type="number"
              min={1}
              max={maxPage}
              value={quickJumpValue || String(mergedCurrent)}
              disabled={navigationLocked}
              onChange={(event) => setQuickJumpValue(event.currentTarget.value)}
              onKeyDown={handleQuickJumpKeyDown}
              onBlur={(event) => {
                if (event.currentTarget.value !== String(mergedCurrent)) {
                  jumpToInputPage(event.currentTarget.value);
                }
              }}
            />
            {pageCount !== null && (
              <span className={paginationInfoTextClass}>/ {pageCount}</span>
            )}
          </div>
        ) : pageCount === null ? (
          <span
            className={getPaginationItemClasses({ active: true })}
            aria-current="page"
            aria-live="polite"
          >
            <span className="sr-only">Page </span>
            {mergedCurrent}
          </span>
        ) : (
          pageTokens.map((pageToken, index) =>
            pageToken === "ellipsis" ? (
              <span
                key={`ellipsis-${index}`}
                aria-hidden="true"
                className={paginationEllipsisClass}
              />
            ) : (
              <button
                key={pageToken}
                type="button"
                className={getPaginationItemClasses({
                  active: pageToken === mergedCurrent,
                  disabled: navigationLocked,
                })}
                disabled={navigationLocked}
                aria-current={pageToken === mergedCurrent ? "page" : undefined}
                aria-label={`Page ${pageToken}`}
                onClick={() => changePage(pageToken)}
              >
                {pageToken}
              </button>
            ),
          )
        )}

        {showNavigationButtons && (
          <button
            type="button"
            className={paginationNextClass}
            disabled={nextDisabled}
            aria-label="Next page"
            onClick={() => changePage(mergedCurrent + 1)}
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m9 5 7 7-7 7" />
            </svg>
          </button>
        )}

        {showSizeChanger ? (
          <div className={paginationSizeChangerClass}>
            <svg
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5" />
            </svg>
            <select
              aria-label="Page size"
              value={mergedPageSize}
              disabled={disabled}
              onChange={handlePageSizeChange}
            >
              {getSizeOptions(mergedPageSize, pageSizeOptions).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <svg
              aria-hidden="true"
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>
        ) : null}

        {showQuickJumper && !simple ? (
          <div className={`${paginationInputClass} ${paginationJumperClass}`}>
            <svg
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 12h12m-5-5 5 5-5 5m9-12v14" />
            </svg>
            <input
              aria-label="Jump to page"
              type="number"
              placeholder={String(mergedCurrent)}
              min={1}
              max={maxPage}
              value={quickJumpValue}
              disabled={navigationLocked}
              onChange={(event) => setQuickJumpValue(event.currentTarget.value)}
              onKeyDown={handleQuickJumpKeyDown}
            />
          </div>
        ) : null}
        {children}
      </nav>
    );
  },
);

Pagination.displayName = "Pagination";
