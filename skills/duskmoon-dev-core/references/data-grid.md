# Static Data Grid with Core CSS

Install `@duskmoon-dev/core@2.5.1`. In a stylesheet processed by your app, load the prebuilt CSS with `@import "@duskmoon-dev/core/standalone.css";`. For a plain HTML page, serve the CSS from that package export and reference it with a `<link rel="stylesheet">`. Set `data-theme="sunshine"` or `data-theme="moonlight"` on the document root.

The `table.css` component export includes the grid layout and `pagination.css` includes the pager. For the example below, a selective build also needs the base, theme, and the `button`, `checkbox`, `input`, `select`, `popover`, `modal`, and `tooltip` component styles.

## Markup

This example renders one selected order and page two. Replace its URLs and field names with your application's routes and parameters. Assign unique IDs and CSS anchor names for each grid and action hint.

```html
<section class="data-grid table-compact table-font-13" data-grid-id="orders"
         data-pinned-actions aria-label="Orders">
  <div class="data-grid-toolbar">
    <div class="data-grid-toolbar-query">
      <div class="popover-wrapper data-grid-search-box" style="anchor-name: --orders-search">
        <form class="data-grid-search" action="/orders" role="search" aria-label="Quick search">
          <span class="input-affix-wrapper">
            <input class="input" type="search" name="q" placeholder="Search" aria-label="Search orders">
          </span>
        </form>
        <button class="btn btn-sm btn-square data-grid-advanced-search-trigger" type="button"
                popovertarget="orders-advanced" aria-label="Advanced search" aria-haspopup="dialog">☷</button>
        <section id="orders-advanced" class="popover popover-bottom data-grid-advanced-search-popover"
                 style="position-anchor: --orders-search" popover="auto"
                 role="dialog" aria-label="Advanced search">
          <form class="data-grid-advanced-search" action="/orders">
            <strong class="popover-title">Advanced search</strong>
            <div class="data-grid-advanced-search-fields">
              <label class="data-grid-advanced-search-keyword">
                <span>Customer</span>
                <input class="input input-sm" name="customer">
              </label>
            </div>
            <div class="data-grid-advanced-search-actions">
              <button class="btn btn-sm btn-text" type="button" popovertarget="orders-advanced"
                      popovertargetaction="hide">Cancel</button>
              <button class="btn btn-sm btn-primary" type="submit">Search</button>
            </div>
          </form>
        </section>
      </div>
      <button class="btn btn-sm btn-square btn-outlined" type="button" popovertarget="orders-query"
              aria-label="Query details" aria-haspopup="dialog" style="anchor-name: --orders-query">ⓘ</button>
      <section id="orders-query" class="popover popover-bottom data-grid-query-popover"
               style="position-anchor: --orders-query" popover="auto"
               role="dialog" aria-label="Query details">
        <div class="data-grid-query-details">
          <strong>Query details</strong>
          <span class="data-grid-query-label">Sorting</span>
          <ol class="data-grid-query-sort"><li>Order ascending</li></ol>
        </div>
      </section>
    </div>
    <div class="data-grid-toolbar-settings">
      <button class="btn btn-sm btn-square btn-outlined" type="button" commandfor="orders-settings"
              command="show-modal" aria-label="Grid settings" aria-haspopup="dialog">⚙</button>
    </div>
  </div>

  <div class="data-grid-viewport" role="region" aria-label="Orders table viewport" tabindex="0">
    <table class="table table-fixed" aria-label="Orders" style="min-inline-size: 29rem">
      <colgroup><col style="width: 3rem"><col><col><col style="width: 5rem"></colgroup>
      <thead>
        <tr>
          <th class="data-grid-selection-cell" scope="col">
            <input class="checkbox checkbox-sm" type="checkbox" aria-label="Select all orders on this page" checked>
          </th>
          <th scope="col" aria-sort="ascending">Order</th>
          <th scope="col">Customer</th>
          <th class="data-grid-actions-cell" scope="col">Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr data-row-id="1048" class="table-row-selected">
          <td class="data-grid-selection-cell">
            <input class="checkbox checkbox-sm" type="checkbox" name="selected_order" value="1048"
                   aria-label="Select order 1048" checked>
          </td>
          <td>#1048</td>
          <td>Kim Park</td>
          <td class="data-grid-actions-cell">
            <div class="data-grid-row-actions">
              <a class="btn btn-sm btn-square btn-ghost" href="/orders/1048/edit"
                 aria-label="Edit order 1048" aria-describedby="edit-1048-description"
                 interestfor="edit-1048-hint" style="anchor-name: --edit-1048"><span aria-hidden="true">✎</span></a>
              <div class="tooltip tooltip-rich" id="edit-1048-hint" role="tooltip"
                   popover="hint" style="position-anchor: --edit-1048">
                <div class="tooltip-rich-title">Edit order</div>
                <div class="tooltip-rich-description" id="edit-1048-description">Update customer and payment details.</div>
              </div>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="data-grid-pagination">
    <nav class="pagination pagination-sm pagination-outlined" aria-label="Order pages" style="overflow-x: auto">
      <a class="pagination-prev" href="/orders?page=1" aria-label="Previous page"><span aria-hidden="true">‹</span></a>
      <a class="pagination-item" href="/orders?page=1">1</a>
      <span class="pagination-item" aria-current="page">2</span>
      <a class="pagination-item" href="/orders?page=3">3</a>
      <a class="pagination-next" href="/orders?page=3" aria-label="Next page"><span aria-hidden="true">›</span></a>
      <label class="pagination-size-changer">
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="m12 3 9 5-9 5-9-5 9-5Zm9 9-9 5-9-5m18 4-9 5-9-5"/>
        </svg>
        <select name="page_size" aria-label="Rows per page"><option>10</option><option selected>20</option><option>50</option></select>
        <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="m6 9 6 6 6-6"/>
        </svg>
      </label>
      <label class="pagination-jumper">
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M3 12h13m-5-5 5 5-5 5m8-13v16"/>
        </svg>
        <input type="number" name="page" min="1" max="3" value="2" aria-label="Jump to page">
      </label>
    </nav>
  </div>

  <dialog class="modal modal-scrollable data-grid-settings-dialog" id="orders-settings"
          aria-labelledby="orders-settings-title">
    <div class="modal-box data-grid-settings-box">
      <header class="modal-header"><h2 class="modal-title" id="orders-settings-title">Grid settings</h2></header>
      <div class="modal-body">
        <section class="data-grid-settings-section" aria-labelledby="orders-display-title">
          <h3 id="orders-display-title">Display</h3>
          <div class="data-grid-settings-display">
            <label class="data-grid-field">
              <span>Density</span>
              <select class="select select-sm select-outlined" name="density"><option selected>Compact</option><option>Comfortable</option></select>
            </label>
          </div>
        </section>
      </div>
      <form class="modal-footer" method="dialog">
        <button class="btn btn-sm btn-primary" type="submit" autofocus>Done</button>
      </form>
    </div>
  </dialog>
</section>
```

