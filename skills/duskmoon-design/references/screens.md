# Screen patterns

## Order queue

A support agent needs to find an order, check payment and open the record. Lead with the search field and results. Keep each customer with their linked order number so payment and total stay visible on narrow screens. Put the currency in the column header and right-align amounts. Keep the page heading, filters and paging outside the scrolling table.

This example uses `@duskmoon-dev/core@2.7.1`. Load `@duskmoon-dev/core/standalone.css` once through the app's CSS build or serve the compiled stylesheet. Use the app's routes for the form and links. The server reads `q`, restores its value and renders the filtered rows.

```html
<main class="orders">
  <h1 id="orders-heading">Orders</h1>
  <form role="search" action="/orders" method="get">
    <label for="order-query">Order number or customer</label>
    <div class="order-query">
      <input id="order-query" class="input" type="search" name="q">
      <button type="submit" class="btn btn-primary">Search</button>
    </div>
  </form>
  <div class="order-results" role="region" aria-label="Order results" tabindex="0">
    <table class="table" aria-labelledby="orders-heading">
      <thead>
        <tr>
          <th scope="col">Order</th>
          <th scope="col">Payment</th><th scope="col">Total (USD)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><a href="/orders/1048">#1048</a><span>Rina Park</span></td>
          <td>Awaiting payment</td><td>82.40</td>
        </tr>
        <tr>
          <td><a href="/orders/1049">#1049</a><span>Leo Silva</span></td>
          <td>Paid</td><td>119.00</td>
        </tr>
      </tbody>
    </table>
  </div>
</main>
```

```css
.orders {
  box-sizing: border-box;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--spacing-6);
  max-inline-size: 64rem;
  margin-inline: auto;
  padding: var(--spacing-4);
  font-family: var(--font-sans, system-ui, sans-serif);
  line-height: 1.5;
  color: var(--color-on-surface);
  background: var(--color-surface);
}
.orders h1 { margin: 0; font-size: 1.5rem; font-weight: 600; }
.orders :is(input, button) { font: inherit; }
.order-query {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-2);
  margin-block-start: var(--spacing-2);
}
.order-query .input { flex: 1 1 10rem; min-inline-size: 0; }
.order-results { overflow-x: auto; }
.order-results .table {
  --dm-table-cell-padding-inline: clamp(var(--spacing-2), 2vw, var(--spacing-4));
}
.order-results td:first-child span { display: block; color: var(--color-on-surface-variant); }
.order-results td:last-child { white-space: nowrap; }
.order-results :is(th, td):last-child { text-align: end; font-variant-numeric: tabular-nums; }
.order-results a { color: var(--color-on-primary-container); text-decoration: underline; }
.orders :focus-visible { outline: 2px solid var(--color-on-primary-container); outline-offset: 2px; }
```

Try a long customer name and the largest expected total. Let text wrap and keep the numeric amount together. If a row must scroll, only the results region should move. Verify the query and Search button remain reachable at 320px and at increased text sizes.

For asynchronous data, distinguish the first load, a refresh with cached rows, a filtered list with no matches, a genuinely empty account and a failed request. Offer **Clear filters** for no matches, **Create order** only when creation is possible, and **Retry** for a failed load. Announce the new result count without moving focus on every keystroke.

When the task grows to include pinned columns, bulk selection and saved views, switch to the host's Data Grid. Reuse its toolbar and pager. Preserve stable IDs across pages, keep filter edits as a draft until Apply, and reset the page on a new query. Do not put a second pager on the same result set.

## Settings and forms

For “Email me a weekly summary”, put a switch and its explanation in a Notifications section. Use a link row for managing recipients. If choosing a schedule takes a range and a timezone, move those controls into a stacked row or a dedicated form. A link containing a second clickable control makes keyboard interaction ambiguous.

Choose the save model before drawing actions. For an immediate preference, indicate pending work on that row, prevent duplicate requests and restore the last confirmed value on failure. Keep keyboard focus on the switch so the user can retry with Space. For a multi-field form, keep edits local, show field errors by their labels and make the submit action explicit. Preserve user input after a failed save. Test the unchecked value and the Enter key in the actual form.

## Navigation and dashboards

- In an operations console, keep persistent destinations in the sidebar and the current page title and actions in the main area. Core supplies `.console-page` and `.sidebar-layout`. Collapse navigation into a labeled trigger on narrow screens. Return focus to it after dismissal.
- Use `.sign-page` for a focused sign-in task and `.home-page` for a public introduction when the app needs those shells. Keep the form or next action ahead of decorative CSS Art on small screens.
- For “Why did orders drop?”, put a time range and trend chart above the records that explain the change. Give the chart and list the same filters and units. Provide a comparable previous period if available. A zero and a missing measurement need different labels.

## Writing and previewing

Use a Markdown editor for prose with Write and Preview modes. Keep the same instance while changing theme or switching views. Put save status near the document title and recovery next to the failed action. For source code, give the editor a bounded height, a language selector and room for the cursor to remain visible when the keyboard opens. Check that Tab and Escape reach the surrounding controls through the editor's supported keyboard behavior.
