//! Native Yew data grid. Only row projections cross into the headless JS model.
mod advanced;
#[cfg(target_arch = "wasm32")]
mod browser;
mod controls;
mod pagination;
mod status;
mod toolbar;
pub use toolbar::GridToolbarAction;
mod types;
use crate::{components::tooltip::tooltip_trigger_style, Tooltip, TooltipContent};
use advanced::{GridAdvancedSearch, GridQueryDetails};
pub use controls::*;
use pagination::GridPager;
use serde::Serialize;
use serde_json::{json, Value};
use std::{
    cell::Cell,
    collections::{BTreeMap, HashMap, HashSet},
    rc::Rc,
};
pub use types::*;
use web_sys::{Element, HtmlElement, HtmlInputElement};
use yew::prelude::*;

#[derive(Properties, Clone, PartialEq)]
pub struct DataGridProps {
    pub grid_id: String,
    pub columns: Rc<Vec<GridColumn>>,
    pub rows: Rc<Vec<GridRow>>,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub aria_label: Option<AttrValue>,
    #[prop_or_default]
    pub toolbar_title: Option<Html>,
    #[prop_or_default]
    pub toolbar_actions: Vec<GridToolbarAction>,
    #[prop_or_default]
    pub loading: bool,
    #[prop_or_default]
    pub error: Option<String>,
    #[prop_or_default]
    pub empty_message: Option<AttrValue>,
    #[prop_or_default]
    pub empty_content: Html,
    #[prop_or_default]
    pub error_content: Html,
    #[prop_or_default]
    pub on_refresh: Option<Callback<()>>,
    #[prop_or_default]
    pub default_query: Option<GridQuery>,
    #[prop_or_default]
    pub default_view: Option<GridView>,
    #[prop_or_default]
    pub query: Option<GridQuery>,
    #[prop_or_default]
    pub view: Option<GridView>,
    #[prop_or_default]
    pub selection: Option<GridSelection>,
    #[prop_or_default]
    pub saved_view: Option<GridViewSnapshot>,
    #[prop_or(1)]
    pub schema_version: usize,
    #[prop_or(true)]
    pub pagination: bool,
    #[prop_or_else(|| vec![10, 20, 50, 100])]
    pub page_sizes: Vec<usize>,
    #[prop_or_else(|| AttrValue::from("Refresh rows"))]
    pub refresh_label: AttrValue,
    #[prop_or_default]
    pub server: bool,
    #[prop_or_default]
    pub result: Option<Rc<GridPage>>,
    #[prop_or_default]
    pub on_request: Callback<(GridQuery, GridRequest)>,
    #[prop_or_default]
    pub on_query: Callback<GridQuery>,
    #[prop_or_default]
    pub on_view: Callback<GridViewSnapshot>,
    #[prop_or_default]
    pub on_selection: Callback<GridSelection>,
    #[prop_or_default]
    pub on_row: Option<Callback<String>>,
    #[prop_or_default]
    pub on_row_action: Option<Callback<(String, String)>>,
    /// Explicit row actions. The default is Open when there is a row callback.
    #[prop_or_default]
    pub row_actions: Option<Vec<GridRowAction>>,
    #[prop_or_default]
    pub search_mode: GridSearchMode,
    #[prop_or_default]
    pub render_cell: Option<Callback<(String, String), Html>>,
    #[prop_or_default]
    pub virtual_height: Option<u32>,
    #[prop_or(5)]
    pub overscan: usize,
    /// Scroll the virtual viewport to a loaded row when this ID changes.
    /// `None` clears an unapplied command and lets the caller repeat the same ID.
    #[prop_or_default]
    pub locate_row: Option<String>,
}

pub enum GridMessage {
    Model(String),
    Event(String),
    Act(Value),
    Retry,
    MultiSort(bool),
    ResetView,
}

pub struct DataGrid {
    viewport: NodeRef,
    probe: NodeRef,
    select_page: NodeRef,
    model: Option<GridModel>,
    #[cfg(target_arch = "wasm32")]
    bridge: Option<browser::Bridge>,
    records: Rc<Vec<GridRow>>,
    by_id: HashMap<String, usize>,
    instance: String,
    request_id: usize,
    pending: Option<GridRequest>,
    pending_query: Option<GridQuery>,
    selected: HashSet<String>,
    facets: BTreeMap<String, Vec<GridOption>>,
    accepted: Option<usize>,
    loading: bool,
    error: Option<String>,
    multi_sort: bool,
    settled_page: Option<SettledPage>,
    last_viewport_height: Option<i32>,
}

struct SettledPage {
    index: usize,
    size: usize,
    row_count: Option<usize>,
    has_next: bool,
}
thread_local! {static NEXT:Cell<usize>=const{Cell::new(1)};}
fn state_props(p: &DataGridProps) -> Value {
    let mut state = json!({});
    if let Some(q) = &p.query {
        state["query"] = json!(q)
    }
    if let Some(v) = &p.view {
        state["view"] = json!(v)
    }
    if let Some(s) = &p.selection {
        state["selection"] = json!(s)
    }
    state
}

#[derive(Serialize)]
struct ProjectedRow<'a> {
    id: &'a str,
    values: BTreeMap<&'a str, &'a Value>,
}

