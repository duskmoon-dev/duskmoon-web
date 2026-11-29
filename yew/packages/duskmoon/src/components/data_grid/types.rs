use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::BTreeMap;

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum GridValueType {
    #[default]
    Text,
    Number,
    Boolean,
    Date,
    Timestamp,
    Enum,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum GridDirection {
    Asc,
    Desc,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum GridOperator {
    Contains,
    Eq,
    In,
    Range,
    IsNull,
    IsNotNull,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct GridOption {
    pub label: String,
    pub value: Value,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub count: Option<usize>,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct GridFilterSpec {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub control: Option<GridValueType>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source: Option<GridOptionSource>,
    #[serde(skip_serializing_if = "Vec::is_empty", default)]
    pub operators: Vec<GridOperator>,
    #[serde(default)]
    pub options: Vec<GridOption>,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GridSortSpec {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub directions: Option<Vec<GridDirection>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub default_direction: Option<GridDirection>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub priority: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub server_field: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub compare: Option<GridValueType>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum GridPin {
    Left,
    Right,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum GridAlign {
    Left,
    Center,
    Right,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum GridOptionSource {
    Static,
    Server,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct GridColumn {
    pub id: String,
    pub field: String,
    pub label: String,
    pub value_type: GridValueType,
    pub searchable: bool,
    pub hidden: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub filter: Option<GridFilterSpec>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sort: Option<GridSortSpec>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub hideable: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub movable: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub resizable: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub width: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub min_width: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub max_width: Option<f64>,
    pub pin: Option<GridPin>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pin_options: Option<Vec<Option<GridPin>>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub align: Option<GridAlign>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub wrap: Option<bool>,
}
impl GridColumn {
    pub fn new(field: &str, label: &str, value_type: GridValueType) -> Self {
        Self {
            id: field.into(),
            field: field.into(),
            label: label.into(),
            value_type,
            ..Self::default()
        }
    }
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct GridRow {
    pub id: String,
    pub values: BTreeMap<String, Value>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GridFilter {
    pub column_id: String,
    pub operator: GridOperator,
    #[serde(default)]
    pub value: Value,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GridSort {
    pub column_id: String,
    pub direction: GridDirection,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GridQuery {
    pub keyword: String,
    pub filters: Vec<GridFilter>,
    pub sorting: Vec<GridSort>,
    pub page_index: usize,
    pub page_size: usize,
}
impl Default for GridQuery {
    fn default() -> Self {
        Self {
            keyword: String::new(),
            filters: vec![],
            sorting: vec![],
            page_index: 0,
            page_size: 20,
        }
    }
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum GridDensity {
    Compact,
    #[default]
    Default,
    Comfortable,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct GridColumnView {
    pub id: String,
    pub hidden: bool,
    pub width: f64,
    pub pin: Option<GridPin>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GridView {
    pub density: GridDensity,
    pub font_size: f64,
    pub columns: Vec<GridColumnView>,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GridSelection {
    pub row_ids: Vec<String>,
}

#[derive(Clone, Copy, Debug, Default, Eq, PartialEq)]
pub enum GridRowActionIcon {
    #[default]
    Open,
    Edit,
    Delete,
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct GridRowAction {
    pub name: String,
    pub label: String,
    pub description: Option<String>,
    pub icon: GridRowActionIcon,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct GridState {
    pub query: GridQuery,
    pub view: GridView,
    pub selection: GridSelection,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GridViewSnapshot {
    pub version: usize,
    pub grid_id: String,
    pub schema_version: usize,
    pub view: GridView,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GridRequest {
    pub instance_id: String,
    pub query_key: String,
    pub request_id: usize,
}

#[derive(Clone, Debug, PartialEq)]
pub struct GridPage {
    pub request: GridRequest,
    pub revision: usize,
    pub rows: std::rc::Rc<Vec<GridRow>>,
    pub row_count: Option<usize>,
    pub has_next_page: Option<bool>,
    pub error: Option<String>,
    pub loading: bool,
    pub facets: BTreeMap<String, Vec<GridOption>>,
}

impl GridPage {
    pub fn new(request: GridRequest, revision: usize, rows: std::rc::Rc<Vec<GridRow>>) -> Self {
        Self {
            request,
            revision,
            rows,
            row_count: None,
            has_next_page: None,
            error: None,
            loading: false,
            facets: BTreeMap::new(),
        }
    }
}

#[derive(Clone, Debug, PartialEq, Deserialize)]
pub(super) struct GridPosition {
    pub id: String,
    pub index: usize,
    pub start: Option<f64>,
    pub size: Option<f64>,
}

#[derive(Clone, Debug, PartialEq, Deserialize)]
pub(super) struct VisibleColumn {
    pub id: String,
    pub width: f64,
    pub pin: Option<GridPin>,
    pub offset: f64,
}

#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GridModel {
    pub(super) rows: Vec<GridPosition>,
    pub(super) columns: Option<Vec<VisibleColumn>>,
    pub(super) state: Option<GridState>,
    pub(super) total_size: Option<f64>,
    #[serde(default)]
    pub(super) viewport_width: f64,
    pub(super) row_count: Option<usize>,
    pub(super) loaded_row_count: usize,
    pub(super) has_next_page: bool,
    pub(super) page_all_selected: bool,
    #[serde(default)]
    pub(super) page_some_selected: bool,
    pub(super) page_count: Option<usize>,
}
