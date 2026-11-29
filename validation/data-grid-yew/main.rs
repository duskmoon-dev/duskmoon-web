use serde::Deserialize;
use serde_json::{json, Value};
use std::{collections::BTreeMap, rc::Rc};
use wasm_bindgen::prelude::*;
use wasm_bindgen_futures::JsFuture;
use yew::prelude::*;
use yew_duskmoon::components::data_grid::GridColumns;
use yew_duskmoon::{
    DataGrid, GridColumn, GridColumnView, GridDensity, GridFilterSpec, GridPage, GridPin,
    GridQuery, GridRequest, GridRow, GridRowAction, GridRowActionIcon, GridSearchMode,
    GridSelection, GridSortSpec, GridValueType, GridView, GridViewSnapshot,
};

mod data_grid_demo;

#[derive(Clone, Deserialize)]
struct Fixture {
    columns: Rc<Vec<GridColumn>>,
    rows: Vec<BTreeMap<String, Value>>,
}

#[wasm_bindgen(inline_js = "export async function loadFixture(count) {
    const response = await fetch('/scale-' + count + '.json');
    if (!response.ok) throw new Error('Unable to load fixture');
    return response.text();
}")]
extern "C" {
    #[wasm_bindgen(js_name = loadFixture)]
    fn load_fixture(count: usize) -> js_sys::Promise;
}

#[derive(Clone)]
struct Dataset {
    columns: Rc<Vec<GridColumn>>,
    rows: Rc<Vec<GridRow>>,
    page_size: usize,
}

fn fixture(raw: &str, page_size: usize) -> Dataset {
    let Fixture { columns, rows } = serde_json::from_str(raw).unwrap();
    let rows = rows
        .into_iter()
        .map(|mut values| GridRow {
            id: values.remove("id").unwrap().as_str().unwrap().into(),
            values,
        })
        .collect();
    Dataset {
        columns,
        rows: Rc::new(rows),
        page_size,
    }
}

fn historical_view() -> GridView {
    let column = |id: &str, hidden, width, pin| GridColumnView {
        id: id.into(),
        hidden,
        width,
        pin,
    };
    GridView {
        density: GridDensity::Compact,
        font_size: 13.,
        columns: vec![
            column("removed", false, 120., None),
            column("note", false, 180., None),
            column("name", true, 60., Some(GridPin::Right)),
        ],
    }
}