fn project_rows<'a>(
    rows: &'a [GridRow],
    columns: &[GridColumn],
    server: bool,
) -> Vec<ProjectedRow<'a>> {
    let fields: HashSet<&str> = if server {
        HashSet::new()
    } else {
        columns
            .iter()
            .filter(|column| {
                column.searchable
                    || column.filter.is_some()
                    || column
                        .sort
                        .as_ref()
                        .is_some_and(|sort| sort.directions.as_ref().is_none_or(|d| !d.is_empty()))
            })
            .map(|column| column.field.as_str())
            .collect()
    };
    rows.iter()
        .map(|row| ProjectedRow {
            id: &row.id,
            values: fields
                .iter()
                .filter_map(|field| row.values.get_key_value(*field))
                .map(|(field, value)| (field.as_str(), value))
                .collect(),
        })
        .collect()
}

impl DataGrid {
    fn records(&mut self, rows: Rc<Vec<GridRow>>) {
        self.by_id = rows
            .iter()
            .enumerate()
            .map(|(i, r)| (r.id.clone(), i))
            .collect();
        self.records = rows;
    }
    fn patch(&mut self, patch: Value) {
        #[cfg(target_arch = "wasm32")]
        if let Some(b) = &self.bridge {
            if let Err(e) = b.patch(&patch.to_string()) {
                self.error = Some(e)
            }
        }
    }
    fn request(&mut self, p: &DataGridProps, q: GridQuery) {
        if q.page_size == 0 {
            self.error = Some("Page size must be positive".into());
            return;
        }
        if !self.loading && self.error.is_none() {
            self.last_viewport_height = self
                .viewport
                .cast::<HtmlElement>()
                .map(|element| element.offset_height())
                .filter(|height| *height > 0);
        }
        self.request_id += 1;
        let query_key = json!(q).to_string();
        #[cfg(target_arch = "wasm32")]
        let query_key = self
            .bridge
            .as_ref()
            .and_then(|bridge| bridge.query_key(&query_key))
            .unwrap_or(query_key);
        let request = GridRequest {
            instance_id: self.instance.clone(),
            request_id: self.request_id,
            query_key,
        };
        self.pending = Some(request.clone());
        self.pending_query = Some(q.clone());
        self.accepted = None;
        self.loading = true;
        self.error = None;

        p.on_request.emit((q, request));
    }
    fn act(&mut self, action: Value) {
        #[cfg(target_arch = "wasm32")]
        if let Some(bridge) = &self.bridge {
            match bridge.action(&action.to_string()) {
                Err(error) => self.error = Some(error),
                Ok(()) if self.pending.is_none() => self.error = None,
                Ok(()) => {}
            }
        }
    }

    fn accept(&mut self, props: &DataGridProps, page: &GridPage) {
        if self.pending.as_ref() != Some(&page.request)
            || self.accepted.is_some_and(|r| r >= page.revision)
        {
            return;
        }
        self.accepted = Some(page.revision);
        self.loading = page.loading;
        self.error = page.error.clone();
        if page.loading || page.error.is_some() {
            return;
        }
        if page.row_count.is_none() && page.has_next_page.is_none() {
            self.error = Some("A server page requires row_count or has_next_page".into());
            return;
        }
        if let Some((query, row_count)) = self.pending_query.as_ref().zip(page.row_count) {
            let last_page = row_count.div_ceil(query.page_size).saturating_sub(1);
            if props.pagination && query.page_index > last_page {
                self.loading = true;
                self.act(json!({"type":"page","pageIndex":last_page}));
                return;
            }
        }
        if let Some(query) = &self.pending_query {
            self.settled_page = Some(SettledPage {
                index: query.page_index,
                size: query.page_size,
                row_count: page.row_count,
                has_next: page.has_next_page.unwrap_or(false),
            });
        }
        self.facets.clone_from(&page.facets);
        if !Rc::ptr_eq(&self.records, &page.rows) {
            self.records(page.rows.clone());
            self.patch(
                json!({"rows":project_rows(&self.records, &props.columns, true),
                "rowCount":page.row_count,"hasNextPage":page.has_next_page}),
            );
        } else {
            self.patch(json!({"rowCount":page.row_count,"hasNextPage":page.has_next_page}));
        }
    }
}

