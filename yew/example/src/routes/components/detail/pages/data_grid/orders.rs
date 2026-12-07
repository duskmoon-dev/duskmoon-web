use serde_json::Value;
use std::{collections::BTreeMap, rc::Rc};
use web_sys::{HtmlDialogElement, HtmlInputElement, HtmlSelectElement};
use yew::prelude::*;
use yew_duskmoon::{
    DataGrid, GridAlign, GridColumn, GridColumnView, GridDensity, GridDirection, GridFilterSpec,
    GridOption, GridPin, GridQuery, GridRow, GridRowAction, GridRowActionIcon, GridSelection,
    GridSort, GridSortSpec, GridToolbarAction, GridValueType, GridView,
};

#[derive(Clone, Copy, PartialEq, Eq)]
pub(super) enum Example {
    Orders,
    Ledger,
    Initial,
    Refreshing,
    Empty,
    Error,
}
impl Example {
    pub(super) const ALL: [Self; 6] = [
        Self::Orders,
        Self::Ledger,
        Self::Initial,
        Self::Refreshing,
        Self::Empty,
        Self::Error,
    ];
    pub(super) fn title(self) -> &'static str {
        match self {
            Self::Orders => "Orders",
            Self::Ledger => "Scrollable order ledger",
            Self::Initial => "Initial loading",
            Self::Refreshing => "Refreshing",
            Self::Empty => "Empty data",
            Self::Error => "Load error",
        }
    }
    fn id(self) -> &'static str {
        match self {
            Self::Orders => "orders",
            Self::Ledger => "ledger",
            Self::Initial => "initial",
            Self::Refreshing => "refreshing",
            Self::Empty => "empty",
            Self::Error => "error",
        }
    }
    fn primary(self) -> bool {
        matches!(self, Self::Orders | Self::Ledger)
    }
    fn dataset(self) -> Option<&'static str> {
        match self {
            Self::Orders | Self::Refreshing => Some("orders"),
            Self::Ledger => Some("ledger"),
            _ => None,
        }
    }
}

fn columns(example: Example) -> Vec<GridColumn> {
    use GridValueType::*;
    let wide = example == Example::Ledger;
    let specs = [
        ("order", "Order", Number, 76.),
        ("customer", "Customer", Text, 144.),
        ("placed", "Placed", Date, 128.),
        ("channel", "Channel", Text, 128.),
        ("destination", "Ship to", Text, 160.),
        ("warehouse", "Warehouse", Text, 144.),
        ("shipping", "Shipping", Text, 128.),
        ("items", "Items", Number, 80.),
        ("reference", "Reference", Text, 160.),
        ("amount", "Amount", Number, 128.),
        ("payment", "Payment", Boolean, 84.),
    ];
    specs
        .into_iter()
        .filter(|(id, ..)| {
            wide || matches!(*id, "order" | "customer" | "amount")
                || example.primary() && *id == "payment"
        })
        .map(|(id, label, kind, width)| {
            let mut column = GridColumn::new(id, label, kind);
            column.field = match id {
                "order" => "id",
                "payment" => "paid",
                _ => id,
            }
            .to_owned();
            column.wrap = Some(false);
            if matches!(id, "items" | "amount") {
                column.align = Some(GridAlign::Right);
            }
            if !example.primary() {
                column.min_width = Some(64.);
                return column;
            }
            column.searchable = matches!(id, "customer" | "reference" | "destination");
            if wide || id == "amount" {
                column.sort = Some(GridSortSpec::default());
            }
            if matches!(id, "customer" | "amount" | "payment") {
                let mut filter = GridFilterSpec::default();
                if id == "payment" {
                    filter.options = [(true, "Paid"), (false, "Unpaid")]
                        .map(|(v, label)| GridOption {
                            label: label.into(),
                            value: v.into(),
                            count: None,
                        })
                        .into();
                }
                column.filter = Some(filter);
            }
            column.width = if wide {
                Some(width)
            } else {
                match id {
                    "order" => Some(88.),
                    "amount" => Some(120.),
                    "payment" => Some(112.),
                    _ => None,
                }
            };
            if !wide && id == "customer" {
                column.min_width = Some(216.);
            }
            column.pin = match id {
                "order" => Some(GridPin::Left),
                "customer" if wide => Some(GridPin::Left),
                "payment" if wide => Some(GridPin::Right),
                _ => None,
            };
            column
        })
        .collect()
}

