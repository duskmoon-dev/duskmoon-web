import { css } from '@duskmoon-dev/el-base';

export const dataGridStyles = css`
  .dm-data-grid {
    min-width: 0;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    height: 100%;
    color: var(--color-on-surface, CanvasText);
    background: var(--color-surface, Canvas);
    font-size: var(--dm-table-font-size, var(--grid-font-size, 0.875rem));
    line-height: var(--dm-table-line-height, 1.4);
    --grid-padding-block: var(
      --grid-cell-padding-block,
      var(--dm-table-cell-padding-block, 0.75rem)
    );
    --grid-padding-inline: var(
      --grid-cell-padding-inline,
      var(--dm-table-cell-padding-inline, 1rem)
    );
    --grid-row-min: var(--dm-table-row-min-size, 2.375rem);
    --grid-header-min: var(--dm-table-header-min-size, 2.5rem);
    --grid-border: var(
      --dm-table-border,
      var(--grid-border-color, var(--color-outline-variant, #ccc))
    );
    --grid-control-size: var(--dm-table-control-size, 1.75rem);
    --grid-control-gap: var(--dm-table-gap, 0.5rem);
    --grid-line-size: max(1lh, var(--grid-control-size));
  }

  .dm-data-grid[data-density='compact'] {
    --grid-padding-block: var(
      --grid-cell-padding-block,
      var(--dm-table-cell-padding-block, 0.25rem)
    );
    --grid-padding-inline: var(
      --grid-cell-padding-inline,
      var(--dm-table-cell-padding-inline, 0.5rem)
    );
    --grid-row-min: var(--dm-table-row-min-size, 1.875rem);
    --grid-control-size: var(--dm-table-control-size, 1.25rem);
    --grid-control-gap: var(--dm-table-gap, 0.25rem);
    --grid-header-min: var(--dm-table-header-min-size, 2rem);
  }

  .dm-data-grid[data-density='comfortable'] {
    --grid-padding-block: var(--grid-cell-padding-block, var(--dm-table-cell-padding-block, 1rem));
    --grid-padding-inline: var(
      --grid-cell-padding-inline,
      var(--dm-table-cell-padding-inline, 1.25rem)
    );
    --grid-row-min: var(--dm-table-row-min-size, 3rem);
    --grid-control-size: var(--dm-table-control-size, 2rem);
    --grid-control-gap: var(--dm-table-gap, 0.75rem);
    --grid-header-min: var(--dm-table-header-min-size, 3.125rem);
  }

  .dm-data-grid .grid-tools,
  .dm-data-grid .grid-pager {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    min-width: 0;
    gap: var(--grid-control-gap);
    padding: var(--grid-padding-block) var(--grid-padding-inline);
  }

  .dm-data-grid .grid-tools {
    border-block-end: 1px solid var(--grid-border);
    position: relative;
  }

  .dm-data-grid .grid-tools > el-dm-grid-search {
    min-inline-size: 0;
    margin-inline-end: auto;
    anchor-name: --grid-search-anchor;
  }

  .dm-data-grid .grid-pager {
    justify-content: center;
    border-block-start: 1px solid var(--grid-border);
  }

  .dm-data-grid
    :is(
      .grid-page-numbers,
      .grid-pager label,
      .grid-settings header form,
      .grid-advanced-search footer
    ) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
    margin: 0;
  }

  .dm-data-grid .grid-page-numbers > span {
    display: inline-grid;
    place-items: center;
    min-inline-size: 2rem;
  }

  .dm-data-grid .grid-pager [aria-current='page'] {
    background: var(--color-primary-container, #e7e8ff);
    color: var(--color-on-primary-container, #191d60);
    border-radius: 0.375rem;
    font-weight: 650;
  }

  .dm-data-grid .grid-pager input,
  .dm-data-grid .settings-row input[type='number'] {
    inline-size: 4.75rem;
  }

  .dm-data-grid
    :is(
      [data-open-settings],
      [data-query-details],
      [data-advanced-search],
      [data-page],
      .grid-page-numbers button,
      .data-actions button
    ) {
    display: inline-grid;
    place-items: center;
    min-inline-size: 2rem;
    block-size: 2rem;
    padding: 0;
  }

  .dm-data-grid :is(.grid-settings, .grid-advanced-search, .grid-query-details, .grid-action-help) {
    box-sizing: border-box;
    color: var(--color-on-surface, CanvasText);
    background: var(--color-surface, Canvas);
    border: 1px solid var(--grid-border);
    border-radius: 0.75rem;
    box-shadow: 0 0.375rem 1.5rem rgb(0 0 0 / 15%);
  }

  .dm-data-grid .grid-settings {
    margin: auto;
    inline-size: min(47rem, calc(100% - 2rem));
    max-block-size: calc(100dvh - 2rem);
    padding: 1rem;
    overflow: auto;
  }

  .dm-data-grid .grid-settings::backdrop {
    background: rgb(0 0 0 / 40%);
  }

  .dm-data-grid :is(.grid-settings h2, .grid-advanced-search h2, .grid-query-details h2) {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 650;
  }

  .dm-data-grid .grid-settings header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.625rem;
    border-block-end: 1px solid var(--grid-border);
    padding-block-end: 0.75rem;
    margin-block-end: 0.875rem;
  }

  .dm-data-grid .grid-settings-layout {
    display: grid;
    grid-template-columns: minmax(10rem, 1fr) minmax(0, 2.5fr);
    gap: 1.25rem;
  }

  .dm-data-grid .grid-settings h3 {
    margin: 0 0 0.625rem;
    font-size: 0.9375rem;
  }

  .dm-data-grid .grid-settings-layout section {
    min-inline-size: 0;
  }

  .dm-data-grid .grid-settings-layout section:first-child > label {
    display: grid;
    gap: 0.25rem;
    margin-block-end: 0.625rem;
  }

  .dm-data-grid .grid-settings-layout section:first-child > .grid-multi-sort,
  .dm-data-grid .settings-row,
  .dm-data-grid .settings-row > label {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
  }

  .dm-data-grid .grid-settings ul {
    list-style: none;
    padding: 0;
    margin: 0.625rem 0 0;
  }

  .dm-data-grid .settings-row {
    padding: 0.375rem 0;
    border-block-end: 1px solid var(--grid-border);
  }

  .dm-data-grid .settings-row > label:first-of-type {
    flex: 1 1 5rem;
  }

  .dm-data-grid [data-drag-handle] {
    cursor: grab;
  }

  .dm-data-grid .grid-advanced-search {
    position-anchor: --grid-search-anchor;
    position-area: block-end span-inline-end;
    position-try-fallbacks:
      flip-inline,
      flip-block,
      flip-block flip-inline;
    inline-size: min(36rem, calc(100vw - 2rem));
    max-block-size: min(36rem, calc(100% - 0.75rem));
    margin: 0.375rem 0;
    padding: 0.875rem;
    overflow: auto;
  }

  .dm-data-grid .grid-advanced-search form {
    display: grid;
    gap: 1rem;
  }

  .dm-data-grid .grid-advanced-search form > label {
    display: grid;
    gap: 0.375rem;
  }

  .dm-data-grid [data-filter-fields] {
    display: grid;
    gap: 0.5rem;
  }

  .dm-data-grid [data-filter-column] {
    min-inline-size: 0;
    margin: 0;
    padding: 0.375rem 0.5rem 0.5rem;
    border: 1px solid var(--grid-border);
    border-radius: 0.5rem;
  }

  .dm-data-grid [data-filter-conditions] {
    display: grid;
    gap: 0.375rem;
  }

  .dm-data-grid [data-filter-rule] {
    display: flex;
    flex-wrap: wrap;
    align-items: start;
    gap: 0.375rem;
  }

  .dm-data-grid [data-add-condition] {
    margin-block-start: 0.375rem;
  }

  .dm-data-grid [data-filter-value] {
    flex: 1 1 7rem;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 8rem), 1fr));
    min-inline-size: 0;
    gap: 0.375rem;
  }

  .dm-data-grid :is([data-filter-column] input, [data-filter-column] select) {
    box-sizing: border-box;
    min-inline-size: 0;
    max-inline-size: 100%;
  }

  .dm-data-grid [data-filter-value]:empty {
    display: none;
  }

  .dm-data-grid .grid-advanced-search footer {
    justify-content: end;
  }

  .dm-data-grid [data-search-error] {
    margin: 0;
    color: var(--color-error, #af2420);
  }

  .dm-data-grid [data-query-details] {
    anchor-name: --grid-query-anchor;
  }

  .dm-data-grid .grid-query-details {
    position-anchor: --grid-query-anchor;
    position-area: block-end span-inline-start;
    position-try-fallbacks: flip-block, flip-inline;
    inline-size: min(22rem, calc(100vw - 2rem));
    margin: 0.25rem 0 0;
    padding: 0.75rem;
  }

  .dm-data-grid .grid-query-details h2 {
    margin-block-end: 0.5rem;
    font-size: 0.9375rem;
  }

  .dm-data-grid .grid-query-details p {
    margin: 0;
  }

  .dm-data-grid .grid-action-help {
    position-anchor: --grid-action-anchor;
    position-area: block-start;
    position-try-fallbacks: flip-block, flip-inline;
    inline-size: max-content;
    max-inline-size: min(16rem, calc(100vw - 2rem));
    margin: 0 0 0.25rem;
    padding: 0.5rem 0.625rem;
    pointer-events: none;
  }

  .dm-data-grid .grid-action-help span {
    display: block;
  }

  .dm-data-grid [data-query-pending] {
    position: absolute;
    z-index: 4;
    inset: auto 0.375rem 0.375rem auto;
    background: var(--color-surface, Canvas);
    border: 1px solid var(--grid-border);
    border-radius: 0.375rem;
    padding: 0.25rem 0.5rem;
    pointer-events: none;
  }

  .dm-data-grid .grid-sr-only {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    clip-path: inset(50%);
    overflow: hidden;
    white-space: nowrap;
  }

  @media (width <= 42rem) {
    .dm-data-grid .grid-settings-layout {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .dm-data-grid .data-viewport {
    min-width: 0;
    min-height: 0;
    overflow: auto;
    overflow-anchor: none;
    position: relative;
  }

  .dm-data-grid table {
    border-collapse: separate;
    border-spacing: 0;
    table-layout: fixed;
    font: inherit;
  }

  .dm-data-grid thead {
    position: sticky;
    top: 0;
    z-index: 3;
    font-size: var(--dm-table-header-font-size, inherit);
    font-weight: var(--dm-table-header-weight, var(--grid-header-font-weight, 600));
    line-height: var(--dm-table-header-line-height, inherit);
  }

  .dm-data-grid th {
    background: var(--grid-header-bg, var(--color-surface-container, #f2f2f2));
    border-block-end: 1px solid var(--grid-border);
    text-align: start;
    font-weight: inherit;
    padding: 0;
  }

  .dm-data-grid td {
    background: var(--grid-row-bg, var(--color-surface, Canvas));
    padding: 0;
  }

  :host([striped]) .dm-data-grid tbody tr[data-parity='even'] > td {
    background: var(--grid-row-bg-alt, var(--color-surface-container-low, #f7f7f7));
  }

  .dm-data-grid tbody tr[data-selected] > td {
    background: var(
      --dm-table-selected,
      var(--grid-row-bg-selected, var(--color-secondary-container, #e4e1eb))
    );
  }

  .dm-data-grid tbody tr:hover:not([data-selected]) > td {
    background: var(
      --dm-table-hover,
      var(--grid-row-bg-hover, var(--color-surface-container, #f2f2f2))
    );
  }

  .dm-data-grid [data-pinned] {
    position: sticky;
    z-index: 1;
  }

  .dm-data-grid .data-cell,
  .dm-data-grid .data-heading {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    padding: var(--grid-padding-block) var(--grid-padding-inline);
    min-block-size: max(
      var(--grid-row-min),
      calc(var(--grid-line-size) + 2 * var(--grid-padding-block) + 1px)
    );
    border-block-end: 1px solid var(--grid-border);
    overflow: hidden;
  }

  .dm-data-grid .data-heading {
    gap: var(--grid-control-gap);
    min-block-size: max(
      var(--grid-header-min),
      calc(var(--grid-line-size) + 2 * var(--grid-padding-block))
    );
    border: 0;
  }

  .dm-data-grid .data-cell[data-align='right'] {
    justify-content: end;
  }
  .dm-data-grid .data-cell[data-align='center'] {
    justify-content: center;
  }

  .dm-data-grid :is(.data-selection, .data-actions) {
    justify-content: center;
    gap: 0.25rem;
    padding-inline: 0.25rem;
  }

  .dm-data-grid .data-selection input {
    margin: 0;
  }

  .dm-data-grid .data-cell > span {
    max-block-size: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dm-data-grid:not([data-virtual]) .data-cell[data-wrap] > span {
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .dm-data-grid[data-virtual] .data-cell {
    block-size: var(--grid-used-row-height);
    min-block-size: 0;
  }

  .dm-data-grid .data-row-probe {
    position: absolute;
    visibility: hidden;
    pointer-events: none;
    inset: 0 auto auto 0;
    box-sizing: border-box;
    min-block-size: var(--grid-row-min);
    inline-size: 1px;
    padding-block: var(--grid-padding-block);
    border-block-end: 1px solid transparent;
  }

  /* An actual line box tracks late font metrics even when the probe is hidden. */
  .dm-data-grid .data-row-probe::before {
    content: 'M';
    display: block;
    min-block-size: var(--grid-control-size);
  }

  .dm-data-grid .data-status {
    padding: var(--grid-padding-block) var(--grid-padding-inline);
  }

  .dm-data-grid button,
  .dm-data-grid select,
  .dm-data-grid input {
    font: inherit;
    color: inherit;
  }

  .dm-data-grid button:not(:disabled) {
    cursor: pointer;
  }

  .dm-data-grid
    :is(.grid-tools, .grid-settings, .grid-advanced-search, .grid-pager, .data-actions)
    button,
  .dm-data-grid
    :is(.grid-settings, .grid-advanced-search, .grid-pager)
    :is(select, input:not([type='checkbox'])) {
    min-block-size: 2rem;
    border: 1px solid var(--grid-border);
    border-radius: 0.375rem;
    background: var(--color-surface, Canvas);
  }

  .dm-data-grid
    :is(.grid-tools, .grid-settings, .grid-advanced-search, .grid-pager, .data-actions)
    button:hover:not(:disabled) {
    background: var(--color-surface-container, #f2f2f2);
  }

  .dm-data-grid
    :is(.grid-tools, .grid-settings, .grid-advanced-search, .grid-pager, .data-actions)
    button:disabled {
    opacity: 0.55;
  }

  .dm-data-grid .data-actions button {
    block-size: var(--grid-control-size);
    min-block-size: var(--grid-control-size);
  }

  .dm-data-grid .grid-tools [data-advanced-search] {
    min-block-size: 0;
    block-size: calc(100% - 2px);
    border: 0;
    border-inline-start: 1px solid var(--grid-border);
    border-start-start-radius: 0;
    border-end-start-radius: 0;
  }

  .dm-data-grid .data-sort {
    background: transparent;
    border: 0;
    text-align: start;
    padding: 0;
    min-height: var(--grid-control-size);
    max-width: 100%;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .dm-data-grid :focus-visible {
    outline: 2px solid var(--dm-table-focus, var(--color-primary, Highlight));
    outline-offset: -2px;
  }

  .dm-data-grid [hidden] {
    display: none !important;
  }
`;