impl Component for DataGrid {
    type Message = GridMessage;
    type Properties = DataGridProps;
    fn create(ctx: &Context<Self>) -> Self {
        let mut grid = Self {
            viewport: NodeRef::default(),
            probe: NodeRef::default(),
            select_page: NodeRef::default(),
            model: None,
            #[cfg(target_arch = "wasm32")]
            bridge: None,
            records: Rc::default(),
            by_id: HashMap::new(),
            instance: NEXT.with(|n| {
                let v = n.get();
                n.set(v + 1);
                format!("{}-{v}", ctx.props().grid_id)
            }),
            pending: None,
            pending_query: None,
            selected: HashSet::new(),
            facets: BTreeMap::new(),
            request_id: 0,
            accepted: None,
            loading: false,
            error: None,
            multi_sort: false,
            settled_page: None,
            last_viewport_height: None,
        };
        if !ctx.props().server {
            grid.records(ctx.props().rows.clone());
        }
        grid
    }
    fn rendered(&mut self, ctx: &Context<Self>, first: bool) {
        if let Some(checkbox) = self.select_page.cast::<HtmlInputElement>() {
            checkbox.set_indeterminate(
                self.model
                    .as_ref()
                    .is_some_and(|model| model.page_some_selected && !model.page_all_selected),
            );
        }
        #[cfg(target_arch = "wasm32")]
        if first {
            let p = ctx.props();
            let state = state_props(p);
            let mut defaults = json!({});
            if let Some(q) = &p.default_query {
                defaults["query"] = json!(q)
            }
            if let Some(v) = &p.default_view {
                defaults["view"] = json!(v)
            }
            let initial = json!({"gridId":p.grid_id,"columns":p.columns.as_ref(),
                "rows":project_rows(&self.records, &p.columns, p.server),"revision":0,
                "mode":if p.server{"server"}else{"client"},"pagination":p.pagination,
                "defaults":defaults,"state":state,"controlled":state.as_object().unwrap().keys().collect::<Vec<_>>(),
                "virtual":p.virtual_height.is_some(),"overscan":p.overscan,"savedView":p.saved_view});
            match browser::Bridge::new(
                &self.viewport.cast::<Element>().unwrap(),
                &self.probe.cast::<Element>().unwrap(),
                &initial.to_string(),
                ctx.link().callback(GridMessage::Model),
                ctx.link().callback(GridMessage::Event),
            ) {
                Ok(b) => {
                    self.bridge = Some(b);
                    if let Some(id) = &p.locate_row {
                        self.act(json!({"type":"locate","rowId":id}));
                    }
                }
                Err(e) => {
                    self.error = Some(e);
                    ctx.link().send_message(GridMessage::Model(String::new()));
                }
            }
        }
    }
    fn changed(&mut self, ctx: &Context<Self>, old: &DataGridProps) -> bool {
        let p = ctx.props();
        let mut patch = json!({});
        let changed_columns = !Rc::ptr_eq(&p.columns, &old.columns);
        let changed_rows = !p.server && (old.server || !Rc::ptr_eq(&p.rows, &old.rows));
        let changed_mode = p.server != old.server;
        if changed_columns {
            patch["columns"] = json!(*p.columns)
        }
        if changed_rows {
            self.records(p.rows.clone());
        }
        if p.query != old.query || p.view != old.view || p.selection != old.selection {
            let state = state_props(p);
            patch["controlled"] = json!(state.as_object().unwrap().keys().collect::<Vec<_>>());
            patch["state"] = state;
        }
        if p.pagination != old.pagination {
            patch["pagination"] = json!(p.pagination)
        }
        if changed_mode {
            patch["mode"] = json!(if p.server { "server" } else { "client" });
            self.pending = None;
            self.pending_query = None;
            self.loading = false;
            self.error = None;
            self.facets.clear();
            self.settled_page = None;
            self.last_viewport_height = None;
            if p.server {
                self.records(Rc::default());
            }
        }
        if changed_columns || changed_rows || changed_mode {
            patch["rows"] = json!(project_rows(&self.records, &p.columns, p.server));
        }
        if p.saved_view != old.saved_view {
            patch["savedView"] = json!(p.saved_view)
        }
        if p.virtual_height.is_some() != old.virtual_height.is_some() {
            patch["virtual"] = json!(p.virtual_height.is_some())
        }
        if p.overscan != old.overscan {
            patch["overscan"] = json!(p.overscan)
        }
        if !patch.as_object().unwrap().is_empty() {
            self.patch(patch)
        }
        if p.server && (p.query != old.query || !old.server) {
            if let Some(q) = &p.query {
                if self.pending_query.as_ref() != Some(q) {
                    self.request(p, q.clone())
                }
            } else if !old.server && self.pending.is_none() {
                if let Some(state) = self.model.as_ref().and_then(|model| model.state.as_ref()) {
                    self.request(p, state.query.clone());
                }
            }
        }
        if p.server {
            if let Some(page) = &p.result {
                self.accept(p, page);
            }
        }
        if p.locate_row != old.locate_row {
            self.act(json!({"type":"locate","rowId":p.locate_row}));
        }
        true
    }
    fn update(&mut self, ctx: &Context<Self>, msg: GridMessage) -> bool {
        let p = ctx.props();
        match msg {
            GridMessage::Model(raw) => {
                if raw.is_empty() {
                    return true;
                }
                match serde_json::from_str::<GridModel>(&raw) {
                    Ok(mut model) => {
                        let mut previous = self.model.take();
                        if model.columns.is_none() {
                            model.columns = previous.as_mut().and_then(|m| m.columns.take());
                        }
                        if let Some(state) = &model.state {
                            let old_selection = previous
                                .as_ref()
                                .and_then(|m| m.state.as_ref())
                                .map(|state| &state.selection);
                            if old_selection != Some(&state.selection) {
                                self.selected = state.selection.row_ids.iter().cloned().collect();
                            }
                        } else {
                            model.state = previous.and_then(|m| m.state);
                        }
                        if p.server && self.pending.is_none() {
                            if let Some(state) = &model.state {
                                self.request(p, state.query.clone());
                            }
                        }
                        self.model = Some(model);
                    }
                    Err(e) => self.error = Some(e.to_string()),
                }
            }
            GridMessage::Event(raw) => {
                let result: Result<(), serde_json::Error> = (|| {
                    let e: Value = serde_json::from_str(&raw)?;
                    match e["type"].as_str() {
                        Some("query") => {
                            let q: GridQuery = serde_json::from_value(e["query"].clone())?;
                            p.on_query.emit(q.clone());
                            if p.server && p.query.is_none() {
                                self.request(p, q)
                            }
                        }
                        Some("view") => p.on_view.emit(GridViewSnapshot {
                            version: 1,
                            grid_id: p.grid_id.clone(),
                            schema_version: p.schema_version,
                            view: serde_json::from_value(e["view"].clone())?,
                        }),
                        Some("selection") => p
                            .on_selection
                            .emit(serde_json::from_value(e["selection"].clone())?),
                        Some("row") => {
                            let id: String = serde_json::from_value(e["rowId"].clone())?;
                            let action: String = serde_json::from_value(e["action"].clone())?;
                            if let Some(on_row) = p.on_row.as_ref().filter(|_| action == "open") {
                                on_row.emit(id.clone());
                            }
                            if let Some(on_action) = &p.on_row_action {
                                on_action.emit((id, action));
                            }
                        }
                        _ => {}
                    };
                    Ok(())
                })();
                if let Err(e) = result {
                    self.error = Some(e.to_string())
                }
            }
            GridMessage::Act(action) => self.act(action),
            GridMessage::Retry => {
                if let Some(query) = self.pending_query.clone() {
                    self.request(p, query);
                }
            }
            GridMessage::MultiSort(enabled) => self.multi_sort = enabled,
            GridMessage::ResetView => {
                self.multi_sort = false;
                self.act(json!({"type":"reset","scope":"view"}));
            }
        }
        true
    }

