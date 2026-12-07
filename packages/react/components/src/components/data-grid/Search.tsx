import React, { useEffect, useId, useRef, useState } from "react";
import { Button } from "../button";
import { Input } from "../input";

export interface DataGridSearchProps {
  value: string;
  onSubmit: (value: string) => void;
  draft?: string;
  onDraftChange?: (value: string) => void;
  mode?: "immediate" | "debounced" | "submit";
  delay?: number;
  label?: string;
  placeholder?: string;
  suspended?: boolean;
}

export function Search({
  value,
  onSubmit,
  draft,
  onDraftChange,
  mode = "debounced",
  delay = 250,
  label = "Search",
  placeholder = label,
  suspended = false,
}: DataGridSearchProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [localDraft, setLocalDraft] = useState(value);
  const [pendingDraft, setPendingDraft] = useState<string>();
  const display = draft ?? localDraft;
  const composing = useRef(false);
  const submitted = useRef(value);
  const submitCallback = useRef(onSubmit);

  useEffect(() => {
    submitCallback.current = onSubmit;
  }, [onSubmit]);

  useEffect(() => {
    setLocalDraft(value);
    submitted.current = value;
    setPendingDraft(undefined);
  }, [value]);

  function commit(next: string) {
    setPendingDraft(undefined);
    if (composing.current || submitted.current === next) return;
    submitted.current = next;
    submitCallback.current(next);
  }

  useEffect(() => {
    if (mode !== "debounced" || pendingDraft === undefined) return;
    if (suspended || pendingDraft !== display) {
      setPendingDraft(undefined);
      return;
    }
    const timeout = setTimeout(() => commit(pendingDraft), delay);
    return () => clearTimeout(timeout);
  }, [pendingDraft, delay, mode, display, suspended]);

  function requestSubmit(next: string) {
    if (mode === "immediate") commit(next);
    if (mode === "debounced") setPendingDraft(next);
  }

  function updateDraft(next: string) {
    setLocalDraft(next);
    onDraftChange?.(next);
  }

  const searchIcon = (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 4 4" />
    </svg>
  );
  return (
    <form
      className="data-grid-search"
      role="search"
      aria-label={label}
      onSubmit={(event) => {
        event.preventDefault();
        commit(display);
      }}
    >
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <Input
        ref={input}
        id={id}
        type="search"
        size="sm"
        placeholder={placeholder}
        prefix={
          mode === "submit" ? (
            <Button
              type="submit"
              size="xs"
              appearance="text"
              shape="square"
              aria-label={label}
            >
              {searchIcon}
            </Button>
          ) : (
            searchIcon
          )
        }
        suffix={
          display !== "" ? (
            <Button
              className="data-grid-search-clear"
              type="button"
              appearance="text"
              shape="square"
              size="xs"
              aria-label={`Clear ${label.toLowerCase()}`}
              onClick={() => {
                composing.current = false;
                updateDraft("");
                commit("");
                input.current?.focus();
              }}
            >
              <span aria-hidden="true">×</span>
            </Button>
          ) : undefined
        }
        value={display}
        onChange={(event) => {
          const next = event.currentTarget.value;
          updateDraft(next);
          if (!composing.current) requestSubmit(next);
        }}
        onCompositionStart={() => {
          composing.current = true;
          setPendingDraft(undefined);
        }}
        onCompositionEnd={(event) => {
          composing.current = false;
          const next = event.currentTarget.value;
          if (next !== display) updateDraft(next);
          requestSubmit(next);
        }}
      />
    </form>
  );
}