async fn fetch_rows(dataset: &str) -> Result<Vec<GridRow>, String> {
    let base = web_sys::window()
        .and_then(|w| w.document())
        .and_then(|d| d.base_uri().ok().flatten())
        .ok_or("Missing document URL")?;
    let url = reqwest::Url::parse(&base)
        .and_then(|url| url.join(&format!("data-grid/{dataset}.json")))
        .map_err(|e| e.to_string())?;
    let values: Vec<BTreeMap<String, Value>> = reqwest::get(url)
        .await
        .map_err(|e| e.to_string())?
        .error_for_status()
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;
    values
        .into_iter()
        .map(|values| {
            let id = values
                .get("id")
                .and_then(Value::as_u64)
                .ok_or("Order missing its ID")?
                .to_string();
            Ok(GridRow { id, values })
        })
        .collect()
}

#[derive(PartialEq, Clone)]
struct Operation {
    kind: String,
    ids: Vec<String>,
}

fn icon(path: &'static str) -> Html {
    html! {<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d={path}/></svg>}
}
const ACTIONS: [(&str, &str, &str, &str); 3] = [
    (
        "edit",
        "Edit selected orders",
        "Update the selected orders.",
        "m16 4 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15l-1 5Z",
    ),
    (
        "delete",
        "Delete selected orders",
        "Remove the selected orders.",
        "M4 7h16m-14 0 1 14h10l1-14M9 7V4h6v3m-5 4v6m4-6v6",
    ),
    (
        "add",
        "Add order",
        "Create a new order.",
        "M12 5v14M5 12h14",
    ),
];

#[derive(Properties, Clone, PartialEq)]
pub(super) struct OrderProps {
    pub example: Example,
}