    fn view(&self, ctx: &Context<Self>) -> Html {
        let props = ctx.props();
        let model = self.model.as_ref();
        let state = model.and_then(|m| m.state.as_ref());
        let loading = self.loading || props.loading;
        let error = props.error.as_deref().or(self.error.as_deref());
        let initial = loading && self.records.is_empty() && self.settled_page.is_none();
        let refreshing = loading && !initial;
        let view = state.map(|s| &s.view);
        let density = match view.map(|v| v.density) {
            Some(GridDensity::Compact) => "table-compact",
            Some(GridDensity::Comfortable) => "table-comfortable",
            _ => "",
        };
        let size = view.map_or(14., |v| v.font_size);
        let send = ctx.link().callback(GridMessage::Act);
        let controls = props
            .toolbar_title
            .clone()
            .or_else(|| state.map(|state| self.controls(ctx, state, &send)));
        let default_actions = [GridRowAction {
            name: "open".into(),
            label: "Open".into(),
            description: Some("View details for this row.".into()),
            icon: GridRowActionIcon::Open,
        }];
        let row_actions = props.row_actions.as_deref().unwrap_or_else(|| {
            if props.on_row.is_some() || props.on_row_action.is_some() {
                &default_actions
            } else {
                &[]
            }
        });
        let fixed = props.virtual_height.is_some();
        let height = "max(var(--dm-table-control-size, 1.75rem), 1.4em)";
        let row_size =
            format!("calc({height} + 2 * var(--dm-table-cell-padding-block, 0.75rem) + 1px)");
        let cell_box = fixed.then(|| {
            format!("height:{height};overflow:hidden;white-space:nowrap;text-overflow:ellipsis")
        });
        let body = model.and_then(|model| {
            let state = model.state.as_ref()?;
            let columns = model.columns.as_ref()?;
            Some(self.table(
                props,
                model,
                state,
                columns,
                &send,
                cell_box.as_deref(),
                row_actions,
                initial,
                error.is_some(),
            ))
        });
        let page = model
            .filter(|_| props.pagination)
            .zip(state)
            .map(|(model, state)| {
                let retained = self.settled_page.as_ref().filter(|_| props.server);
                let page_index = retained.map_or(state.query.page_index, |page| page.index);
                let page_size = retained.map_or(state.query.page_size, |page| page.size);
                let page_count = retained.map_or(model.page_count, |page| {
                    page.row_count.map(|count| count.div_ceil(page_size))
                });
                let has_next = retained.map_or(model.has_next_page, |page| page.has_next);
                let total = retained.map_or(model.row_count, |page| page.row_count);
                let refresh = props.on_refresh.clone().or_else(|| props.server.then(|| ctx.link().callback(|_| GridMessage::Retry)));
                html! { <GridPager {page_index} {page_size} {page_count} {has_next} {total} {initial}
                    loaded={model.loaded_row_count} selected={self.selected.len()} refreshing={refreshing}
                    disabled={error.is_some()} on_refresh={refresh} sizes={props.page_sizes.clone()} refresh_label={props.refresh_label.clone()} dispatch={send.clone()}/> }
            });
        let panel = if let Some(message) = error {
            let content = if props.error_content == Html::default() && props.server {
                html! {<button type="button" class="btn btn-sm btn-outlined" onclick={ctx.link().callback(|_| GridMessage::Retry)}>{"Retry"}</button>}
            } else {
                props.error_content.clone()
            };
            status::status_panel(true, message, content)
        } else if !loading && model.is_some_and(|model| model.loaded_row_count == 0) {
            let message = props.empty_message.as_deref().unwrap_or_else(|| {
                if state.is_some_and(|state| {
                    !state.query.keyword.is_empty() || !state.query.filters.is_empty()
                }) {
                    "No matching rows"
                } else {
                    "No data"
                }
            });
            status::status_panel(false, message, props.empty_content.clone())
        } else {
            Html::default()
        };
        let viewport_style = props
            .virtual_height
            .map(|height| format!("height:{height}px;overflow-anchor:none"))
            .or_else(|| {
                (props.server && (self.loading || self.error.is_some()))
                    .then_some(self.last_viewport_height)
                    .flatten()
                    .map(|height| format!("min-height:{height}px"))
            });
        // The bridge keeps the viewport and measurement probe for the component lifetime.
        html! {
            <section class={classes!("data-grid", density, props.class.clone())} data-grid-id={props.grid_id.clone()}
                aria-label={props.aria_label.clone()} data-refreshing={refreshing.then_some("")}
                data-pinned-actions={(!row_actions.is_empty()).then_some("")}
                style={format!("position:relative;--dm-table-font-size:{}rem", size / 16.)}>
                <div key="toolbar" class="data-grid-toolbar">{controls}</div>
                <span key="probe" aria-hidden="true" ref={self.probe.clone()}
                    style={format!("position:absolute;visibility:hidden;pointer-events:none;height:{row_size}")}/>
                <key="loading-indicator">
                if refreshing {
                    <div class="progress progress-indeterminate data-grid-refresh-progress" role="progressbar" aria-label="Refreshing rows"><div class="progress-bar"/></div>
                }
                if initial { <span class="sr-only" role="status">{"Loading rows…"}</span> }
                </>
                <div key="viewport" ref={self.viewport.clone()} class="data-grid-viewport"
                    aria-label="Data rows" role="region" tabindex="0" aria-busy={loading.to_string()}
                    style={viewport_style}>
                    {body}
                </div>
                <key="status-panel">{panel}</>
                <key="pager">{page}</>
            </section>
        }
    }
}

