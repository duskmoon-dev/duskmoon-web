use serde_json::{json, Value};
use std::rc::Rc;
use wasm_bindgen::{prelude::*, JsCast};
use web_sys::HtmlInputElement;
use yew::prelude::*;
use yew_duskmoon::{
    DataGrid, GridColumn, GridDensity, GridDirection, GridFilterSpec, GridOperator, GridOption,
    GridPage, GridPin, GridQuery, GridRequest, GridRow, GridSearchMode, GridSortSpec,
    GridValueType, GridView, GridViewSnapshot,
};

#[derive(Clone, Copy, PartialEq)]
enum Dataset {
    Local,
    Large,
    Server,
}

pub(super) fn columns() -> Vec<GridColumn> {
    let mut name = GridColumn::new("name", "Name", GridValueType::Text);
    name.searchable = true;
    name.filter = Some(GridFilterSpec::default());
    name.sort = Some(GridSortSpec {
        server_field: Some("name".into()),
        ..GridSortSpec::default()
    });
    name.hideable = Some(false);
    name.width = Some(200.);
    name.pin = Some(GridPin::Left);

    let mut score = GridColumn::new("score", "Score", GridValueType::Number);
    score.filter = Some(GridFilterSpec::default());
    score.sort = Some(GridSortSpec {
        server_field: Some("score".into()),
        ..GridSortSpec::default()
    });
    score.width = Some(120.);

    let mut status = GridColumn::new("status", "Status", GridValueType::Enum);
    status.filter = Some(GridFilterSpec {
        options: ["Ready", "Blocked"]
            .into_iter()
            .map(|label| GridOption {
                label: label.into(),
                value: json!(label),
                count: None,
            })
            .collect(),
        ..GridFilterSpec::default()
    });
    status.sort = Some(GridSortSpec {
        server_field: Some("status".into()),
        ..GridSortSpec::default()
    });
    status.width = Some(160.);
    vec![name, score, status]
}

pub(super) fn make_rows(count: usize) -> Vec<GridRow> {
    (1..=count)
        .map(|index| GridRow {
            id: format!("record-{index:06}"),
            values: [
                ("name".into(), json!(format!("Record {index}"))),
                ("score".into(), json!((index * 41) % 101)),
                (
                    "status".into(),
                    json!(if index % 8 == 0 { "Blocked" } else { "Ready" }),
                ),
            ]
            .into(),
        })
        .collect()
}

/// Simulates a server that exposes only the three declared fields and a bounded
/// result window. The record IDs break ties before slicing the result.
pub(super) fn query_server(
    source: &[GridRow],
    query: &GridQuery,
    request: GridRequest,
    fail: bool,
    include_total: bool,
) -> GridPage {
    let mut result = GridPage::new(request, 0, Rc::default());
    if fail {
        result.error =
            Some("The sample server returned an error. Retry to reload this page.".into());
        return result;
    }

    let keyword = query.keyword.trim().to_ascii_lowercase();
    let mut matches = source
        .iter()
        .filter(|row| {
            let name = row.values["name"].as_str().unwrap().to_ascii_lowercase();
            (keyword.is_empty() || name.contains(&keyword))
                && query.filters.iter().all(|rule| {
                    let value = match rule.column_id.as_str() {
                        "name" | "score" | "status" => &row.values[&rule.column_id],
                        _ => return false,
                    };
                    match rule.operator {
                        GridOperator::Contains => value
                            .as_str()
                            .zip(rule.value.as_str())
                            .is_some_and(|(value, term)| {
                                value
                                    .to_ascii_lowercase()
                                    .contains(&term.to_ascii_lowercase())
                            }),
                        GridOperator::Eq => match (value, &rule.value) {
                            (Value::String(a), Value::String(b)) if rule.column_id == "name" => {
                                a.eq_ignore_ascii_case(b)
                            }
                            (Value::Number(a), Value::Number(b)) => a.as_f64() == b.as_f64(),
                            _ => value == &rule.value,
                        },
                        GridOperator::In => rule
                            .value
                            .as_array()
                            .is_some_and(|values| values.contains(value)),
                        GridOperator::Range => value
                            .as_f64()
                            .zip(rule.value.as_array())
                            .is_some_and(|(value, ends)| {
                                ends[0].as_f64().is_none_or(|min| value >= min)
                                    && ends[1].as_f64().is_none_or(|max| value <= max)
                            }),
                        GridOperator::IsNull => value.is_null(),
                        GridOperator::IsNotNull => !value.is_null(),
                    }
                })
        })
        .collect::<Vec<_>>();
    matches.sort_by(|a, b| {
        for sort in &query.sorting {
            let order = match sort.column_id.as_str() {
                "score" => a.values["score"].as_u64().cmp(&b.values["score"].as_u64()),
                "name" | "status" => a.values[&sort.column_id]
                    .as_str()
                    .cmp(&b.values[&sort.column_id].as_str()),
                _ => continue,
            };
            if !order.is_eq() {
                return if sort.direction == GridDirection::Asc {
                    order
                } else {
                    order.reverse()
                };
            }
        }
        a.id.cmp(&b.id)
    });

    result.row_count = include_total.then_some(matches.len());
    let start = query.page_index.saturating_mul(query.page_size);
    result.has_next_page = Some(start.saturating_add(query.page_size) < matches.len());
    result.rows = Rc::new(
        matches
            .into_iter()
            .skip(start)
            .take(query.page_size)
            .cloned()
            .collect(),
    );
    result
}