## Connect it to your application

- Use the quick form for search as the user types or on submit. Keep advanced criteria in the popover, apply on form submit, and show active filters and sort order in the query details popover.
- Preserve the pager and last confirmed page count while a new page is loading. Update the table body when data arrives. On page-size change reset to the first page, and validate the jump input against the known page count. Keep accessible labels when using icons and numbers alone. Allow horizontal scrolling on narrow screens to keep the page buttons, size selector, and jump input in one row.
- Match checkbox values to stable row IDs and update each selected row's `.table-row-selected` class. Use `.data-grid-selection-cell` on both header and row checkbox cells. Set the header checkbox's `checked` property when the whole page is selected and its `indeterminate` property when only part of the page is selected.
- Set `data-pinned-actions` on the grid and `.data-grid-actions-cell` on the Actions header and cells. For a clickable action that changes data, use a native button and handle the action in your application. Native `interestfor` displays the optional hover or focus hint where supported.
- Set density with `.table-compact` or `.table-comfortable` and text size with `.table-font-12`, `.table-font-13`, or `.table-font-14` on the grid. The dialog can also contain `.data-grid-settings-columns` with `.data-grid-columns` and a `.data-grid-column-setting` per column. Wire the controls to the visibility, width, pinning, order, and sorting state. For browsers without dialog commands, call `showModal()` from the settings button's click handler.

See the rendered showcase for the complete settings panel and field conditions. [Core Data Grid](https://duskmoon-dev.github.io/duskmoon-web/core/docs/en/components/data-grid/) · [Versioned showcase source](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.5.1/apps/css-docs/src/content/docs/en/components/data-grid.mdx)