impl DataGrid {
    fn controls(&self, ctx: &Context<Self>, state: &GridState, send: &Callback<Value>) -> Html {
        let props = ctx.props();
        let query = &state.query;
        let settings = GridColumnsProps {
            columns: props.columns.clone(),
            view: state.view.clone(),
            dispatch: send.clone(),
        };
        let ordinal = self.instance.rsplit('-').next().unwrap_or_default();
        let settings_id = format!("grid-settings-{ordinal}");
        let query_id = format!("grid-query-{ordinal}");
        html! {
            <>
                <div class="data-grid-toolbar-query">
                    <GridQueryDetails id={query_id.clone()} columns={props.columns.clone()} query={query.clone()}
                        dispatch={send.clone()} facets={self.facets.clone()} mode={props.search_mode}/>
                    <GridAdvancedSearch id={query_id} columns={props.columns.clone()} query={query.clone()}
                        dispatch={send.clone()} facets={self.facets.clone()} mode={props.search_mode}/>
                </div>
                <div class="data-grid-toolbar-settings">
                if !props.toolbar_actions.is_empty() {
                    <toolbar::ToolbarActions id={self.instance.clone()} actions={props.toolbar_actions.clone()} disabled={self.loading || props.loading}/>
                    <span class="data-grid-toolbar-separator" aria-hidden="true"/>
                }
                <GridSettings id={settings_id} {settings} multi_sort={self.multi_sort}
                    on_multi_sort={ctx.link().callback(GridMessage::MultiSort)}
                    on_reset={ctx.link().callback(|_| GridMessage::ResetView)}/>
                </div>
            </>
        }
    }

    #[allow(clippy::too_many_arguments)]
    fn table(
        &self,
        props: &DataGridProps,
        model: &GridModel,
        state: &GridState,
        columns: &[VisibleColumn],
        send: &Callback<Value>,
        cell_box: Option<&str>,
        row_actions: &[GridRowAction],
        initial: bool,
        error: bool,
    ) -> Html {
        let tracks = StructuralWidths::new(state.view.density, row_actions.len());
        let stretched = expand_columns(
            columns,
            &props.columns,
            model.viewport_width,
            tracks.selection + tracks.actions,
        );
        let columns = stretched.as_deref().unwrap_or(columns);
        let column_count = columns.len() + 1 + usize::from(!row_actions.is_empty());
        let row_offset = if props.pagination {
            state.query.page_index * state.query.page_size
        } else {
            0
        };
        let spacer = |height: f64| {
            html! {
                <tr aria-hidden="true">
                    <td colspan={column_count.to_string()} style={format!("height:{height}px;padding:0;border:0")}/>
                </tr>
            }
        };
        let mut bottom = 0.;
        let mut rows = Vec::new();
        for row in &model.rows {
            if let Some(start) = row.start {
                if start > bottom + 0.25 {
                    rows.push(spacer(start - bottom));
                }
                bottom = start + row.size.unwrap_or(0.);
            }
            rows.push(self.row(
                props,
                columns,
                row,
                row_offset,
                send,
                cell_box,
                row_actions,
                tracks,
            ));
        }
        if let Some(total) = model.total_size {
            if total > bottom + 0.25 {
                rows.push(spacer(total - bottom));
            }
        }
        let width = columns.iter().map(|column| column.width).sum::<f64>()
            + tracks.selection
            + tracks.actions;
        let row_count = self
            .settled_page
            .as_ref()
            .filter(|_| props.server)
            .map_or(model.row_count, |page| page.row_count);
        let select_page = send.reform(|event: Event| {
            let checkbox: web_sys::HtmlInputElement = event.target_unchecked_into();
            json!({"type":"selectPage","selected":checkbox.checked()})
        });
        html! {
            <table aria-label={props.aria_label.clone()} aria-busy={(props.loading || self.loading).then_some("true")} class={classes!("table", "table-fixed", props.virtual_height.map(|_| "table-sticky"))}
                style={format!("width:{width}px;border-collapse:separate;border-spacing:0")}
                aria-rowcount={row_count.map_or_else(|| "-1".into(), |count| (count + 1).to_string())}>
                <thead>
                    <tr>
                        <th scope="col" class="data-grid-selection-cell table-pin-left" data-pin-edge={(!columns.iter().any(|col| col.pin == Some(GridPin::Left))).then_some("")} style={tracks.selection_style()}>
                            <input ref={self.select_page.clone()} class="checkbox checkbox-sm" type="checkbox" aria-label="Select current page"
                                disabled={props.loading || self.loading || error || model.loaded_row_count == 0} checked={model.page_all_selected} onchange={select_page}/>
                        </th>
                        {for columns.iter().filter_map(|column| {
                            let spec = props.columns.iter().find(|spec| spec.id == column.id)?;
                            Some(header(column, spec, &state.query, send, self.multi_sort, tracks, pin_edge(columns, column)))
                        })}
                        {(!row_actions.is_empty()).then(|| html! {
                            <th scope="col" class="data-grid-actions-cell table-pin-right" data-pin-edge={(!columns.iter().any(|col| col.pin == Some(GridPin::Right))).then_some("")} style={format!("width:{}px;z-index:10", tracks.actions)}>
                                {"Actions"}
                            </th>
                        })}
                    </tr>
                </thead>
                <tbody>
                    if !error && initial {
                        {status::skeleton_rows(state.query.page_size, column_count, !row_actions.is_empty())}
                    } else if !error { {for rows} }
                </tbody>
            </table>
        }
    }