#[function_component(DataGridDemo)]
pub fn data_grid_demo() -> Html {
    let dataset = use_state(|| Dataset::Local);
    let column_specs = use_memo((), |_| columns());
    let local = use_memo(*dataset, |mode| {
        make_rows(if *mode == Dataset::Large { 10_000 } else { 60 })
    });
    let server = use_memo((), |_| make_rows(120));
    let empty = use_memo((), |_| Vec::new());
    let response = use_state(|| None::<Rc<GridPage>>);
    let latest_view = use_state(|| None::<GridViewSnapshot>);
    let saved = use_state(|| None::<GridViewSnapshot>);
    let restored = use_state(|| None::<GridViewSnapshot>);
    let last_action = use_state(String::new);
    let row_input = use_state(String::new);
    let locate_row = use_state(|| None::<String>);
    let query_changes = use_state(|| 0usize);
    let requests = use_state(|| 0usize);
    let fail_next = use_mut_ref(|| false);
    let server_limit = use_mut_ref(|| None::<usize>);

    let on_request = {
        let response = response.clone();
        let fail_next = fail_next.clone();
        let server = server.clone();
        let server_limit = server_limit.clone();
        let requests = requests.clone();
        Callback::from(move |(query, token): (GridQuery, GridRequest)| {
            requests.set(*requests + 1);
            let delay = if token.request_id % 2 == 0 { 120 } else { 400 };
            let limit = *server_limit.borrow();
            let count = limit.unwrap_or(server.len());
            let page = query_server(
                &server[..count],
                &query,
                token,
                fail_next.replace(false),
                limit.is_some(),
            );
            if let Some(window) = web_sys::window() {
                let response = response.clone();
                let deliver = Closure::once_into_js(move || response.set(Some(Rc::new(page))));
                let _ = window.set_timeout_with_callback_and_timeout_and_arguments_0(
                    deliver.as_ref().unchecked_ref(),
                    delay,
                );
            }
        })
    };
    let on_query = {
        let query_changes = query_changes.clone();
        Callback::from(move |_: GridQuery| query_changes.set(*query_changes + 1))
    };
    let edit_row_id = {
        let row_input = row_input.clone();
        Callback::from(move |event: InputEvent| {
            row_input.set(event.target_unchecked_into::<HtmlInputElement>().value());
        })
    };
    let locate = {
        let row_input = row_input.clone();
        let locate_row = locate_row.clone();
        Callback::from(move |event: SubmitEvent| {
            event.prevent_default();
            let requested = row_input.trim();
            locate_row.set((!requested.is_empty()).then(|| requested.to_owned()));
        })
    };
    let clear_location = {
        let locate_row = locate_row.clone();
        Callback::from(move |_| locate_row.set(None))
    };
    let on_view = {
        let latest_view = latest_view.clone();
        let restored = restored.clone();
        Callback::from(move |snapshot| {
            latest_view.set(Some(snapshot));
            restored.set(None);
        })
    };
    let save = {
        let latest_view = latest_view.clone();
        let saved = saved.clone();
        Callback::from(move |_| saved.set((*latest_view).clone()))
    };
    let restore = {
        let restored = restored.clone();
        let latest_view = latest_view.clone();
        let saved = saved.clone();
        Callback::from(move |_| {
            restored.set((*saved).clone());
            latest_view.set((*saved).clone());
        })
    };
    let on_cell = {
        let last_action = last_action.clone();
        let rows = if *dataset == Dataset::Server {
            server.clone()
        } else {
            local.clone()
        };
        let by_id = use_memo(rows.clone(), |rows| {
            rows.iter()
                .enumerate()
                .map(|(index, row)| (row.id.clone(), index))
                .collect::<std::collections::HashMap<_, _>>()
        });
        Callback::from(move |(id, column): (String, String)| {
            let text = by_id
                .get(&id)
                .and_then(|index| rows[*index].values.get(&column))
                .map(|value| {
                    value
                        .as_str()
                        .map(str::to_owned)
                        .unwrap_or_else(|| value.to_string())
                })
                .unwrap_or_default();
            if column == "name" {
                let last_action = last_action.clone();
                html! {
                    <button type="button"
                        onclick={Callback::from(move |_| last_action.set(format!("Opened {id}")))}>
                        {text}
                    </button>
                }
            } else {
                html! { {text} }
            }
        })
    };
    let default_view = GridView {
        density: GridDensity::Compact,
        font_size: 13.,
        columns: Vec::new(),
    };
    let on_row = {
        let output = last_action.clone();
        Callback::from(move |id| output.set(format!("Opened {id}")))
    };
    let fail = Callback::from(move |_| *fail_next.borrow_mut() = true);
    let shrink = {
        let response = response.clone();
        let server_limit = server_limit.clone();
        Callback::from(move |_| {
            if let Some(page) = &*response {
                server_limit.replace(Some(12));
                let mut patch = page.as_ref().clone();
                patch.revision += 1;
                patch.row_count = Some(12);
                patch.rows = Rc::new(
                    page.rows
                        .iter()
                        .filter(|row| row.id.as_str() <= "record-000012")
                        .cloned()
                        .collect(),
                );
                response.set(Some(Rc::new(patch)));
            }
        })
    };
    let mode = match *dataset {
        Dataset::Local => "local",
        Dataset::Large => "large",
        Dataset::Server => "server",
    };

    html! {
        <section data-grid-requests={requests.to_string()} data-grid-query-changes={query_changes.to_string()}>
            <h2>{"DataGrid"}</h2>
            <div class="data-grid-toolbar">
                {for [(Dataset::Local, "Local data"), (Dataset::Large, "10,000 rows"), (Dataset::Server, "Delayed server")].into_iter().map(|(choice, label)| {
                    let dataset = dataset.clone();
                    let restore = restored.clone();
                    let saved = saved.clone();
                    let latest_view = latest_view.clone();
                    let server_limit = server_limit.clone();
                    let locate_row = locate_row.clone();
                    let pressed = (*dataset == choice).to_string();
                    html! {
                        <button type="button" aria-pressed={pressed}
                            onclick={Callback::from(move |_| {
                                dataset.set(choice);
                                restore.set(None);
                                saved.set(None);
                                latest_view.set(None);
                                locate_row.set(None);
                                server_limit.replace(None);
                            })}>{label}</button>
                    }
                })}
                <button type="button" disabled={latest_view.is_none()} onclick={save}>{"Save view"}</button>
                <button type="button" disabled={saved.is_none()} onclick={restore}>{"Restore saved view"}</button>
                {(*dataset == Dataset::Server).then(|| html! {
                    <>
                        <button type="button" onclick={fail}>{"Fail next query"}</button>
                        <button type="button" disabled={response.as_ref().is_none_or(|page| page.error.is_some())}
                            onclick={shrink}>{"Shrink result set"}</button>
                    </>
                })}
            </div>
            <form class="data-grid-toolbar" onsubmit={locate}>
                <label>
                    {"Loaded row ID "}
                    <input type="text" value={(*row_input).clone()} oninput={edit_row_id}
                        placeholder="record-000014" />
                </label>
                <button type="submit">{"Locate row"}</button>
                <button type="button" onclick={clear_location}>{"Clear location"}</button>
            </form>
            <output>{&*last_action}</output>
            <DataGrid key={mode} grid_id={format!("records-{mode}")} columns={column_specs}
                rows={if *dataset == Dataset::Server { empty } else { local }}
                pagination={*dataset != Dataset::Large} virtual_height={Some(280)}
                default_view={Some(default_view)} saved_view={(*restored).clone()} {on_view}
                search_mode={GridSearchMode::Debounced(250)} render_cell={Some(on_cell)} on_row={Some(on_row)}
                locate_row={(*locate_row).clone()} {on_query}
                server={*dataset == Dataset::Server} result={(*response).clone()} {on_request}/>
        </section>
    }
}
