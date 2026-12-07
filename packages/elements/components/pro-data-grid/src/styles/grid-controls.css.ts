import { css } from '@duskmoon-dev/el-base';

export const gridControlStyles = css`
  :host {
    display: block;
    min-width: 0;
    color: inherit;
    font: inherit;
  }

  form,
  .controls,
  .condition-list,
  .settings-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--dm-table-gap, var(--grid-control-gap, 0.5rem));
    margin: 0;
  }

  input,
  select,
  button {
    box-sizing: border-box;
    min-block-size: var(--dm-table-control-size, var(--grid-control-size, 1.75rem));
    max-inline-size: 100%;
    font: inherit;
    color: inherit;
    background: var(--color-surface, Canvas);
    border: 1px solid var(--color-outline, GrayText);
    border-radius: 0.25rem;
    padding: 0.125rem 0.375rem;
  }

  :focus-visible {
    outline: 2px solid var(--color-primary, Highlight);
    outline-offset: 1px;
  }

  input[type='checkbox'] {
    min-block-size: 0;
    max-block-size: var(--dm-table-control-size, var(--grid-control-size, 1.75rem));
  }

  .grid-search-icon {
    display: none;
  }
  :host([data-integrated]) form {
    box-sizing: border-box;
    flex-wrap: nowrap;
    gap: 0.125rem;
    block-size: 2rem;
    padding-inline: 0.375rem;
    border-radius: 999px;
    background: var(--color-surface-container-high, #eee);
  }
  :host([data-integrated]) form:focus-within {
    box-shadow: inset 0 0 0 2px var(--color-primary, Highlight);
  }
  :host([data-integrated]) .search-field {
    flex: 1;
  }
  :host([data-integrated]) .search-field input {
    inline-size: 100%;
    block-size: 2rem;
    padding-inline-start: 1.875rem;
    outline: none;
    border: none;
    background: transparent;
  }
  :host([data-integrated]) .grid-search-icon {
    display: block;
    position: absolute;
    inset-inline-start: 0.375rem;
    inset-block-start: 0.5rem;
    inline-size: 1rem;
    block-size: 1rem;
    pointer-events: none;
    color: var(--color-on-surface-variant, GrayText);
  }
  :host([data-integrated]) .search-field ::slotted([slot='suffix']) {
    inset-block: 0.125rem;
  }
  .search-field {
    position: relative;
    min-inline-size: 0;
  }

  .search-field[data-has-suffix] input {
    min-block-size: 2rem;
    padding-inline-end: 2.25rem;
  }

  .search-field ::slotted([slot='suffix']) {
    position: absolute;
    inset-block: 1px;
    inset-inline-end: 1px;
  }

  [hidden] {
    display: none !important;
  }

  button,
  summary {
    cursor: pointer;
  }

  button:disabled {
    cursor: default;
    opacity: 0.55;
  }

  [data-drag-handle] {
    cursor: grab;
  }

  .settings-row label {
    display: inline-flex;
    align-items: center;
    gap: var(--dm-table-gap, var(--grid-control-gap, 0.5rem));
  }

  .settings-row input[type='number'] {
    inline-size: 5rem;
  }

  ul {
    display: grid;
    gap: var(--dm-table-gap, var(--grid-control-gap, 0.5rem));
    margin: 0.5rem 0;
    padding: 0;
    list-style: none;
  }

  .condition-list button {
    border-radius: 1rem;
  }
`;