    #[allow(clippy::too_many_arguments)]
    fn row(
        &self,
        props: &DataGridProps,
        columns: &[VisibleColumn],
        row: &GridPosition,
        row_offset: usize,
        send: &Callback<Value>,
        cell_box: Option<&str>,
        row_actions: &[GridRowAction],
        tracks: StructuralWidths,
    ) -> Html {
        let Some(&index) = self.by_id.get(&row.id) else {
            return Html::default();
        };
        let record = &self.records[index];
        let id = record.id.clone();
        let checked = self.selected.contains(&id);
        let change_selection =
            send.reform(move |_| json!({"type":"select","rowIds":[id],"selected":!checked}));
        let border = cell_box
            .is_some()
            .then_some("border-bottom-width:1px;border-bottom-style:solid");
        let selection_style = format!(
            "{};{}",
            tracks.selection_style(),
            border.unwrap_or_default()
        );
        html! {
            <tr key={row.id.clone()} data-row-id={row.id.clone()}
                aria-rowindex={(row_offset + row.index + 2).to_string()} class={checked.then_some("table-row-selected")}>
                <td class="data-grid-selection-cell table-pin-left" data-pin-edge={(!columns.iter().any(|col| col.pin == Some(GridPin::Left))).then_some("")} style={selection_style}>
                    <input class="checkbox checkbox-sm" aria-label={format!("Select {}", row.id)} type="checkbox"
                        disabled={self.loading || props.loading} {checked} onchange={change_selection}/>
                </td>
                {for columns.iter().filter_map(|column| {
                    let spec = props.columns.iter().find(|spec| spec.id == column.id)?;
                    let cell = if let Some(renderer) = &props.render_cell {
                        renderer.emit((row.id.clone(), column.id.clone()))
                    } else {
                        let text = match record.values.get(&spec.field) {
                            Some(Value::String(s)) => s.clone(),
                            Some(Value::Null) | None => String::new(),
                            Some(value) => value.to_string(),
                        };
                        html! { {text} }
                    };
                    let mut style = cell_style(column, spec.align, tracks);
                    if let Some(border) = border {
                        style.push_str(&format!(";{border}"));
                    }
                    let constraint = cell_box.or_else(|| (spec.wrap == Some(false))
                        .then_some("overflow:hidden;white-space:nowrap;text-overflow:ellipsis"));
                    Some(html! {
                        <td key={column.id.clone()} data-column-id={column.id.clone()} class={pin_class(column.pin)} data-pin-edge={pin_edge(columns, column).then_some("")} style={style}>
                            <div style={constraint.map(str::to_owned)}>{cell}</div>
                        </td>
                    })
                })}
                {(!row_actions.is_empty()).then(|| html! {
                    <td class="data-grid-actions-cell table-pin-right" data-pin-edge={(!columns.iter().any(|col| col.pin == Some(GridPin::Right))).then_some("")} style={format!("width:{}px;{}", tracks.actions, border.unwrap_or_default())}>
                        <div class="data-grid-row-actions" style={cell_box.map(str::to_owned)}>
                            {for row_actions.iter().enumerate().map(|(index, action)| self.row_action(row, action, index, send, props.loading || self.loading))}
                        </div>
                    </td>
                })}
            </tr>
        }
    }

