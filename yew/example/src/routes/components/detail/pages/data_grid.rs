mod orders;

use std::{cell::RefCell, collections::HashSet, rc::Rc};

use serde_json::{json, Value};
use wasm_bindgen::{prelude::*, JsCast};
use web_sys::{HtmlDialogElement, HtmlElement, HtmlInputElement, HtmlSelectElement};
use yew::prelude::*;
use yew_duskmoon::{
    Badge, BadgeAppearance, BadgeSize, ButtonAppearance, ButtonSize, Color, DataGrid, GridPage,
    GridQuery, GridRequest, GridRow, GridRowAction, GridRowActionIcon, GridSearchMode,
    GridSelection, IconButton, Tooltip, TooltipContent, TooltipPlacement,
};

use super::data_grid_demo::{columns, make_rows, query_server};
use crate::routes::components::{
    catalog::ComponentSpec,
    detail::page::{ApiRow, ComponentPage},
};

const API: &[ApiRow] = &[
    ApiRow {
        prop: "columns",
        ty: "Rc<Vec<GridColumn>>",
        default: "required",
        docs: "Column labels, typed query operators, render and pin configuration.",
    },
    ApiRow {
        prop: "rows / result",
        ty: "Rc<Vec<GridRow>> / Option<Rc<GridPage>>",
        default: "required / None",
        docs:
            "Provide local records or return a server page with the request token and known total.",
    },
    ApiRow {
        prop: "loading / on_refresh",
        ty: "bool / Option<Callback<()>>",
        default: "false / None",
        docs: "Show skeleton rows on the first load or keep cached rows and paging available during refresh.",
    },
    ApiRow {
        prop: "empty_message / empty_content / error / error_content",
        ty: "Option<AttrValue> / Html / Option<String> / Html",
        default: "None / empty",
        docs: "Set the centered status message and add links, buttons, or error details.",
    },
    ApiRow {
        prop: "toolbar_title / toolbar_actions",
        ty: "Option<Html> / Vec<GridToolbarAction>",
        default: "None / empty",
        docs: "Use a simple title, or keep query and settings controls and add responsive icon actions.",
    },
    ApiRow {
        prop: "selection / on_selection",
        ty: "Option<GridSelection> / Callback<GridSelection>",
        default: "None / empty",
        docs: "Read and control selected IDs across pages.",
    },
    ApiRow {
        prop: "row_actions / on_row_action",
        ty: "Option<Vec<GridRowAction>> / Option<Callback<(String, String)>>",
        default: "None",
        docs:
            "Supply action labels and descriptions and receive the stable row ID and action name.",
    },
];

pub fn page(spec: &'static ComponentSpec) -> ComponentPage {
    ComponentPage::without_color_variants(spec, usage, API, |_| {
        html! {
            <div class="order-grid-examples">
                {for orders::Example::ALL.into_iter().map(|example| html! {
                    <section class="order-grid-example"><h3>{example.title()}</h3><orders::OrderGrid {example}/></section>
                })}
                <section class="order-grid-example"><h3>{"Server-side records"}</h3><RecordsDemo/></section>
            </div>
        }
    })
}

fn usage(_: &ComponentSpec) -> String {
    r#"use yew_duskmoon::{DataGrid, GridColumn, GridValueType};

let columns = Rc::new(vec![
    GridColumn::new("name", "Name", GridValueType::Text),
    GridColumn::new("score", "Score", GridValueType::Number),
]);

html! {
    <DataGrid grid_id="records" {columns} {rows}
      selection={Some(selection)} {on_selection}
      server={true} {on_request} {result}/>
}"#
    .into()
}

struct ActivePage {
    query: GridQuery,
    request: GridRequest,
    revision: usize,
}

struct RecordSource {
    rows: Vec<GridRow>,
    next_id: usize,
    page: Option<ActivePage>,
}

impl RecordSource {
    fn result(&self) -> Option<Rc<GridPage>> {
        let page = self.page.as_ref()?;
        let mut result = query_server(&self.rows, &page.query, page.request.clone(), false, true);
        result.revision = page.revision;
        Some(Rc::new(result))
    }