#[function_component(ControlledGrid)]
fn controlled_grid() -> Html {
    let note_search = use_state_eq(|| false);
    let columns = use_memo(*note_search, |searchable| {
        let mut name = GridColumn::new("name", "Name", GridValueType::Text);
        name.searchable = true;
        name.hideable = Some(false);
        name.movable = Some(false);
        name.resizable = Some(false);
        name.width = Some(160.);
        name.pin = Some(GridPin::Left);
        name.pin_options = Some(vec![Some(GridPin::Left)]);
        let mut note = GridColumn::new("note", "Note", GridValueType::Text);
        note.searchable = *searchable;
        let mut rank = GridColumn::new("rank", "Rank", GridValueType::Number);
        rank.filter = Some(GridFilterSpec::default());
        rank.sort = Some(GridSortSpec {
            compare: Some(GridValueType::Number),
            ..GridSortSpec::default()
        });
        vec![name, note, rank]
    });
    let rows = use_memo((), |_| {
        [('a', 10), ('b', 2), ('c', 5)]
            .into_iter()
            .map(|(id, rank)| GridRow {
                id: format!("wire-{id}"),
                values: [
                    ("name".into(), json!(format!("Name {id}"))),
                    ("note".into(), json!(format!("Native note {id}"))),
                    ("rank".into(), json!(rank)),
                    ("private".into(), json!(format!("Private renderer {id}"))),
                ]
                .into(),
            })
            .collect::<Vec<_>>()
    });
    let query = use_state_eq(GridQuery::default);
    let view = use_state_eq(historical_view);
    let selection = use_state_eq(|| GridSelection {
        row_ids: vec!["wire-b".into()],
    });
    let queries = use_state(|| (0, None::<GridQuery>));
    let views = use_state(|| (0, None::<GridViewSnapshot>));
    let selections = use_state(|| (0, None::<GridSelection>));
    let standalone_action = use_state(String::new);
    let on_standalone_action = standalone_action.setter();
    let on_query = {
        let queries = queries.clone();
        Callback::from(move |value| queries.set((queries.0 + 1, Some(value))))
    };
    let on_view = {
        let views = views.clone();
        Callback::from(move |value| views.set((views.0 + 1, Some(value))))
    };
    let on_selection = {
        let selections = selections.clone();
        Callback::from(move |value| selections.set((selections.0 + 1, Some(value))))
    };
    let apply = {
        let query = query.clone();
        let view = view.clone();
        let selection = selection.clone();
        let next_query = queries.1.clone();
        let next_view = views.1.as_ref().map(|snapshot| snapshot.view.clone());
        let next_selection = selections.1.clone();
        Callback::from(move |_| {
            if let Some(value) = &next_query {
                query.set(value.clone());
            }
            if let Some(value) = &next_view {
                view.set(value.clone());
            }
            if let Some(value) = &next_selection {
                selection.set(value.clone());
            }
        })
    };
    let set_external_query = {
        let query = query.clone();
        Callback::from(move |_| {
            query.set(GridQuery {
                keyword: "Native note c".into(),
                ..(*query).clone()
            })
        })
    };
    let enable_note_search = Callback::from(move |_| note_search.set(true));
    let saved = GridViewSnapshot {
        version: 1,
        grid_id: "saved".into(),
        schema_version: 1,
        view: historical_view(),
    };
    let shadowed = GridViewSnapshot {
        grid_id: "controlled".into(),
        view: GridView {
            density: GridDensity::Default,
            font_size: 14.,
            ..saved.view.clone()
        },
        ..saved.clone()
    };
    let invalid = GridViewSnapshot {
        grid_id: "invalid".into(),
        schema_version: 0,
        ..saved.clone()
    };
    let render_private = {
        let rows = rows.clone();
        let columns = columns.clone();
        Callback::from(move |(id, column): (String, String)| {
            let field = if column == "note" {
                "private"
            } else {
                columns
                    .iter()
                    .find(|spec| spec.id == column)
                    .map_or("", |spec| spec.field.as_str())
            };
            let value = rows
                .iter()
                .find(|row| row.id == id)
                .and_then(|row| row.values.get(field));
            let text = value.map(|value| {
                value
                    .as_str()
                    .map(str::to_owned)
                    .unwrap_or_else(|| value.to_string())
            });
            html! {{text.unwrap_or_default()}}
        })
    };

    html! {
        <>
            <section id="packed-controlled">
                <output aria-label="Controlled query callbacks">{queries.0}</output>
                <output aria-label="Controlled view callbacks">{views.0}</output>
                <output aria-label="Controlled selection callbacks">{selections.0}</output>
                <output aria-label="Proposed view snapshot" hidden={true}>{serde_json::to_string(&views.1).unwrap()}</output>
                <button type="button" onclick={apply}>{"Apply proposed grid state"}</button>
                <button type="button" onclick={set_external_query}>{"Set external query"}</button>
                <button type="button" onclick={enable_note_search}>{"Enable note search"}</button>
                <DataGrid grid_id="controlled" schema_version={2}
                    columns={columns.clone()} rows={rows.clone()} pagination={false}
                    query={Some((*query).clone())} view={Some((*view).clone())}
                    selection={Some((*selection).clone())} saved_view={Some(shadowed)}
                    {on_query} {on_view} {on_selection}/>
            </section>
            <section id="packed-saved">
                <DataGrid grid_id="saved" schema_version={2} columns={columns.clone()}
                    rows={rows.clone()} saved_view={Some(saved)} render_cell={Some(render_private)}/>
            </section>
            <section id="packed-invalid">
                <DataGrid grid_id="invalid" schema_version={2} columns={columns.clone()} {rows} saved_view={Some(invalid)}/>
            </section>
            <section id="packed-standalone">
                <GridColumns {columns} view={historical_view()}
                    dispatch={Callback::from(move |action: Value| on_standalone_action.set(action.to_string()))}/>
                <output aria-label="Standalone column action">{&*standalone_action}</output>
            </section>
        </>
    }
}

#[function_component(UnknownServerGrid)]
fn unknown_server_grid() -> Html {
    let columns = use_memo((), |_| {
        vec![GridColumn::new("name", "Name", GridValueType::Text)]
    });
    let records = use_memo((), |_| {
        (1..=5)
            .map(|number| GridRow {
                id: format!("unknown-{number}"),
                values: [("name".into(), json!(format!("Record {number}")))].into(),
            })
            .collect::<Vec<_>>()
    });
    let result = use_state(|| None::<Rc<GridPage>>);
    let requests = use_state(|| 0usize);
    let on_request = {
        let result = result.clone();
        let requests = requests.clone();
        Callback::from(move |(query, request): (GridQuery, GridRequest)| {
            let start = query.page_index * query.page_size;
            let rows = records
                .iter()
                .skip(start)
                .take(query.page_size)
                .cloned()
                .collect();
            let mut page = GridPage::new(request, 0, Rc::new(rows));
            page.has_next_page = Some(start + query.page_size < records.len());
            result.set(Some(Rc::new(page)));
            requests.set(*requests + 1);
        })
    };
    html! {
        <section id="packed-unknown">
            <output aria-label="Unknown requests">{*requests}</output>
            <DataGrid grid_id="unknown" {columns} rows={Rc::new(vec![])} server={true}
                default_query={Some(GridQuery { page_size: 2, ..GridQuery::default() })}
                result={(*result).clone()} {on_request}/>
        </section>
    }
}