    fn row_action(
        &self,
        row: &GridPosition,
        action: &GridRowAction,
        index: usize,
        send: &Callback<Value>,
        disabled: bool,
    ) -> Html {
        let ordinal = self.instance.rsplit('-').next().unwrap_or_default();
        let tooltip = format!("grid-row-action-{ordinal}-{}-{index}", row.index);
        let description_id = format!("{tooltip}-description");
        let row_id = row.id.clone();
        let name = action.name.clone();
        let onclick = send.reform(move |_| json!({"type":"row","rowId":row_id,"action":name}));
        let icon = match action.icon {
            GridRowActionIcon::Open => {
                "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Zm12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z"
            }
            GridRowActionIcon::Edit => {
                "M13.5 6.5l4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z"
            }
            GridRowActionIcon::Delete => "M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5",
        };
        html! {
            <>
                <button type="button" class={classes!("btn", "btn-text", "btn-square", "btn-xs", (action.icon == GridRowActionIcon::Delete).then_some("btn-error"))} {disabled}
                    aria-label={action.label.clone()} aria-keyshortcuts="Enter Space"
                    aria-describedby={action.description.is_some().then(|| description_id.clone())}
                    interestfor={tooltip.clone()} style={tooltip_trigger_style(&tooltip)} {onclick}>
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                        stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d={icon}/></svg>
                </button>
                <Tooltip id={tooltip} content={TooltipContent::Rich}>
                    <strong class="tooltip-rich-title">{&action.label}</strong>
                    {action.description.as_ref().map(|description| html! {
                        <span class="tooltip-rich-description" id={description_id}>{description}</span>
                    })}
                </Tooltip>
            </>
        }
    }
}

fn expand_columns(
    columns: &[VisibleColumn],
    specs: &[GridColumn],
    viewport_width: f64,
    structural_width: f64,
) -> Option<Vec<VisibleColumn>> {
    let sum = columns.iter().map(|column| column.width).sum::<f64>() + structural_width;
    let mut slack = viewport_width - sum;
    if slack <= 0. {
        return None;
    }
    let mut capacity: Vec<_> = columns
        .iter()
        .enumerate()
        .filter_map(|(index, column)| {
            let spec = specs.iter().find(|spec| spec.id == column.id)?;
            if column.pin.is_some() || spec.width.is_some() {
                return None;
            }
            let max = spec.max_width.unwrap_or(f64::MAX);
            let natural = 160_f64.max(spec.min_width.unwrap_or(1.)).min(max);
            let space = max - column.width;
            (column.width == natural && space > 0.).then_some((index, space))
        })
        .collect();
    if capacity.is_empty() {
        return None;
    }
    capacity.sort_by(|(_, left), (_, right)| left.total_cmp(right));
    let count = capacity.len();
    let mut widths = columns.to_vec();
    for (position, (index, space)) in capacity.into_iter().enumerate() {
        let growth = (slack / (count - position) as f64).min(space);
        widths[index].width += growth;
        slack -= growth;
    }
    Some(widths)
}

fn header(
    column: &VisibleColumn,
    spec: &GridColumn,
    query: &GridQuery,
    send: &Callback<Value>,
    multi_sort: bool,
    tracks: StructuralWidths,
    edge: bool,
) -> Html {
    let id = column.id.clone();
    let sort = send.reform(
        move |event: MouseEvent| json!({"type":"sort","columnId":id,"multi":multi_sort || event.shift_key()}),
    );
    let sort_multiple = {
        let send = send.clone();
        let id = column.id.clone();
        Callback::from(move |event: KeyboardEvent| {
            if event.shift_key() && matches!(event.key().as_str(), "Enter" | " ") {
                event.prevent_default();
                send.emit(json!({"type":"sort","columnId":id,"multi":true}));
            }
        })
    };
    let rank = query
        .sorting
        .iter()
        .position(|rule| rule.column_id == column.id);
    let direction = rank.map(|index| query.sorting[index].direction);
    let aria_sort = match (rank, direction) {
        (Some(0), Some(GridDirection::Asc)) => Some("ascending"),
        (Some(0), Some(GridDirection::Desc)) => Some("descending"),
        _ => None,
    };
    let status = rank.zip(direction).map(|(index, direction)| {
        let symbol = if direction == GridDirection::Asc {
            "↑"
        } else {
            "↓"
        };
        if query.sorting.len() > 1 {
            format!(" {symbol} {}", index + 1)
        } else {
            symbol.into()
        }
    });
    let sortable = spec
        .sort
        .as_ref()
        .is_some_and(|sort| sort.directions.as_ref().is_none_or(|d| !d.is_empty()));
    html! {
        <th scope="col" class={pin_class(column.pin)} data-column-id={column.id.clone()} data-pin-edge={edge.then_some("")} style={cell_style(column, spec.align, tracks)} aria-sort={aria_sort}>
            {if sortable {
                html! {
                    <button class="table-sort" type="button"
                        aria-label={format!("Sort {}", spec.label)}
                        title="Shift+Enter or Shift+click to add a sort"
                        onclick={sort} onkeydown={sort_multiple}>
                        {&spec.label}<span class="table-sort-icon" aria-hidden="true">{status.unwrap_or_else(|| "↕".into())}</span>
                    </button>
                }
            } else { html! {{&spec.label}} }}
        </th>
    }
}

fn pin_class(pin: Option<GridPin>) -> Option<&'static str> {
    pin.map(|side| {
        if side == GridPin::Left {
            "table-pin-left"
        } else {
            "table-pin-right"
        }
    })
}

fn pin_edge(columns: &[VisibleColumn], column: &VisibleColumn) -> bool {
    let edge = match column.pin {
        Some(GridPin::Left) => columns.iter().rfind(|c| c.pin == column.pin),
        Some(GridPin::Right) => columns.iter().find(|c| c.pin == column.pin),
        None => None,
    };
    edge.is_some_and(|c| c.id == column.id)
}

