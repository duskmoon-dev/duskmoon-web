# DataGrid protocol v1

The protocol uses JSON-compatible data with camel-case keys. The portable types live in `packages/engines/data-grid-core/src/types.ts`. Each renderer owns its column accessors, comparators, and cell renderers. Runtime validation covers column metadata, query rules, row IDs, request revisions, and view snapshots.

## Columns and state

- Column IDs identify state and may differ from field names and labels. The engine rejects empty IDs, duplicate IDs, inherited object keys, and the reserved column ID `__global__`. A projected field name is an exact property key. An adapter can supply an accessor for nested data.
- `valueType` is `text`, `number`, `boolean`, `date`, `timestamp`, or `enum`. `searchable: true` opts a field into keyword matching. The presence of `filter` and `sort` enables those behaviors. A filter without explicit operators uses the type's default operator list. A sort without directions cycles through ascending, descending, and cleared. An explicit list sets cycle order and allowed directions. `sort.priority` is ascending numeric order for default sort rules, with column order breaking ties.
- `query` contains `keyword`, `filters`, `sorting`, `pageIndex`, and `pageSize`. Pagination uses zero-based indexes and positive integer page sizes. Changing the keyword, filter, sort, or page size resets the page index in the same state transition. Repeating the current value is a no-op.
- `view` contains `density`, `fontSize` in CSS pixels, and an ordered list of `{id,hidden,width,pin}`. Presentation changes keep the query intact. Pins are `left`, `right`, or `null`. Pinned groups retain the visible relative order within their group. Non-movable columns keep their schema slot. Widths respect min and max and cannot change on a non-resizable column. A column with `hideable: false` is always present.
- `selection.rowIds` contains explicit record IDs. A page-level selection action adds or removes only that page's IDs. The app may persist IDs across queries and pages and resolve record objects when it holds their data.
- A view snapshot is `{version:1,gridId,schemaVersion,view}`. The grid ID scopes restoration to one grid. Any positive schema version within v1 is accepted and its columns are reconciled by ID. Removed columns are dropped, new columns receive defaults, and current locks and bounds apply. A serialized view contains only presentation data.

## Query semantics

- A keyword is trimmed. It matches any searchable string, number, or boolean after NFKC normalization and locale-independent lowercasing. Matching is substring-based. Hidden fields retain their search eligibility. Where the schema has zero searchable fields, the keyword has no effect on rows.
- All filter rules combine with AND. A rule uses `{columnId,operator,value}` except null tests, which have no value. An action updates the one rule with matching column ID and operator. Nested expressions and unconfigured operators are rejected.
- Text supports `contains` and `eq` with the same normalization as keyword matching. Numeric equality and `range` use finite numbers. Number and timestamp columns can explicitly enable `gt`, `gte`, `lt` and `lte`. Each compares a present, valid row value to one finite number or zoned timestamp. Only `gte` and `lte` include the boundary. Boolean equality accepts booleans. Enum `in` matches any of its nonempty list of scalar values with strict equality. Enum `eq` uses the same membership semantics with one value.
- `isNull` and `eq` with a null operand match both explicit null and missing properties. `isNotNull` matches any present non-null value. A null enum option matches either null or missing. The empty string, zero, and false are distinct values. Invalid row values participate in null tests according to presence, but fail typed match predicates.
- Dates are valid calendar days in `YYYY-MM-DD` form and compare as date strings. Timestamps are ISO 8601 strings with seconds, optional 1–3 fractional digits, and a required zone offset or `Z`. Timestamps compare by instant. Range endpoints are inclusive. One endpoint can be null for an open bound. Both null, reversed bounds, invalid dates, and zone-less timestamps are rejected.
- Sorting follows the ordered rule array. Text compares normalized UTF-16 strings lexically and number, boolean, date and timestamp use their native order. Enum sorts booleans, numbers, then strings, with ascending value order within each type. Missing, null, and invalid values compare equally and follow valid values in ascending order. Descending reverses the comparison. Exact ties retain input row order. Server-paginated queries should append a stable row ID as the final tie-breaker.
- Server adapters must map column IDs to approved backend field names and validate the operators. Database collation, Unicode normalization, and null ordering require explicit backend implementation or documented differences. A column can provide server facet choices and counts through the data result. Page-local counts do not describe the whole result set.

## Request and event semantics

Client mode runs filtering, sorting, then pagination through TanStack Table. Server mode receives a prepared page and passes those rows through. A known count supplies page limits. An unknown count uses `hasNextPage`. A newly reduced count clamps a stale page to the last available page, with page zero used for an empty result.

Each request has `{instanceId,queryKey,requestId}`. A mounted instance supplies a distinct instance ID. `queryKey` identifies the submitted normalized query, including page. The result echoes the token and supplies a monotonically increasing `revision` for successive updates of that request. Identical or older revisions are ignored. Query changes, replacement requests, and disposal invalidate prior pending work. Apps may additionally cancel transport requests.

Events carry `{type:"query",query}`, `{type:"view",view}`, `{type:"selection",selection}`, `{type:"row",rowId,action}`, `{type:"reset",scope}`, or `{type:"restore",view}`. User actions propose one update per affected state slice. Reset and restore add their own notification when the action changes state. A controlled slice changes when the owner applies incoming state. Incoming state and result revisions are applied without emitting user action events. View state and selection remain independent from request revisions.

## Fixtures

`fixture.json` records a mixed-type dataset and steps with expected row ID order, resulting query and page metadata. It can be imported by a framework test or translated into that framework's projected records. Virtual row counts and browser geometry are covered by renderer-level tests.