#[function_component(OrderGrid)]
pub(super) fn order_grid(props: &OrderProps) -> Html {
    let example = props.example;
    let source = use_state(|| None::<Vec<GridRow>>);
    let edits = use_state(BTreeMap::<String, Option<GridRow>>::new);
    let busy = use_state(|| false);
    let failure = use_state(|| None::<String>);
    let selection = use_state(move || GridSelection {
        row_ids: if matches!(example, Example::Orders | Example::Refreshing) {
            vec!["1047".into()]
        } else {
            vec![]
        },
    });
    let operation = use_state(|| None::<Operation>);
    let cols = use_memo(example, |example| columns(*example));
    let narrow = yew_hooks::use_media_query("(max-width: 40rem)");
    let ledger_view = use_state(|| GridView {
        density: GridDensity::Compact,
        font_size: 13.,
        columns: cols
            .iter()
            .map(|column| GridColumnView {
                id: column.id.clone(),
                width: column.width.unwrap_or(160.),
                hidden: false,
                pin: column.pin,
            })
            .collect(),
    });
    {
        let ledger_view = ledger_view.clone();
        use_effect_with((example, narrow), move |(example, narrow)| {
            if *example == Example::Ledger {
                let mut next = (*ledger_view).clone();
                for column in &mut next.columns {
                    let (desktop, compact) = match column.id.as_str() {
                        "order" => (76., 60.),
                        "customer" => (144., 96.),
                        "payment" => (84., 68.),
                        _ => continue,
                    };
                    let (before, after) = if *narrow {
                        (desktop, compact)
                    } else {
                        (compact, desktop)
                    };
                    if column.width == before {
                        column.width = after;
                    }
                }
                if *ledger_view != next {
                    ledger_view.set(next);
                }
            }
        });
    }
    let reload = {
        let source = source.clone();
        let failure = failure.clone();
        let busy = busy.clone();
        use_callback(example, move |(), example| {
            let Some(dataset) = example.dataset() else {
                return;
            };
            let source = source.clone();
            let failure = failure.clone();
            let busy = busy.clone();
            busy.set(true);
            yew::platform::spawn_local(async move {
                match fetch_rows(dataset).await {
                    Ok(rows) => {
                        source.set(Some(rows));
                        failure.set(None);
                    }
                    Err(error) => failure.set(Some(error)),
                }
                busy.set(false);
            });
        })
    };
    {
        let reload = reload.clone();
        use_effect_with(example, move |_| reload.emit(()));
    }
    let rows = use_memo((source.clone(), edits.clone()), |(source, edits)| {
        let mut rows = source.as_ref().cloned().unwrap_or_default();
        rows.retain(|row| !matches!(edits.get(&row.id), Some(None)));
        for row in &mut rows {
            if let Some(Some(changed)) = edits.get(&row.id) {
                row.clone_from(changed);
            }
        }
        for row in edits.values().flatten() {
            if !rows.iter().any(|old| old.id == row.id) {
                rows.push(row.clone());
            }
        }
        rows
    });
    let setters = {
        let operation = operation.clone();
        Callback::from(move |(kind, ids)| operation.set(Some(Operation { kind, ids })))
    };
    let actions = ACTIONS
        .into_iter()
        .map(|(name, label, description, path)| {
            let setters = setters.clone();
            let selected = selection.row_ids.clone();
            let disabled = name != "add" && selected.is_empty();
            GridToolbarAction {
                name: name.into(),
                label: label.into(),
                description: description.into(),
                icon: icon(path),
                primary: name == "add",
                danger: name == "delete",
                disabled,
                on_click: Callback::from(move |_| {
                    setters.emit((
                        name.to_owned(),
                        if name == "add" {
                            vec![]
                        } else {
                            selected.clone()
                        },
                    ))
                }),
            }
        })
        .collect::<Vec<_>>();
    let row_actions = [
        ("open", "Open", "View this order.", GridRowActionIcon::Open),
        (
            "edit",
            "Edit",
            "Change this order.",
            GridRowActionIcon::Edit,
        ),
        (
            "delete",
            "Delete",
            "Remove this order.",
            GridRowActionIcon::Delete,
        ),
    ]
    .into_iter()
    .filter(|(name, ..)| match example {
        Example::Ledger => false,
        Example::Orders => true,
        Example::Empty => *name == "delete",
        _ => *name == "edit",
    })
    .map(|(name, label, description, icon)| GridRowAction {
        name: name.into(),
        label: label.into(),
        description: Some(description.into()),
        icon,
    })
    .collect::<Vec<_>>();
    let render = {
        let index = use_memo(rows.clone(), |rows| {
            rows.iter()
                .enumerate()
                .map(|(index, row)| (row.id.clone(), index))
                .collect::<BTreeMap<_, _>>()
        });
        use_callback(
            (rows.clone(), index),
            |(id, column): (String, String), (rows, index)| {
                let Some(row) = index.get(&id).and_then(|i| rows.get(*i)) else {
                    return Html::default();
                };
                let vals = &row.values;
                match column.as_str() {
                "order" => html! {format!("#{}",row.id)},
                "amount" => html! {format!("${:.2}",vals["amount"].as_f64().unwrap_or_default())},
                "payment" => {
                    let paid = vals["paid"] == true;
                    html! {<span class={classes!("badge","badge-sm","badge-soft",if paid{"badge-success"}else{"badge-neutral"})}>{if paid {"Paid"} else {"Unpaid"}}</span>}
                }
                _ => vals
                    .get(&column)
                    .map(|v| html! {v.as_str().map(str::to_owned).unwrap_or_else(||v.to_string())})
                    .unwrap_or_default(),
            }
            },
        )
    };
    let on_row_action = setters.reform(|(id, name): (String, String)| (name, vec![id]));
    let on_selection = {
        let selection = selection.clone();
        Callback::from(move |value| selection.set(value))
    };
    let close = {
        let operation = operation.clone();
        Callback::from(move |_| operation.set(None))
    };
    let save = {
        let edits = edits.clone();
        let selection = selection.clone();
        let rows = rows.clone();
        let operation = operation.clone();
        Callback::from(
            move |(customer, amount, paid): (String, Option<f64>, Option<bool>)| {
                let Some(op) = operation.as_ref() else { return };
                let mut next = (*edits).clone();
                let mut changed = rows
                    .iter()
                    .filter(|r| op.ids.contains(&r.id))
                    .cloned()
                    .collect::<Vec<_>>();
                if op.kind == "add" {
                    let id = rows
                        .iter()
                        .filter_map(|r| r.id.parse::<u64>().ok())
                        .chain(next.keys().filter_map(|id| id.parse().ok()))
                        .max()
                        .unwrap_or(0)
                        + 1;
                    changed.push(GridRow {
                        id: id.to_string(),
                        values: BTreeMap::from([("id".into(), id.into())]),
                    });
                }
                for mut row in changed {
                    if op.kind == "delete" {
                        next.insert(row.id, None);
                        continue;
                    }
                    if !customer.is_empty() {
                        row.values
                            .insert("customer".into(), customer.clone().into());
                    }
                    if let Some(amount) = amount {
                        row.values.insert("amount".into(), amount.into());
                    }
                    if let Some(paid) = paid {
                        row.values.insert("paid".into(), paid.into());
                    }
                    next.insert(row.id.clone(), Some(row));
                }
                if op.kind == "delete" {
                    selection.set(GridSelection {
                        row_ids: selection
                            .row_ids
                            .iter()
                            .filter(|id| !op.ids.contains(id))
                            .cloned()
                            .collect(),
                    });
                }
                edits.set(next);
                operation.set(None);
            },
        )
    };
    let default_query = GridQuery {
        page_size: if example == Example::Ledger { 50 } else { 10 },
        page_index: usize::from(matches!(example, Example::Orders | Example::Refreshing)),
        sorting: if example == Example::Orders {
            vec![GridSort {
                column_id: "amount".into(),
                direction: GridDirection::Desc,
            }]
        } else {
            vec![]
        },
        ..Default::default()
    };
    let view = GridView {
        density: if example.primary() {
            GridDensity::Compact
        } else {
            GridDensity::Default
        },
        font_size: 13.,
        columns: vec![],
    };
    let empty_content = if example == Example::Empty {
        html! {<button type="button" class="btn btn-sm btn-primary" onclick={setters.reform(|_|("add".into(),vec![]))}>{"Add Order"}</button>}
    } else {
        Html::default()
    };
    let error_content = html! {<details><summary class="btn btn-sm btn-outlined">{"Show error details"}</summary><p>{failure.as_deref().unwrap_or("The order service timed out while fetching this page.").to_owned()}</p></details>};
    html! {<>
        <DataGrid key={u8::from(example.dataset().is_some() && source.is_some())} grid_id={format!("yew-{}",example.id())} aria_label={example.title()}
            class={classes!((example == Example::Ledger).then_some("data-grid-scrollable"))}
            rows={rows.clone()} columns={cols} default_view={Some(view)}
            view={(example==Example::Ledger).then(|| (*ledger_view).clone())}
            on_view={Callback::from(move |snapshot:yew_duskmoon::GridViewSnapshot| ledger_view.set(snapshot.view))}
            default_query={Some(default_query)}
            selection={Some((*selection).clone())} {on_selection} render_cell={Some(render)}
            toolbar_title={(!example.primary()).then(|| html!{<strong>{"Orders"}</strong>})}
            toolbar_actions={if example.primary() { actions } else {vec![]}}
            row_actions={Some(row_actions)} on_row_action={Some(on_row_action)}
            pagination={!matches!(example,Example::Empty|Example::Error)} page_sizes={vec![10,20,50]} refresh_label="Refresh orders"
            loading={*busy || matches!(example,Example::Initial|Example::Refreshing)}
            on_refresh={example.dataset().map(|_|reload)}
            empty_message={if example==Example::Empty {"No orders yet."}else{"No orders match this search."}} {empty_content}
            error={(example==Example::Error || failure.is_some()).then(||"Orders couldn’t be loaded.".to_owned())} {error_content}/>
        if let Some(op) = operation.as_ref() {
            <OrderDialog operation={op.clone()} rows={rows} on_close={close} on_save={save}/>
        }
    </>}
}