    fn rows_for_ids(&self, ids: &[String]) -> Vec<GridRow> {
        let ids: HashSet<&str> = ids.iter().map(String::as_str).collect();
        self.rows
            .iter()
            .filter(|row| ids.contains(row.id.as_str()))
            .cloned()
            .collect()
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Action {
    Add,
    Open,
    Edit,
    Delete,
}

#[derive(Clone, PartialEq)]
struct Operation {
    action: Action,
    rows: Vec<GridRow>,
}

impl Operation {
    fn target(&self) -> String {
        if self.rows.len() == 1 {
            self.rows[0].values["name"]
                .as_str()
                .unwrap_or_default()
                .to_owned()
        } else {
            format!("{} records", self.rows.len())
        }
    }

    fn title(&self) -> String {
        match self.action {
            Action::Add => "Add record".into(),
            Action::Open => self.target(),
            Action::Edit => format!("Edit {}", self.target()),
            Action::Delete => format!("Delete {}", self.target()),
        }
    }

    fn editing(&self) -> bool {
        matches!(self.action, Action::Add | Action::Edit)
    }
}

fn active_element() -> Option<HtmlElement> {
    web_sys::window()?
        .document()?
        .active_element()?
        .dyn_into()
        .ok()
}

fn schedule_page(
    source: Rc<RefCell<RecordSource>>,
    request: GridRequest,
    response: UseStateHandle<Option<Rc<GridPage>>>,
) {
    let delay = if request.request_id % 2 == 0 {
        110
    } else {
        360
    };
    let Some(window) = web_sys::window() else {
        return;
    };
    let deliver = Closure::once_into_js(move || {
        let state = source.borrow();
        let current = state
            .page
            .as_ref()
            .is_some_and(|page| page.request == request && page.revision == 0);
        if current {
            response.set(state.result());
        }
    });
    let _ = window.set_timeout_with_callback_and_timeout_and_arguments_0(
        deliver.as_ref().unchecked_ref(),
        delay,
    );
}

fn toolbar_action(
    name: &'static str,
    hint: &'static str,
    path: &'static str,
    primary: bool,
    disabled: bool,
    onclick: Callback<MouseEvent>,
) -> Html {
    let id: AttrValue = format!("record-toolbar-{}", name.to_lowercase()).into();
    html! {
        <>
            <IconButton label={name} {disabled} {onclick} size={ButtonSize::Small}
                appearance={if primary { ButtonAppearance::Filled } else { ButtonAppearance::Text }}
                color={primary.then_some(Color::Primary)}
                tooltip_id={id.clone()} title={hint}>
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                    <path d={path}/>
                </svg>
            </IconButton>
            <Tooltip {id} placement={TooltipPlacement::Bottom} content={TooltipContent::Rich}>
                <strong class="tooltip-rich-title" style="display:block;">{name}</strong>
                <span class="tooltip-rich-description" style="display:block;">{hint}</span>
            </Tooltip>
        </>
    }
}

#[function_component(RecordsDemo)]
fn records_demo() -> Html {
    let source = use_mut_ref(|| RecordSource {
        rows: make_rows(125),
        next_id: 126,
        page: None,
    });
    let columns = use_memo((), |_| {
        let mut columns = columns();
        if let Some(status) = columns.iter_mut().find(|column| column.id == "status") {
            status.width = None;
        }
        columns
    });
    let empty = use_memo((), |_| Vec::<GridRow>::new());
    let response = use_state(|| None::<Rc<GridPage>>);
    let selection = use_state(GridSelection::default);
    let operation = use_state(|| None::<Operation>);
    let status = use_state(String::new);
    let dialog = use_node_ref();
    let name = use_node_ref();
    let score = use_node_ref();
    let record_status = use_node_ref();
    let cancel_button = use_node_ref();
    let actions = use_node_ref();
    let trigger = use_mut_ref(|| None::<HtmlElement>);

    let on_request = {
        let source = source.clone();
        let response = response.clone();
        Callback::from(move |(query, request): (GridQuery, GridRequest)| {
            source.borrow_mut().page = Some(ActivePage {
                query,
                request: request.clone(),
                revision: 0,
            });
            schedule_page(source.clone(), request, response.clone());
        })
    };
    let on_selection = {
        let selection = selection.clone();
        Callback::from(move |next| selection.set(next))
    };
    let open = {
        let operation = operation.clone();
        let trigger = trigger.clone();
        Callback::from(move |next: Operation| {
            *trigger.borrow_mut() = active_element();
            operation.set(Some(next));
        })
    };
    let on_row_action = {
        let source = source.clone();
        let open = open.clone();
        Callback::from(move |(id, name): (String, String)| {
            let action = match name.as_str() {
                "open" => Action::Open,
                "edit" => Action::Edit,
                "delete" => Action::Delete,
                _ => return,
            };
            let rows = source.borrow().rows_for_ids(&[id]);
            if !rows.is_empty() {
                open.emit(Operation { action, rows });
            }
        })
    };
    {
        let dialog = dialog.clone();
        let name = name.clone();
        let cancel = cancel_button.clone();
        use_effect_with((*operation).clone(), move |active| {
            if let Some(active) = active {
                if let Some(dialog) = dialog.cast::<HtmlDialogElement>() {
                    if !dialog.open() {
                        let _ = dialog.show_modal();
                    }
                    if let Some(input) = if active.editing() {
                        name.cast::<HtmlElement>()
                    } else {
                        cancel.cast::<HtmlElement>()
                    } {
                        let _ = input.focus();
                    }
                }
            }
        });
    }
    let on_close = {
        let operation = operation.clone();
        let trigger = trigger.clone();
        let actions = actions.clone();
        Callback::from(move |_: Event| {
            operation.set(None);
            let focus = trigger
                .borrow_mut()
                .take()
                .filter(|target| target.is_connected() && !target.has_attribute("disabled"))
                .or_else(|| {
                    actions
                        .cast::<HtmlElement>()?
                        .query_selector("button[aria-label=Add]")
                        .ok()??
                        .dyn_into::<HtmlElement>()
                        .ok()
                });
            if let Some(target) = focus {
                let _ = target.focus();
            }
        })
    };
    let dismiss = {
        let dialog = dialog.clone();
        Callback::from(move |_| {
            if let Some(dialog) = dialog.cast::<HtmlDialogElement>() {
                dialog.close();
            }
        })
    };
    let clear_name_validation = {
        let name = name.clone();
        Callback::from(move |_: InputEvent| {
            if let Some(input) = name.cast::<HtmlInputElement>() {
                input.set_custom_validity("");
            }
        })
    };
    let on_submit = {
        let source = source.clone();
        let response = response.clone();
        let operation = operation.clone();
        let selection = selection.clone();
        let status = status.clone();
        let dialog = dialog.clone();
        let name = name.clone();
        let score = score.clone();
        let record_status = record_status.clone();

        Callback::from(move |event: SubmitEvent| {
            event.prevent_default();
            let (Some(active), Some(dialog)) =
                (operation.as_ref(), dialog.cast::<HtmlDialogElement>())
            else {
                return;
            };
            let mut state = source.borrow_mut();
            match active.action {
                Action::Open => return,
                Action::Delete => {
                    let ids: HashSet<&str> =
                        active.rows.iter().map(|row| row.id.as_str()).collect();
                    state.rows.retain(|row| !ids.contains(row.id.as_str()));
                    selection.set(GridSelection {
                        row_ids: selection
                            .row_ids
                            .iter()
                            .filter(|id| !ids.contains(id.as_str()))
                            .cloned()
                            .collect(),
                    });
                    status.set(format!("Deleted {}.", active.target()));
                }
                Action::Add | Action::Edit => {
                    let (Some(name_input), Some(score_input), Some(status_input)) = (
                        name.cast::<HtmlInputElement>(),
                        score.cast::<HtmlInputElement>(),
                        record_status.cast::<HtmlSelectElement>(),
                    ) else {
                        return;
                    };
                    let field_name = name_input.value().trim().to_owned();
                    let field_score = score_input.value().parse::<u64>().ok();
                    let field_status = status_input.value();

                    if field_name.is_empty() && active.rows.len() <= 1 {
                        name_input.set_custom_validity("Enter a record name.");
                        name_input.report_validity();
                        return;
                    }
                    if active.action == Action::Add {
                        let Some(field_score) = field_score else {
                            return;
                        };
                        let id = format!("record-{:06}", state.next_id);
                        state.next_id += 1;
                        state.rows.push(GridRow {
                            id,
                            values: [
                                ("name".into(), json!(field_name)),
                                ("score".into(), json!(field_score)),
                                ("status".into(), json!(field_status)),
                            ]
                            .into(),
                        });
                        status.set(format!("Added {field_name}."));
                    } else {
                        let changes: Vec<(&str, Value)> = [
                            (!field_name.is_empty()).then(|| ("name", json!(field_name))),
                            field_score.map(|value| ("score", json!(value))),
                            (!field_status.is_empty()).then(|| ("status", json!(field_status))),
                        ]
                        .into_iter()
                        .flatten()
                        .collect();
                        if changes.is_empty() {
                            dialog.close();
                            return;
                        }
                        let ids: HashSet<&str> =
                            active.rows.iter().map(|row| row.id.as_str()).collect();
                        for row in state
                            .rows
                            .iter_mut()
                            .filter(|row| ids.contains(row.id.as_str()))
                        {
                            for (key, value) in &changes {
                                row.values.insert((*key).into(), value.clone());
                            }
                        }
                        status.set(format!("Updated {}.", active.target()));
                    }
                }
            }
            if let Some(page) = &mut state.page {
                page.revision += 1;
            }
            response.set(state.result());
            dialog.close();
        })
    };
    let render_cell = {
        let source = source.clone();
        Callback::from(move |(id, column): (String, String)| {
            let rows = source.borrow();
            let Some(value) = rows
                .rows
                .iter()
                .find(|row| row.id == id)
                .and_then(|row| row.values.get(&column))
            else {
                return Html::default();
            };
            if column == "status" {
                let label = value.as_str().unwrap_or_default();
                let color = if label == "Ready" {
                    Color::Success
                } else {
                    Color::Warning
                };
                html! { <Badge size={BadgeSize::Small} appearance={BadgeAppearance::Tonal} {color}>{ html! { label.to_owned() } }</Badge> }
            } else {
                html! { {value.as_str().map(str::to_owned).unwrap_or_else(|| value.to_string())} }
            }
        })
    };

    let total = source.borrow().rows.len();
    let selected = selection.row_ids.len();
    let count = if selected > 0 {
        format!("{total} records · {selected} selected")
    } else {
        format!("{total} records")
    };
    let buttons = [
        (Action::Add, "Add", "Create a record.", "M5 12h14M12 5v14"),
        (
            Action::Edit,
            "Edit",
            "Change fields on the selected records.",
            "m16 4 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15l-1 5Z",
        ),
        (
            Action::Delete,
            "Delete",
            "Review and confirm removing the selected records.",
            "M4 7h16m-14 0 1 14h10l1-14M9 7V4h6v3m-5 4v6m4-6v6",
        ),
    ];
    let row_actions = [
        (
            "open",
            "Open",
            "View the record details.",
            GridRowActionIcon::Open,
        ),
        (
            "edit",
            "Edit",
            "Change this record.",
            GridRowActionIcon::Edit,
        ),
        (
            "delete",
            "Delete",
            "Review and confirm removing this record.",
            GridRowActionIcon::Delete,
        ),
    ]
    .into_iter()
    .map(|(name, label, description, icon)| GridRowAction {
        name: name.into(),
        label: label.into(),
        description: Some(description.into()),
        icon,
    })
    .collect();

    html! {
        <div class="records-demo">
            <div class="records-demo-header">
                <div class="records-demo-title"><h3>{"Records"}</h3><span>{count}</span></div>
                <div role="group" aria-label="Record actions" class="records-demo-actions" ref={actions}>
                    { for buttons.into_iter().map(|(action, name, hint, path)| {
                        let source = source.clone();
                        let ids = selection.row_ids.clone();
                        let open = open.clone();
                        let add = action == Action::Add;
                        toolbar_action(name, hint, path, add, !add && ids.is_empty(), Callback::from(move |_| {
                            let rows = if add { Vec::new() } else { source.borrow().rows_for_ids(&ids) };
                            if add || !rows.is_empty() {
                                open.emit(Operation { action, rows });
                            }
                        }))
                    }) }
                </div>
            </div>
            <DataGrid grid_id="server-records" {columns} rows={empty}
                server={true} {on_request} result={(*response).clone()}
                selection={Some((*selection).clone())} {on_selection}
                row_actions={Some(row_actions)} on_row_action={Some(on_row_action)}
                render_cell={Some(render_cell)} virtual_height={Some(430)}
                search_mode={GridSearchMode::Debounced(250)} />
            <output class="sr-only" role="status">{&*status}</output>
            <dialog class="modal" aria-labelledby="records-demo-dialog-title" ref={dialog} onclose={on_close}>
                <div class="modal-box">
                    if let Some(active) = operation.as_ref() {
                        <form onsubmit={on_submit}>
                            <h3 class="modal-title" id="records-demo-dialog-title">{ active.title() }</h3>
                            { dialog_body(active, name, score, record_status, clear_name_validation) }
                            <div class="modal-footer">
                                <button type="button" class="btn btn-outlined" onclick={dismiss} ref={cancel_button}>
                                    { if active.action == Action::Open { "Close" } else { "Cancel" } }
                                </button>
                                if active.action != Action::Open {
                                    <button type="submit" class={classes!("btn", if active.action == Action::Delete { "btn-error" } else { "btn-primary" })}>
                                        { match active.action { Action::Delete => "Delete", Action::Add => "Add record", _ => "Save changes" } }
                                    </button>
                                }
                            </div>
                        </form>
                    }
                </div>
            </dialog>
        </div>
    }
}

fn dialog_body(
    active: &Operation,
    name: NodeRef,
    score: NodeRef,
    record_status: NodeRef,
    oninput: Callback<InputEvent>,
) -> Html {
    match active.action {
        Action::Open => {
            let row = &active.rows[0];
            html! {
                <dl class="records-demo-details">
                    <dt>{"Record ID"}</dt><dd>{&row.id}</dd>
                    <dt>{"Score"}</dt><dd>{row.values["score"].to_string()}</dd>
                    <dt>{"Status"}</dt><dd>{row.values["status"].as_str().unwrap_or_default()}</dd>
                </dl>
            }
        }
        Action::Delete => html! {
            <>
                <p>{format!("Remove {}?", active.target())}</p>
                <ul class="records-demo-delete-list">
                    { for active.rows.iter().map(|row| html! {
                        <li key={row.id.clone()}>{format!("{} · {}", row.values["name"].as_str().unwrap_or_default(), row.id)}</li>
                    }) }
                </ul>
            </>
        },
        Action::Add | Action::Edit => {
            let bulk = active.rows.len() > 1;
            let values = (!bulk)
                .then(|| active.rows.first())
                .flatten()
                .map(|row| &row.values);
            let default_name = values
                .and_then(|values| values["name"].as_str())
                .unwrap_or_default()
                .to_owned();
            let default_score = values
                .map(|values| values["score"].to_string())
                .unwrap_or_default();
            let default_status = values
                .and_then(|values| values["status"].as_str())
                .unwrap_or(if bulk { "" } else { "Ready" });
            html! {
                <>
                    if bulk {
                        <p>{"Fill in the fields you want to change. Blank fields keep their current values."}</p>
                    }
                    <div class="records-demo-fields">
                        <label>{"Name"}<input class="input input-outlined" type="text" required={!bulk}
                            maxlength="80" value={default_name} ref={name} {oninput}/></label>
                        <label>{"Score"}<input class="input input-outlined" type="number" min="0" max="100" step="1"
                            required={!bulk} value={default_score} ref={score}/></label>
                        <label>{"Status"}
                            <select class="select select-outlined" required={!bulk} ref={record_status}>
                                if bulk {
                                    <option value="" selected={default_status.is_empty()}>{"Unchanged"}</option>
                                }
                                <option value="Ready" selected={default_status == "Ready"}>{"Ready"}</option>
                                <option value="Blocked" selected={default_status == "Blocked"}>{"Blocked"}</option>
                            </select>
                        </label>
                    </div>
                </>
            }
        }
    }
}