#[derive(Clone, Copy)]
struct StructuralWidths {
    selection: f64,
    actions: f64,
}

impl StructuralWidths {
    fn new(density: GridDensity, action_count: usize) -> Self {
        let compact = density == GridDensity::Compact;
        let count = action_count as f64;
        let actions = if action_count == 0 {
            0.
        } else if compact {
            (24. + 24. * count).max(64.)
        } else {
            16. + 32. * count
        };
        Self {
            selection: if compact { 40. } else { 48. },
            actions,
        }
    }

    fn selection_style(self) -> String {
        format!(
            "width:{}px;box-sizing:border-box;--dm-table-pin-offset:0px",
            self.selection
        )
    }
}

fn cell_style(
    column: &VisibleColumn,
    align: Option<GridAlign>,
    tracks: StructuralWidths,
) -> String {
    let mut style = format!("width:{}px;box-sizing:border-box", column.width);
    if let Some(align) = align {
        let value = match align {
            GridAlign::Left => "left",
            GridAlign::Center => "center",
            GridAlign::Right => "right",
        };
        style.push_str(&format!(";text-align:{value}"));
    }
    if let Some(pin) = column.pin {
        let offset = column.offset
            + if pin == GridPin::Left {
                tracks.selection
            } else {
                tracks.actions
            };
        style.push_str(&format!(";--dm-table-pin-offset:{offset}px"));
    }
    style
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn density_sets_structural_tracks_and_pinned_offsets_together() {
        for (density, count, selection, actions) in [
            (GridDensity::Compact, 0, 40., 0.),
            (GridDensity::Compact, 1, 40., 64.),
            (GridDensity::Compact, 3, 40., 96.),
            (GridDensity::Default, 1, 48., 48.),
            (GridDensity::Comfortable, 3, 48., 112.),
        ] {
            let tracks = StructuralWidths::new(density, count);
            assert_eq!((tracks.selection, tracks.actions), (selection, actions));
            for (side, outer) in [(GridPin::Left, selection), (GridPin::Right, actions)] {
                let column = VisibleColumn {
                    id: "pinned".into(),
                    width: 100.,
                    pin: Some(side),
                    offset: 20.,
                };
                assert!(cell_style(&column, None, tracks)
                    .ends_with(&format!("--dm-table-pin-offset:{}px", outer + 20.)));
            }
        }
    }

    #[test]
    fn projects_query_values_and_preserves_native_values() {
        let columns = [
            GridColumn {
                field: "keyword".into(),
                searchable: true,
                hidden: true,
                ..GridColumn::default()
            },
            GridColumn {
                field: "option".into(),
                filter: Some(GridFilterSpec::default()),
                ..GridColumn::default()
            },
            GridColumn {
                field: "amount".into(),
                sort: Some(GridSortSpec {
                    compare: Some(GridValueType::Number),
                    ..GridSortSpec::default()
                }),
                ..GridColumn::default()
            },
            GridColumn {
                field: "disabled".into(),
                sort: Some(GridSortSpec {
                    directions: Some(vec![]),
                    ..GridSortSpec::default()
                }),
                ..GridColumn::default()
            },
            GridColumn::new("display", "Display", GridValueType::Text),
        ];
        let rows = [GridRow {
            id: "row-1".into(),
            values: [
                ("keyword".into(), json!("text")),
                ("option".into(), Value::Null),
                ("amount".into(), json!(0)),
                ("disabled".into(), json!(3)),
                ("display".into(), json!("Native")),
                ("private".into(), json!("Renderer")),
            ]
            .into(),
        }];
        assert_eq!(
            json!(project_rows(&rows, &columns, false)),
            json!([
                {"id":"row-1","values":{"keyword":"text","option":null,"amount":0}}
            ])
        );
        assert_eq!(
            json!(project_rows(&rows, &columns, true)),
            json!([
                {"id":"row-1","values":{}}
            ])
        );
        assert_eq!(rows[0].values["display"], json!("Native"));
        assert_eq!(rows[0].values["private"], json!("Renderer"));
    }

    #[test]
    fn expands_only_natural_unpinned_tracks_and_preserves_width_caps() {
        let visible = |id: &str, width, pin| VisibleColumn {
            id: id.into(),
            width,
            pin,
            offset: 0.,
        };
        let columns = [
            visible("pinned", 160., Some(GridPin::Left)),
            visible("fixed", 110., None),
            visible("resized", 120., None),
            visible("capped", 160., None),
            visible("flex", 160., None),
        ];
        let specs = columns
            .iter()
            .map(|column| {
                let mut spec = GridColumn::new(&column.id, &column.id, GridValueType::Text);
                if column.id == "fixed" {
                    spec.width = Some(110.);
                }
                if column.id == "capped" {
                    spec.max_width = Some(175.);
                }
                spec
            })
            .collect::<Vec<_>>();
        let widths = expand_columns(&columns, &specs, 1_000., 48.).unwrap();
        assert_eq!(
            widths.iter().map(|column| column.width).collect::<Vec<_>>(),
            [160., 110., 120., 175., 387.]
        );
        assert_eq!(widths[0].pin, Some(GridPin::Left));
        assert!(expand_columns(&columns, &specs, 700., 48.).is_none());
    }
}