#[derive(Properties, PartialEq, Clone)]
struct DialogProps {
    operation: Operation,
    rows: Rc<Vec<GridRow>>,
    on_close: Callback<()>,
    on_save: Callback<(String, Option<f64>, Option<bool>)>,
}

#[function_component(OrderDialog)]
fn order_dialog(props: &DialogProps) -> Html {
    let dialog = use_node_ref();
    let customer = use_node_ref();
    let amount = use_node_ref();
    let payment = use_node_ref();
    {
        let dialog = dialog.clone();
        use_effect_with((), move |_| {
            if let Some(el) = dialog.cast::<HtmlDialogElement>() {
                let _ = el.show_modal();
            }
        });
    }
    let op = &props.operation;
    let one = (op.ids.len() == 1)
        .then(|| props.rows.iter().find(|row| row.id == op.ids[0]))
        .flatten();
    let bulk = op.ids.len() > 1;
    let target = one.map_or_else(
        || format!("{} orders", op.ids.len()),
        |r| format!("order #{}", r.id),
    );
    let title = match op.kind.as_str() {
        "add" => "Add order".to_owned(),
        "open" => format!("Order #{}", op.ids[0]),
        "edit" => format!("Edit {target}"),
        _ => format!("Delete {target}"),
    };
    let dismiss = {
        let d = dialog.clone();
        Callback::from(move |_| {
            if let Some(dialog) = d.cast::<HtmlDialogElement>() {
                dialog.close();
            }
        })
    };
    let onsubmit = {
        let customer = customer.clone();
        let amount = amount.clone();
        let payment = payment.clone();
        let save = props.on_save.clone();
        Callback::from(move |event: SubmitEvent| {
            event.prevent_default();
            let customer = customer
                .cast::<HtmlInputElement>()
                .map(|el| el.value().trim().to_owned())
                .unwrap_or_default();
            let amount = amount
                .cast::<HtmlInputElement>()
                .and_then(|el| el.value().parse().ok());
            let paid = payment
                .cast::<HtmlSelectElement>()
                .and_then(|el| el.value().parse().ok());
            save.emit((customer, amount, paid));
        })
    };
    html! {<dialog class="modal modal-md" aria-label={title.clone()} ref={dialog} onclose={props.on_close.reform(|_|())}>
        <form class="modal-box" {onsubmit}>
            <header class="modal-header"><h3 class="modal-title">{title}</h3></header>
            <div class="modal-body">
            if op.kind=="open" {
                if let Some(row)=one {
                    <dl class="records-demo-details"><dt>{"Customer"}</dt><dd>{row.values["customer"].as_str().unwrap_or_default().to_owned()}</dd>
                        <dt>{"Amount"}</dt><dd>{format!("${:.2}",row.values["amount"].as_f64().unwrap_or_default())}</dd>
                        <dt>{"Payment"}</dt><dd>{if row.values["paid"]==true{"Paid"}else{"Unpaid"}}</dd></dl>
                }
            } else if op.kind=="delete" {
                <p>{format!("Remove {target}?")}</p>
            } else {
                if bulk {<p>{"Blank fields keep their current values."}</p>}
                <div class="records-demo-fields">
                    <label>{"Customer"}<input class="input input-outlined" type="text" required={!bulk} ref={customer}
                        value={one.and_then(|r|r.values["customer"].as_str()).unwrap_or_default().to_owned()}/></label>
                    <label>{"Amount"}<input class="input input-outlined" type="number" step="0.01" min="0" required={!bulk}
                        value={one.map(|r|r.values["amount"].to_string()).unwrap_or_default()} ref={amount}/></label>
                    <label>{"Payment"}<select class="select select-outlined" ref={payment}>
                        if bulk {<option value="" selected=true>{"Unchanged"}</option>}
                        <option value="false" selected={!bulk && !one.is_some_and(|r|r.values["paid"]==true)}>{"Unpaid"}</option>
                        <option value="true" selected={one.is_some_and(|r|r.values["paid"]==true)}>{"Paid"}</option>
                    </select></label>
                </div>
            }
            </div>
            <footer class="modal-footer">
                <button type="button" class="btn btn-outlined" onclick={dismiss}>{if op.kind=="open"{"Close"}else{"Cancel"}}</button>
                if op.kind!="open" {
                    <button type="submit" class={classes!("btn",if op.kind=="delete"{"btn-error"}else{"btn-primary"})}>
                        {match op.kind.as_str(){"delete"=>"Delete","add"=>"Add order",_=>"Save changes"}}
                    </button>
                }
            </footer>
        </form>
    </dialog>}
}
