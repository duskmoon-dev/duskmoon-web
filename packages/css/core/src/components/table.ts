// Generated from table.css by scripts/table-styles.ts
export const tableStyles = {
  ".table": {
    "width": "100%",
    "borderCollapse": "collapse",
    "borderSpacing": "0",
    "fontSize": "var(--dm-table-font-size, 0.875rem)",
    "lineHeight": "var(--dm-table-line-height, 1.4)",
    "color": "var(--color-on-surface)"
  },
  ".table-surface": {
    "backgroundColor": "var(--color-surface)"
  },
  ".table thead, .table-header": {
    "backgroundColor": "var(--color-surface-container)"
  },
  ".table th, .table-header-cell": {
    "padding": "var(--dm-table-cell-padding-block, 0.75rem) var(--dm-table-cell-padding-inline, 1rem)",
    "height": "var(--dm-table-header-min-size, auto)",
    "fontSize": "var(--dm-table-header-font-size, inherit)",
    "fontWeight": "var(--dm-table-header-weight, 600)",
    "lineHeight": "var(--dm-table-header-line-height, inherit)",
    "textAlign": "left",
    "color": "var(--color-on-surface)",
    "borderBottom": "2px solid var(--color-outline)"
  },
  ".table tbody, .table-body": {
    "backgroundColor": "var(--color-surface)"
  },
  ".table td, .table-cell": {
    "padding": "var(--dm-table-cell-padding-block, 0.75rem) var(--dm-table-cell-padding-inline, 1rem)",
    "borderBottom": "1px solid var(--dm-table-border, var(--color-outline-variant))",
    "height": "var(--dm-table-row-min-size, auto)",
    "verticalAlign": "middle"
  },
  ".table tr:last-child td, .table-row:last-child .table-cell": {
    "borderBottom": "none"
  },
  ".table tfoot, .table-footer": {
    "backgroundColor": "var(--color-surface-container)",
    "fontWeight": "500"
  },
  ".table tfoot td": {
    "borderTop": "2px solid var(--color-outline)",
    "borderBottom": "none"
  },
  ".table-zebra tbody tr:nth-child(even), .table-zebra .table-row:nth-child(even), .table-striped tbody tr:nth-child(even), .table-striped .table-row:nth-child(even)": {
    "backgroundColor": "var(--color-surface-container-low)"
  },
  ".table-hover tbody tr:hover, .table-hover .table-row:hover": {
    "backgroundColor": "var(--dm-table-hover, var(--color-surface-container))"
  },
  ".table-bordered": {
    "border": "1px solid var(--color-outline)",
    "borderRadius": "var(--radius-sm)",
    "overflow": "hidden"
  },
  ".table-bordered th, .table-bordered td": {
    "border": "1px solid var(--color-outline-variant)"
  },
  ".table-borderless, .table-borderless th, .table-borderless td, .table-borderless tfoot td, .table-borderless .table-header-cell, .table-borderless .table-cell": {
    "border": "none"
  },
  ".table-compact, .table-sm": {
    "--dm-table-cell-padding-block": "0.25rem",
    "--dm-table-cell-padding-inline": "0.5rem",
    "--dm-table-control-size": "1.25rem",
    "--dm-table-gap": "0.25rem"
  },
  ".table-comfortable, .table-lg": {
    "--dm-table-cell-padding-block": "1rem",
    "--dm-table-cell-padding-inline": "1.25rem",
    "--dm-table-control-size": "2rem",
    "--dm-table-gap": "0.75rem"
  },
  ".table-font-12": {
    "--dm-table-font-size": "0.75rem"
  },
  ".table-font-13": {
    "--dm-table-font-size": "0.8125rem"
  },
  ".table-font-14": {
    "--dm-table-font-size": "0.875rem"
  },
  ".data-grid": {
    "minWidth": "0",
    "maxWidth": "100%",
    "fontSize": "var(--dm-table-font-size, 0.875rem)"
  },
  ".data-grid[data-grid-id]": {
    "position": "relative",
    "boxSizing": "border-box",
    "width": "100%",
    "border": "1px solid var(--color-outline-variant)",
    "borderRadius": "var(--radius-lg)",
    "background": "var(--color-surface)",
    "color": "var(--color-on-surface)",
    "boxShadow": "var(--shadow-sm)"
  },
  ".data-grid-toolbar, .data-grid-chips, .data-grid-filter, .data-grid-filter-editor, .data-grid-search, .data-grid-column-setting": {
    "minWidth": "0",
    "maxWidth": "100%",
    "display": "flex",
    "flexWrap": "wrap",
    "alignItems": "center",
    "gap": "var(--dm-table-gap, 0.5rem)"
  },
  ".data-grid-toolbar :is(button, select, input):not([type=checkbox]), .data-grid-chips button": {
    "minHeight": "var(--dm-table-control-size, 1.75rem)",
    "font": "inherit",
    "maxWidth": "100%"
  },
  ".data-grid input[type=checkbox]": {
    "maxInlineSize": "var(--dm-table-control-size, 1.75rem)",
    "maxBlockSize": "var(--dm-table-control-size, 1.75rem)"
  },
  ".data-grid-selection-cell": {
    "--dm-table-cell-padding-inline": "0px",
    "verticalAlign": "middle"
  },
  ".data-grid-selection-cell .checkbox": {
    "display": "grid",
    "marginInline": "auto"
  },
  ".data-grid-columns input[type=number]": {
    "inlineSize": "6em"
  },
  ".data-grid-columns": {
    "boxSizing": "border-box",
    "maxInlineSize": "min(100%, 100vw)",
    "overflow": "auto"
  },
  ".data-grid-viewport": {
    "position": "relative",
    "maxWidth": "100%",
    "overflow": "auto"
  },
  ".data-grid-body": {
    "position": "relative",
    "minInlineSize": "0"
  },
  ".data-grid-loading-status": {
    "position": "absolute",
    "zIndex": "3",
    "insetBlockStart": "0.375rem",
    "insetInlineEnd": "0.75rem",
    "padding": "0.25rem 0.625rem",
    "border": "1px solid var(--color-outline-variant)",
    "borderRadius": "var(--radius-md)",
    "background": "var(--color-surface-container)",
    "color": "var(--color-on-surface)",
    "boxShadow": "var(--shadow-sm)",
    "pointerEvents": "none"
  },
  ".data-grid[data-grid-id] > .data-grid-toolbar": {
    "justifyContent": "space-between",
    "gap": "0.75rem 1.25rem",
    "padding": "0.875rem clamp(0.75rem, 1.5vw, 1.25rem)",
    "borderBlockEnd": "1px solid var(--color-outline-variant)"
  },
  ".data-grid-toolbar-query, .data-grid-toolbar-extra, .data-grid-pagination, .data-grid-column-settings-actions": {
    "display": "flex",
    "flexWrap": "wrap",
    "alignItems": "center",
    "gap": "0.5rem",
    "minInlineSize": "0",
    "maxInlineSize": "100%"
  },
  ".data-grid-toolbar-query": {
    "flex": "1 1 15rem"
  },
  ".data-grid-toolbar-query > .data-grid-search, .data-grid-toolbar-query > .popover-wrapper.data-grid-search-box, .data-grid-toolbar-query > .popover-wrapper:has(> .data-grid-search-box:not(.data-grid-search-box-standalone))": {
    "flex": "1 1 14rem",
    "minInlineSize": "0",
    "maxInlineSize": "40rem"
  },
  ".data-grid-search-box": {
    "display": "flex",
    "alignItems": "center",
    "gap": "0.25rem",
    "minInlineSize": "0",
    "padding": "0.125rem 0.375rem",
    "border": "1px solid transparent",
    "borderRadius": "var(--radius-full)",
    "color": "var(--color-on-surface)",
    "backgroundColor": "var(--color-surface-container-high)"
  },
  ".data-grid-search-box:not(.data-grid-search-box-standalone)": {
    "inlineSize": "100%"
  },
  ".data-grid-search-box:focus-within": {
    "borderColor": "var(--color-primary)"
  },
  ".data-grid-search-box .data-grid-search": {
    "flex": "1",
    "overflow": "clip"
  },
  ".data-grid-search-box .input-affix-wrapper .input": {
    "border": "0",
    "outline": "0",
    "boxShadow": "none",
    "background": "transparent"
  },
  ".data-grid-search-box .data-grid-advanced-search-trigger": {
    "border": "0",
    "borderRadius": "var(--radius-full)",
    "color": "var(--color-on-surface-variant)",
    "background": "transparent"
  },
  ".data-grid-search-box .data-grid-advanced-search-trigger:is(:hover, [aria-expanded=\"true\"])": {
    "color": "var(--color-on-surface)",
    "background": "var(--color-surface-container-highest)"
  },
  ".data-grid-toolbar-settings": {
    "flex": "none",
    "marginInlineStart": "auto"
  },
  "dialog.modal.data-grid-settings-dialog": {
    "width": "min(42rem, calc(100% - 1.5rem))",
    "maxWidth": "none",
    "fontSize": "0.875rem"
  },
  "dialog.modal > .data-grid-settings-box": {
    "display": "flex",
    "flexDirection": "column",
    "padding": "0",
    "overflow": "hidden"
  },
  ".data-grid-settings-box > .modal-header": {
    "marginBlockEnd": "0",
    "padding": "1rem 1.25rem",
    "borderBlockEnd": "1px solid var(--color-outline-variant)"
  },
  ".data-grid-settings-box > .modal-body": {
    "minBlockSize": "0",
    "padding": "1.25rem",
    "overflow": "auto"
  },
  ".data-grid-settings-box > .modal-footer": {
    "margin": "0",
    "padding": "0.875rem 1.25rem",
    "borderBlockStart": "1px solid var(--color-outline-variant)"
  },
  ".data-grid-settings-section": {
    "display": "grid",
    "minInlineSize": "0",
    "gap": "0.75rem"
  },
  ".data-grid-settings-section + .data-grid-settings-section": {
    "marginBlockStart": "1.25rem",
    "paddingBlockStart": "1rem",
    "borderBlockStart": "1px solid var(--color-outline-variant)"
  },
  ".data-grid-settings-section > h3": {
    "margin": "0",
    "fontSize": "0.9375rem",
    "fontWeight": "600",
    "color": "var(--color-on-surface)"
  },
  ".data-grid-settings-display": {
    "display": "grid",
    "gridTemplateColumns": "repeat(auto-fit, minmax(min(100%, 9.5rem), 1fr))",
    "gap": "0.75rem 1rem",
    "alignItems": "end"
  },
  ".data-grid-settings-display .data-grid-field, .data-grid-column-setting-width, .data-grid-column-setting-pin": {
    "display": "grid",
    "minInlineSize": "0",
    "gap": "0.25rem",
    "fontSize": "0.8125rem",
    "color": "var(--color-on-surface-variant)"
  },
  ".data-grid-settings-display .data-grid-multi-sort": {
    "alignSelf": "center"
  },
  ".data-grid-settings-dialog :is(.select, .input), .data-grid-settings-dialog .data-grid-columns input[type=number]": {
    "inlineSize": "100%",
    "minInlineSize": "0"
  },
  ".data-grid-settings-dialog .data-grid-columns": {
    "display": "grid",
    "overflow": "visible"
  },
  ".data-grid-settings-dialog .data-grid-columns > input[type=search]": {
    "marginBlockEnd": "0.5rem"
  },
  ".data-grid-settings-dialog .data-grid-column-setting": {
    "display": "grid",
    "gridTemplateColumns": "repeat(auto-fit, minmax(min(100%, 8rem), 1fr))",
    "gap": "0.5rem 0.75rem",
    "paddingBlock": "0.625rem"
  },
  ".data-grid-settings-dialog .data-grid-column-setting:last-child": {
    "borderBlockEnd": "0"
  },
  ".data-grid-column-setting-name, .data-grid-column-setting-move": {
    "display": "flex",
    "alignItems": "center",
    "minInlineSize": "0",
    "gap": "0.25rem"
  },
  ".data-grid-column-setting-name": {
    "overflowWrap": "anywhere"
  },
  ".data-grid-column-setting-move": {
    "justifyContent": "flex-end"
  },
  ".data-grid-settings-actions": {
    "display": "flex",
    "inlineSize": "100%",
    "justifyContent": "space-between",
    "alignItems": "center",
    "gap": "0.75rem"
  },
  ".data-grid-settings-box .data-grid-settings-columns": {
    "containerType": "inline-size"
  },
  ".data-grid-column-setting-headings": {
    "display": "none"
  },
  ".data-grid-settings-box :is(.select, .input)": {
    "boxSizing": "border-box",
    "blockSize": "2.125rem",
    "paddingBlock": "0"
  },
  "@container (min-width: 32rem)": {
    ".data-grid-settings-box .data-grid-settings-columns :is(.data-grid-column-setting-headings, .data-grid-column-setting)": {
      "display": "grid",
      "gridTemplateColumns": "minmax(0, 1fr) 6rem 8rem 5rem",
      "columnGap": "1rem",
      "alignItems": "center"
    },
    ".data-grid-settings-box .data-grid-column-setting-headings": {
      "paddingBlock": "0.5rem",
      "borderBlockEnd": "1px solid var(--color-outline-variant)",
      "color": "var(--color-on-surface-variant)",
      "fontSize": "0.8125rem",
      "fontWeight": "600"
    },
    ".data-grid-column-setting-headings > :last-child": {
      "textAlign": "end"
    },
    ".data-grid-settings-box :is(.data-grid-column-setting-width, .data-grid-column-setting-pin) > span": {
      "display": "none"
    }
  },
  ".data-grid-query-popover[popover]": {
    "boxSizing": "border-box",
    "inlineSize": "min(22rem, calc(100vw - 2rem))",
    "minInlineSize": "0",
    "maxInlineSize": "calc(100vw - 1rem)",
    "maxBlockSize": "calc(100dvh - 2rem)",
    "overflow": "auto"
  },
  ".data-grid-filter-field, .data-grid-filter-value": {
    "display": "grid",
    "minInlineSize": "0",
    "gap": "0.25rem",
    "fontSize": "0.8125rem",
    "color": "var(--color-on-surface-variant)"
  },
  ".data-grid .popover.data-grid-advanced-search-popover[popover]": {
    "boxSizing": "border-box",
    "position": "fixed",
    "positionArea": "bottom",
    "justifySelf": "anchor-center",
    "positionTryOrder": "most-block-size",
    "positionTryFallbacks": "flip-block",
    "margin": "0.25rem 0.5rem",
    "inlineSize": "anchor-size(width, 32rem)",
    "minInlineSize": "min(26rem, calc(100vw - 1rem))",
    "maxInlineSize": "min(40rem, calc(100vw - 1rem))",
    "maxBlockSize": "min(34rem, calc(100% - 0.5rem))",
    "padding": "0",
    "transition": "none"
  },
  ".data-grid .popover.data-grid-advanced-search-popover:popover-open": {
    "display": "flex",
    "flexDirection": "column",
    "opacity": "1",
    "transform": "none"
  },
  ".data-grid-advanced-search": {
    "display": "flex",
    "flexDirection": "column",
    "minBlockSize": "0",
    "color": "var(--color-on-surface)"
  },
  ".data-grid-advanced-search > .popover-title": {
    "flex": "none",
    "padding": "1rem 1.25rem 0.375rem"
  },
  ".data-grid-advanced-search-fields": {
    "display": "grid",
    "gap": "0.75rem",
    "padding": "0.5rem 1.25rem 1rem",
    "minBlockSize": "0",
    "overflow": "auto",
    "overscrollBehavior": "contain"
  },
  ".data-grid-advanced-search-field, .data-grid-advanced-search-keyword": {
    "display": "flex",
    "flexWrap": "wrap",
    "alignItems": "baseline",
    "gap": "0.25rem 0.75rem",
    "minInlineSize": "0"
  },
  ".data-grid-advanced-search-label, .data-grid-advanced-search-keyword > span": {
    "flex": "1 0 5.5rem",
    "overflowWrap": "anywhere",
    "color": "var(--color-on-surface-variant)"
  },
  ".data-grid-advanced-search-field-controls, .data-grid-advanced-search-keyword > input": {
    "flex": "5 1 14rem",
    "minInlineSize": "0"
  },
  ".data-grid-advanced-search-condition": {
    "display": "flex",
    "flexWrap": "wrap",
    "alignItems": "end",
    "gap": "0.375rem 0.65rem"
  },
  ".data-grid-advanced-search-condition + .data-grid-advanced-search-condition": {
    "marginBlockStart": "0.375rem"
  },
  ".data-grid-advanced-search-condition > .select": {
    "flex": "0 1 6.75rem"
  },
  ".data-grid-advanced-search-condition > .data-grid-filter-value": {
    "flex": "1 1 4.25rem"
  },
  ".data-grid-filter-value.data-grid-radio-filter, .data-grid-radio-filter [role=\"radiogroup\"]": {
    "display": "flex",
    "alignItems": "center",
    "flexWrap": "wrap",
    "gap": "0.25rem 0.75rem"
  },
  ".data-grid-advanced-search-field-controls:has(.data-grid-timestamp-filter)": {
    "flexBasis": "20rem"
  },
  ".data-grid-advanced-search-condition > .data-grid-timestamp-filter": {
    "flex": "1 1 16rem"
  },
  ".data-grid-timestamp-filter .dm-datetime-picker[data-range] .dm-datetime-fields": {
    "gridTemplateColumns": "minmax(0, 1fr) auto"
  },
  ".data-grid-timestamp-filter .dm-datetime-picker[data-range] [data-input=\"1\"]": {
    "gridColumn": "1",
    "gridRow": "2"
  },
  ".data-grid-timestamp-filter .dm-datetime-picker[data-range] .dm-datetime-actions": {
    "gridColumn": "2",
    "gridRow": "1 / span 2"
  },
  ".data-grid-timestamp-filter .dm-datetime-separator": {
    "display": "none"
  },
  ".data-grid-advanced-search-condition .data-grid-filter-value > span": {
    "display": "none"
  },
  ".data-grid-advanced-search-condition:has(.data-grid-filter-value + .data-grid-filter-value) .data-grid-filter-value:has(input[type=\"date\"]) > span": {
    "display": "block",
    "fontSize": "0.75rem"
  },
  ".data-grid-advanced-search :is(.select, .input)": {
    "boxSizing": "border-box",
    "inlineSize": "100%",
    "minInlineSize": "0",
    "border": "0",
    "borderBottom": "1px solid var(--color-outline)",
    "borderRadius": "0",
    "backgroundColor": "transparent",
    "boxShadow": "none"
  },
  ".data-grid-advanced-search :is(.select, .input):focus-visible": {
    "borderColor": "var(--color-primary)",
    "outline": "none",
    "boxShadow": "inset 0 -1px var(--color-primary)"
  },
  ".data-grid-advanced-search-actions": {
    "display": "flex",
    "flex": "none",
    "justifyContent": "flex-end",
    "gap": "0.5rem",
    "borderBlockStart": "1px solid var(--color-outline-variant)",
    "padding": "0.75rem 1.25rem"
  },
  ".data-grid-advanced-search-actions .btn": {
    "borderRadius": "var(--radius-full)"
  },
  ".data-grid-advanced-search [role=\"alert\"]": {
    "margin": "0",
    "padding": "0.5rem 1.25rem",
    "color": "var(--color-error)"
  },
  ".data-grid-query-details, .data-grid-query-section": {
    "display": "grid",
    "minInlineSize": "0",
    "gap": "0.375rem"
  },
  ".data-grid-query-details": {
    "gap": "0.75rem"
  },
  ".data-grid-query-details :is(p, ol)": {
    "margin": "0"
  },
  ".data-grid-query-label, .data-grid-query-details p": {
    "fontSize": "0.8125rem",
    "color": "var(--color-on-surface-variant)"
  },
  ".data-grid-query-section .btn": {
    "justifySelf": "start",
    "maxInlineSize": "100%",
    "whiteSpace": "normal",
    "overflowWrap": "anywhere",
    "textAlign": "start"
  },
  ".data-grid-query-sort": {
    "display": "grid",
    "gap": "0.375rem",
    "paddingInlineStart": "1.5rem",
    "listStyle": "decimal"
  },
  ".data-grid-query-actions": {
    "display": "flex",
    "flexWrap": "wrap",
    "justifyContent": "flex-end",
    "gap": "0.375rem",
    "borderBlockStart": "1px solid var(--color-outline-variant)",
    "paddingBlockStart": "0.625rem"
  },
  ".data-grid-search .input-affix-wrapper": {
    "position": "relative",
    "flex": "1 1 8rem",
    "minInlineSize": "0",
    "display": "flex",
    "alignItems": "center"
  },
  ".data-grid-search .input-affix-wrapper .input": {
    "inlineSize": "100%",
    "minInlineSize": "0",
    "paddingInline": "2.375rem"
  },
  ".data-grid-search .input-prefix, .data-grid-search .input-suffix": {
    "position": "absolute",
    "display": "inline-flex",
    "alignItems": "center",
    "color": "var(--color-on-surface-variant)"
  },
  ".data-grid-search .input-prefix": {
    "insetInlineStart": "0.75rem",
    "pointerEvents": "none"
  },
  ".data-grid-search .input-prefix:has(button)": {
    "insetInlineStart": "0.25rem",
    "pointerEvents": "auto"
  },
  ".data-grid-search .input-suffix": {
    "insetInlineEnd": "0.25rem"
  },
  ".data-grid-search input::-webkit-search-cancel-button": {
    "display": "none"
  },
  ".data-grid-search-clear": {
    "display": "inline-grid",
    "placeItems": "center"
  },
  ".data-grid[data-grid-id] .data-grid-viewport": {
    "inlineSize": "100%",
    "minInlineSize": "0"
  },
  ".data-grid[data-grid-id] .data-grid-viewport th": {
    "borderBlockEnd": "1px solid var(--color-outline-variant)",
    "color": "var(--color-on-surface-variant)"
  },
  ".data-grid[data-grid-id] .data-grid-viewport tr[data-row-id]:hover td": {
    "backgroundColor": "var(--dm-table-hover, var(--color-surface-container))"
  },
  ".data-grid[data-grid-id] .data-grid-viewport tr.table-row-selected:hover td": {
    "backgroundColor": "var(--dm-table-selected, var(--color-primary-container))"
  },
  ".data-grid .data-grid-actions-cell": {
    "textAlign": "center"
  },
  ".data-grid[data-pinned-actions] .data-grid-actions-cell": {
    "position": "sticky",
    "right": "0",
    "zIndex": "1",
    "backgroundColor": "var(--color-surface)",
    "borderInlineStart": "1px solid var(--color-outline-variant)"
  },
  ".data-grid[data-pinned-actions] th.data-grid-actions-cell": {
    "backgroundColor": "var(--color-surface-container)"
  },
  ".data-grid[data-pinned-actions] .table-row-selected .data-grid-actions-cell": {
    "backgroundColor": "var(--dm-table-selected, var(--color-primary-container))"
  },
  ".data-grid-row-actions": {
    "display": "inline-flex",
    "alignItems": "center",
    "gap": "0.25rem",
    "verticalAlign": "middle"
  },
  ".data-grid-row-actions .btn": {
    "inlineSize": "var(--dm-table-control-size)",
    "blockSize": "var(--dm-table-control-size)",
    "minBlockSize": "0",
    "padding": "0"
  },
  ".data-grid-row-actions .tooltip-rich-title, .data-grid-row-actions .tooltip-rich-description": {
    "display": "block"
  },
  ".data-grid-pagination": {
    "padding": "0.75rem clamp(0.75rem, 1.5vw, 1.25rem)",
    "borderBlockStart": "1px solid var(--color-outline-variant)"
  },
  ".data-grid-pagination .pagination": {
    "maxInlineSize": "100%",
    "justifyContent": "flex-start"
  },
  ".data-grid-pagination span.pagination-item": {
    "cursor": "default"
  },
  ".data-grid-column-settings > .data-grid-columns": {
    "display": "grid",
    "gap": "0.5rem",
    "padding": "0.875rem",
    "border": "1px solid var(--color-outline-variant)",
    "borderRadius": "var(--radius-md)",
    "background": "var(--color-surface-container)",
    "color": "var(--color-on-surface)",
    "boxShadow": "var(--shadow-md)"
  },
  ".data-grid-toolbar .data-grid-column-settings > .data-grid-columns": {
    "position": "absolute",
    "zIndex": "20",
    "insetInlineEnd": "0",
    "inlineSize": "min(100%, 32rem)",
    "maxBlockSize": "min(26rem, 65vh)",
    "marginBlockStart": "0.375rem"
  },
  ".data-grid-column-setting": {
    "paddingBlock": "0.375rem",
    "borderBlockEnd": "1px solid var(--color-outline-variant)"
  },
  ".data-grid-column-setting-visibility": {
    "flex": "1 1 7rem"
  },
  ".data-grid-column-settings-actions": {
    "justifyContent": "flex-end"
  },
  ".table-sort": {
    "cursor": "pointer",
    "userSelect": "none"
  },
  ".data-grid button.table-sort": {
    "appearance": "none",
    "border": "0",
    "padding": "0",
    "background": "transparent",
    "color": "inherit",
    "font": "inherit"
  },
  ".data-grid button.table-sort:not(:has(.table-sort-icon))::after": {
    "content": "'↕'",
    "marginInlineStart": "0.25rem",
    "opacity": "0.6"
  },
  ".table-sort:focus-visible, .data-grid button:focus-visible": {
    "outline": "2px solid var(--dm-table-focus, var(--color-primary, Highlight))",
    "outlineOffset": "-2px"
  },
  ".data-grid-viewport .btn": {
    "transitionProperty": "background-color, border-color, color, filter, transform"
  },
  ".data-grid-viewport .btn:focus-visible": {
    "boxShadow": "none"
  },
  ".table-fixed": {
    "tableLayout": "fixed"
  },
  ".table-sticky thead, .table-sticky .table-header": {
    "position": "sticky",
    "top": "0",
    "zIndex": "10",
    "backgroundColor": "var(--color-surface-container)",
    "boxShadow": "var(--shadow-xs)"
  },
  ".table-sticky th, .table-sticky thead th, .table-sticky .table-header-cell": {
    "position": "sticky",
    "top": "0",
    "zIndex": "10",
    "backgroundColor": "var(--color-surface-container)",
    "boxShadow": "var(--shadow-xs)"
  },
  ".table-sortable th": {
    "cursor": "pointer",
    "userSelect": "none"
  },
  ".table-sortable th:hover": {
    "backgroundColor": "var(--color-surface-container-high)"
  },
  ".table-sort-asc::after": {
    "content": "' ↑'",
    "opacity": "0.7"
  },
  ".table-sort-desc::after": {
    "content": "' ↓'",
    "opacity": "0.7"
  },
  ".table-selectable tbody tr, .table-selectable .table-row": {
    "cursor": "pointer"
  },
  ".table-selectable tbody tr:hover, .table-selectable .table-row:hover": {
    "backgroundColor": "color-mix(in oklch, var(--color-on-surface) 8%, transparent)"
  },
  ".table-row-selected, .table tr.selected, .table-hover tbody tr:is(.selected, .table-row-selected), .table-hover .table-row:is(.selected, .table-row-selected), .table-selectable tbody tr.table-row-selected, .table-selectable .table-row.table-row-selected, .table-selectable tbody tr.selected, .table-selectable .table-row.selected": {
    "backgroundColor": "var(--dm-table-selected, var(--color-primary-container))",
    "color": "var(--color-on-primary-container)"
  },
  ".table-numeric": {
    "textAlign": "end",
    "fontVariantNumeric": "tabular-nums"
  },
  ".table-center": {
    "textAlign": "center"
  },
  ".table-actions": {
    "whiteSpace": "nowrap",
    "textAlign": "end"
  },
  ".table-checkbox": {
    "inlineSize": "1%"
  },
  ".table-sort-icon": {
    "display": "inline-block",
    "marginInlineStart": "0.25rem"
  },
  ".table-row-clickable, .table tbody tr[data-href]": {
    "cursor": "pointer"
  },
  ".table-responsive": {
    "display": "block",
    "width": "100%",
    "overflowX": "auto",
    "WebkitOverflowScrolling": "touch"
  },
  ".table-responsive .table": {
    "minWidth": "100%"
  },
  ".table caption, .table-caption": {
    "padding": "0.75rem",
    "fontSize": "0.875rem",
    "color": "var(--color-on-surface-variant)",
    "textAlign": "left",
    "captionSide": "bottom"
  },
  ".table-empty": {
    "textAlign": "center",
    "padding": "2rem",
    "color": "var(--color-on-surface-variant)"
  },
  ".table-loading": {
    "position": "relative"
  },
  ".table-loading::after": {
    "content": "''",
    "position": "absolute",
    "inset": "0",
    "backgroundColor": "var(--color-surface)",
    "opacity": "0.7"
  },
  ".table-pin-left": {
    "position": "sticky",
    "left": "0",
    "backgroundColor": "inherit",
    "zIndex": "1"
  },
  ".table-pin-right": {
    "position": "sticky",
    "right": "0",
    "backgroundColor": "inherit",
    "zIndex": "1"
  },
  ".table tr:focus-visible, .table-row:focus-visible": {
    "outline": "none",
    "boxShadow": "0 0 0 3px var(--dm-table-focus, color-mix(in oklch, currentColor 20%, transparent))"
  }
};