#[function_component(App)]
fn app() -> Html {
    let data = use_state(|| fixture(include_str!("fixture.json"), 3));
    let count = use_state(|| 0usize);
    let selected = use_state(|| 0usize);
    let cell_clicked = use_state(String::new);
    let row_action = use_state(String::new);
    let query_changes = use_state(|| 0usize);
    let query = use_state(|| GridQuery {
        page_size: 3,
        ..GridQuery::default()
    });
    let on_query = {
        let query = query.clone();
        let query_changes = query_changes.clone();
        Callback::from(move |value: GridQuery| {
            query.set(value);
            query_changes.set(*query_changes + 1);
        })
    };
    let handle_selection = {
        let selected = selected.clone();
        Callback::from(move |selection: GridSelection| selected.set(selection.row_ids.len()))
    };
    let load = |size: usize| {
        let data = data.clone();
        let count = count.clone();
        Callback::from(move |_| {
            let data = data.clone();
            let count = count.clone();
            wasm_bindgen_futures::spawn_local(async move {
                let raw = JsFuture::from(load_fixture(size))
                    .await
                    .unwrap()
                    .as_string()
                    .unwrap();
                data.set(fixture(&raw, size));
                count.set(size);
            });
        })
    };
    let row_renderer = {
        let cell_clicked = cell_clicked.clone();
        let rows = data.rows.clone();
        let by_id = use_memo(rows.clone(), |rows| {
            rows.iter()
                .enumerate()
                .map(|(index, row)| (row.id.clone(), index))
                .collect::<BTreeMap<_, _>>()
        });
        let columns = data.columns.clone();
        Callback::from(move |(id, column): (String, String)| {
            let Some(spec) = columns.iter().find(|spec| spec.id == column) else {
                return Html::default();
            };
            let value = by_id
                .get(&id)
                .and_then(|index| rows[*index].values.get(&spec.field));
            let text = match value {
                Some(Value::String(text)) => text.clone(),
                None | Some(Value::Null) => String::new(),
                Some(value) => value.to_string(),
            };
            if column == "name" {
                let output = cell_clicked.clone();
                let clicked = id.clone();
                html! {
                    <button type="button" data-renderer={id}
                        onclick={Callback::from(move |_| output.set(clicked.clone()))}>{text}</button>
                }
            } else {
                html! { {text} }
            }
        })
    };
    let on_row_action = {
        let row_action = row_action.clone();
        Callback::from(move |(id, action): (String, String)| {
            row_action.set(format!("{id}:{action}"))
        })
    };
    let row_actions = [
        (
            "open",
            "Open",
            "Inspect this record.",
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
            "Remove this record.",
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
    .collect::<Vec<_>>();

    html! {
        <>
            <main id="packed-grid">
                <button type="button" onclick={load(10_000)}>{"10,000 rows"}</button>
                <button type="button" onclick={load(100_000)}>{"100,000 rows"}</button>
                <output aria-label="Loaded fixture">{*count}</output>
                <output aria-label="Selected count">{*selected}</output>
                <output aria-label="Last custom cell">{&*cell_clicked}</output>
                <output aria-label="Last row action">{&*row_action}</output>
                <output aria-label="Query changes">{*query_changes}</output>
                <output aria-label="Last query" hidden={true}>{serde_json::to_string(&*query).unwrap()}</output>
                <DataGrid grid_id="packed" key={count.to_string()}
                    columns={data.columns.clone()} rows={data.rows.clone()}
                    default_query={Some(GridQuery { page_size: data.page_size, ..GridQuery::default() })}
                    pagination={*count == 0} virtual_height={Some(320)}
                    search_mode={GridSearchMode::Debounced(100)}
                    render_cell={Some(row_renderer)} {on_query} on_selection={handle_selection}
                    on_row_action={Some(on_row_action)} row_actions={Some(row_actions)}/>
            </main>
            <aside id="packed-server"><data_grid_demo::DataGridDemo/></aside>
            <ControlledGrid/>
            <UnknownServerGrid/>
        </>
    }
}

fn main() {
    yew::Renderer::<App>::new().render();
}
