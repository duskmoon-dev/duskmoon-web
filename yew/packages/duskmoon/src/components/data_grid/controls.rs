use super::types::*;
use crate::Select;
use serde_json::{json, Value};
use std::{collections::BTreeMap, rc::Rc};
use wasm_bindgen::JsCast;
use web_sys::{
    Element, FocusOptions, HtmlDialogElement, HtmlElement, HtmlInputElement, HtmlSelectElement,
};
use yew::prelude::*;
use yew_hooks::{use_debounce, use_event};

fn dismiss_details(event: KeyboardEvent) {
    if event.key() == "Escape" {
        if let Some(details) = event
            .target()
            .and_then(|target| target.dyn_into::<Element>().ok())
            .and_then(|target| target.closest("details").ok().flatten())
        {
            let _ = details.remove_attribute("open");
            if let Ok(Some(summary)) = details.query_selector("summary") {
                let _ = summary.unchecked_into::<HtmlElement>().focus();
            }
            event.stop_propagation();
        }
    }
}

fn button(label: impl Into<String>, action: Value, send: &Callback<Value>, disabled: bool) -> Html {
    let cb = send.reform(move |_| action.clone());
    html! {<button type="button" {disabled} onclick={cb}>{label.into()}</button>}
}

#[derive(Clone, Copy, Debug, Default, Eq, PartialEq)]
pub enum GridSearchMode {
    #[default]
    Submit,
    Immediate,
    Debounced(u32),
}

#[derive(Properties, Clone, PartialEq)]
pub struct GridSearchProps {
    pub keyword: String,
    pub on_submit: Callback<String>,
    #[prop_or_default]
    pub draft: Option<String>,
    #[prop_or_default]
    pub on_draft: Callback<String>,
    #[prop_or_default]
    pub mode: GridSearchMode,
    #[prop_or_default]
    pub suspended: bool,
    #[prop_or_default]
    pub integrated: bool,
}

#[function_component(GridSearch)]
pub fn grid_search(props: &GridSearchProps) -> Html {
    let field = use_node_ref();
    let draft = use_state(|| props.keyword.clone());
    let composing = use_mut_ref(|| false);
    let last_sent = use_mut_ref(|| props.keyword.clone());
    let latest = use_mut_ref(|| props.keyword.clone());
    let value = props.draft.clone().unwrap_or_else(|| (*draft).clone());
    let submit = {
        let sender = props.on_submit.clone();
        let last_sent = last_sent.clone();
        let latest = latest.clone();
        let composing = composing.clone();
        let suspended = props.suspended;
        Callback::from(move |()| {
            if suspended || *composing.borrow() {
                return;
            }
            let text = latest.borrow().trim().to_owned();
            if *last_sent.borrow() != text {
                *last_sent.borrow_mut() = text.clone();
                sender.emit(text);
            }
        })
    };
    let debounce = {
        let submit = submit.clone();
        use_debounce(
            move || submit.emit(()),
            match props.mode {
                GridSearchMode::Debounced(delay) => delay,
                _ => 0,
            },
        )
    };
    {
        let debounce = debounce.clone();
        use_effect_with(props.suspended, move |suspended| {
            if *suspended {
                debounce.cancel();
            }
        });
    }
    {
        let draft = draft.clone();
        let debounce = debounce.clone();
        let latest = latest.clone();
        let last_sent = last_sent.clone();
        use_effect_with(props.keyword.clone(), move |keyword| {
            debounce.cancel();
            last_sent.borrow_mut().clone_from(keyword);
            latest.borrow_mut().clone_from(keyword);
            draft.set(keyword.clone());
        });
    }
    {
        // A containing form can discard a controlled draft while the accepted
        // keyword stays the same. Enter and debounce must use the visible text.
        let latest = latest.clone();
        use_effect_with(props.draft.clone(), move |controlled| {
            if let Some(value) = controlled {
                latest.borrow_mut().clone_from(value);
            }
        });
    }
    let changed = {
        let change = props.on_draft.clone();
        let controlled = props.draft.is_some();
        let draft = draft.clone();
        let latest = latest.clone();
        Callback::from(move |text: String| {
            latest.borrow_mut().clone_from(&text);
            if !controlled {
                draft.set(text.clone());
            }
            change.emit(text);
        })
    };
    let on_input_commit = {
        let mode = props.mode;
        let suspended = props.suspended;
        let submit = submit.clone();
        let debounce = debounce.clone();
        Callback::from(move |()| {
            if suspended {
                return;
            }
            match mode {
                GridSearchMode::Submit => {}
                GridSearchMode::Immediate => submit.emit(()),
                GridSearchMode::Debounced(_) => debounce.run(),
            }
        })
    };
    {
        let composing = composing.clone();
        let debounce = debounce.clone();
        use_event(field.clone(), "compositionstart", move |_: Event| {
            *composing.borrow_mut() = true;
            debounce.cancel();
        });
    }
    {
        let composing = composing.clone();
        let changed = changed.clone();
        let on_input_commit = on_input_commit.clone();
        use_event(field.clone(), "compositionend", move |event: Event| {
            *composing.borrow_mut() = false;
            changed.emit(event.target_unchecked_into::<HtmlInputElement>().value());
            on_input_commit.emit(());
        });
    }
    let clear = {
        let field = field.clone();
        let changed = changed.clone();
        let debounce = debounce.clone();
        let composing = composing.clone();
        let submit = submit.clone();
        Callback::from(move |_: MouseEvent| {
            *composing.borrow_mut() = false;
            debounce.cancel();
            changed.emit(String::new());
            submit.emit(());
            focus_without_scroll(&field);
        })
    };
    let oninput = {
        let composing = composing.clone();
        Callback::from(move |event: InputEvent| {
            let is_composing = event.is_composing();
            changed.emit(event.target_unchecked_into::<HtmlInputElement>().value());
            if !is_composing && !*composing.borrow() {
                on_input_commit.emit(());
            }
        })
    };
    let onsubmit = {
        let field = field.clone();
        Callback::from(move |event: SubmitEvent| {
            event.prevent_default();
            debounce.cancel();
            if let Some(input) = field.cast::<HtmlInputElement>() {
                *latest.borrow_mut() = input.value();
            }
            submit.emit(());
        })
    };
    let onkeydown = Callback::from(move |event: KeyboardEvent| {
        if event.key() == "Enter" && (event.is_composing() || *composing.borrow()) {
            event.prevent_default();
        }
    });
    if props.integrated {
        let icon = html! {
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg>
        };
        let has_value = !value.is_empty();
        return html! {
            <form {onsubmit} class="data-grid-search" role="search">
                <div class="input-affix-wrapper">
                    <span class="input-prefix">
                        <button type="submit" class="btn btn-text btn-square btn-xs" aria-label="Search">{icon}</button>
                    </span>
                    <input class="input input-sm" type="search" placeholder="Search" aria-label="Search records"
                        ref={field} {value} {oninput} {onkeydown}/>
                    <span class="input-suffix">
                        {has_value.then(|| html! {
                            <button type="button" class="btn btn-text btn-square btn-xs data-grid-search-clear"
                                aria-label="Clear search" onclick={clear}><span aria-hidden="true">{"×"}</span></button>
                        })}
                    </span>
                </div>
            </form>
        };
    }
    html! {
        <form {onsubmit} class="data-grid-search" role="search">
            <input type="search" aria-label="Search records" ref={field} {value} {oninput} {onkeydown}/>
            <button type="submit">{"Search"}</button>
        </form>
    }
}

#[derive(Properties, Clone, PartialEq)]
pub struct GridFiltersProps {
    pub columns: Rc<Vec<GridColumn>>,
    pub query: GridQuery,
    pub dispatch: Callback<Value>,
    #[prop_or_default]
    pub facets: BTreeMap<String, Vec<GridOption>>,
}

pub(super) fn ops(column: &GridColumn) -> Vec<GridOperator> {
    use GridOperator::*;
    let specified = &column.filter.as_ref().unwrap().operators;
    if !specified.is_empty() {
        return specified.clone();
    }
    match column.value_type {
        GridValueType::Text => vec![Contains, Eq, IsNull, IsNotNull],
        GridValueType::Enum => vec![In, Eq, IsNull, IsNotNull],
        GridValueType::Boolean => vec![Eq, IsNull, IsNotNull],
        _ => vec![Range, Eq, IsNull, IsNotNull],
    }
}
#[derive(Properties, Clone, PartialEq)]
struct FieldProps {
    column: GridColumn,
    dispatch: Callback<Value>,
    options: Vec<GridOption>,
}
#[function_component(FieldFilter)]
fn field_filter(props: &FieldProps) -> Html {
    let c = &props.column;
    let op_list = ops(c);
    let operator = use_state(|| op_list[0]);
    let value = use_state(String::new);
    let end = use_state(String::new);
    let values = use_state(Vec::<Value>::new);
    let is_enum = c.value_type == GridValueType::Enum;
    let onchange = {
        let operator = operator.clone();
        Callback::from(move |e: Event| {
            if let Ok(op) = serde_json::from_value(Value::String(
                e.target_unchecked_into::<HtmlSelectElement>().value(),
            )) {
                operator.set(op)
            }
        })
    };
    let input = |state: &UseStateHandle<String>, label: &str, kind: &str| {
        let state = state.clone();
        html! {<input aria-label={format!("{} {}", c.label,label)} type={kind.to_owned()} step="any"
        value={(*state).clone()} oninput={Callback::from(move |e:InputEvent|state.set(e.target_unchecked_into::<HtmlInputElement>().value()))}/>}
    };
    let control = c
        .filter
        .as_ref()
        .and_then(|spec| spec.control)
        .unwrap_or(c.value_type);
    let kind = match control {
        GridValueType::Number => "number",
        GridValueType::Date => "date",
        _ => "text",
    };
    let scalar = |text: &str| -> Option<Value> {
        match c.value_type {
            GridValueType::Number => text
                .parse::<f64>()
                .ok()
                .filter(|v| v.is_finite())
                .map(|v| json!(v)),
            GridValueType::Boolean => Some(json!(text == "true")),
            _ => Some(json!(text)),
        }
    };
    let mut rule = json!({"columnId":c.id,"operator":*operator});
    let mut valid = true;
    match *operator {
        GridOperator::In => {
            valid = !values.is_empty();
            rule["value"] = json!(*values);
        }
        GridOperator::Range => {
            let endpoint = |s: &str| {
                if s.is_empty() {
                    Some(Value::Null)
                } else {
                    scalar(s)
                }
            };
            match (endpoint(&value), endpoint(&end)) {
                (Some(a), Some(b)) => {
                    valid = !(a.is_null() && b.is_null());
                    rule["value"] = json!([a, b])
                }
                _ => valid = false,
            }
        }
        GridOperator::IsNull | GridOperator::IsNotNull => {}
        GridOperator::Eq if is_enum => {
            if let Some(option) = value
                .parse::<usize>()
                .ok()
                .and_then(|index| props.options.get(index))
            {
                rule["value"] = option.value.clone();
            } else {
                valid = false;
            }
        }
        _ => {
            if let Some(v) = scalar(&value) {
                rule["value"] = v
            } else {
                valid = false
            }
        }
    };
    let widgets = match *operator {
        GridOperator::IsNull | GridOperator::IsNotNull => Html::default(),
        GridOperator::Range => html! {<>{input(&value,"from",kind)}{input(&end,"through",kind)}</>},
        GridOperator::In => html! {<>{for props.options.iter().map(|option|{
            let item=option.value.clone(); let values=values.clone(); let checked=values.contains(&item);
            let onchange=Callback::from(move |e:Event| {let mut next=(*values).clone();next.retain(|v|v!=&item); if e.target_unchecked_into::<HtmlInputElement>().checked(){next.push(item.clone())} values.set(next)});
            html!{<label><input type="checkbox" {checked} {onchange}/>{option_label(option)}</label>}
        })}</>},
        _ if is_enum => {
            let selected = value.clone();
            let set = Callback::from(move |event: Event| {
                selected.set(event.target_unchecked_into::<HtmlSelectElement>().value());
            });
            html! {
                <select aria-label={format!("{} value", c.label)} onchange={set}>
                    <option value="" selected={value.is_empty()}>{"Choose an option"}</option>
                    {for props.options.iter().enumerate().map(|(index, option)| {
                        let index = index.to_string();
                        let selected = index == *value;
                        html! {<option {selected} value={index}>{option_label(option)}</option>}
                    })}
                </select>
            }
        }
        _ if c.value_type == GridValueType::Boolean => {
            let value = value.clone();
            html! {<select aria-label={format!("{} value",c.label)} value={if *value=="true"{"true"}else{"false"}} onchange={Callback::from(move |e:Event|value.set(e.target_unchecked_into::<HtmlSelectElement>().value()))}><option value="false">{"False"}</option><option value="true">{"True"}</option></select>}
        }
        _ => input(&value, "value", kind),
    };
    html! {<fieldset><legend>{&c.label}</legend><select aria-label={format!("{} operator",c.label)} {onchange}>
        {for op_list.iter().map(|op|{let name=json!(op).as_str().unwrap().to_string();html!{<option value={name.clone()} selected={op==&*operator}>{name}</option>}})}
    </select>{widgets}{button("Apply",json!({"type":"filter","rule":rule}),&props.dispatch,!valid)}</fieldset>}
}

pub(super) fn option_label(option: &GridOption) -> String {
    match option.count {
        Some(count) => format!("{} ({count})", option.label),
        None => option.label.clone(),
    }
}

#[function_component(GridFilters)]
pub fn grid_filters(props: &GridFiltersProps) -> Html {
    html! {
        <details class="data-grid-columns" onkeydown={Callback::from(dismiss_details)}>
            <summary>{"Filters"}</summary>
            {for props.columns.iter().filter_map(|column| {
                let filter = column.filter.as_ref()?;
                let options = if filter.source == Some(GridOptionSource::Static) {
                    &filter.options
                } else {
                    props.facets.get(&column.id).unwrap_or(&filter.options)
                };
                Some(html! {
                    <FieldFilter key={column.id.clone()} column={column.clone()}
                        dispatch={props.dispatch.clone()} options={options.clone()}/>
                })
            })}
        </details>
    }
}

#[function_component(GridChips)]
pub fn grid_chips(props: &GridFiltersProps) -> Html {
    let q = &props.query;
    let send = &props.dispatch;
    html! {<div class="data-grid-chips">
        {(!q.keyword.is_empty()).then(||button(format!("Remove search {}",q.keyword),json!({"type":"keyword","keyword":""}),send,false))}
        {for q.filters.iter().map(|r|button(format!("Remove {} {:?} {}",r.column_id,r.operator,r.value),json!({"type":"removeFilter","columnId":r.column_id,"operator":r.operator}),send,false))}
        {for q.sorting.iter().map(|r|button(format!("Remove sort {} {:?}",r.column_id,r.direction),json!({"type":"removeSort","columnId":r.column_id}),send,false))}
        {button("Clear filters",json!({"type":"clearFilters"}),send,q.filters.is_empty() && q.keyword.is_empty())}
        {button("Reset query",json!({"type":"reset","scope":"query"}),send,false)}
    </div>}
}

#[derive(Properties, Clone, PartialEq)]
pub struct GridColumnsProps {
    pub columns: Rc<Vec<GridColumn>>,
    pub view: GridView,
    pub dispatch: Callback<Value>,
}
#[function_component(GridColumns)]
pub fn grid_columns(props: &GridColumnsProps) -> Html {
    html! {
        <details class="data-grid-columns" onkeydown={Callback::from(dismiss_details)}>
            <summary>{"Columns"}</summary>
            <ColumnFields settings={props.clone()}/>
            {button("Reset columns", json!({"type":"reset","scope":"view"}), &props.dispatch, false)}
        </details>
    }
}

#[derive(Properties, PartialEq)]
struct ColumnFieldsProps {
    settings: GridColumnsProps,
    #[prop_or_default]
    in_grid: bool,
    #[prop_or_default]
    search_input: NodeRef,
}

#[function_component(ColumnFields)]
fn column_fields(props: &ColumnFieldsProps) -> Html {
    let settings = &props.settings;
    let term = use_state(String::new);
    let dragged = use_mut_ref(|| None::<String>);
    let oninput = {
        let term = term.clone();
        Callback::from(move |event: InputEvent| {
            term.set(event.target_unchecked_into::<HtmlInputElement>().value())
        })
    };
    let find = term.to_lowercase();
    let send = &settings.dispatch;
    let search_name = if props.in_grid {
        "Find columns"
    } else {
        "Find column"
    };
    html! {
        <>
            <input type="search" class={props.in_grid.then_some("input input-sm input-outlined")} aria-label={search_name}
                placeholder={props.in_grid.then_some("Find columns")} autofocus={props.in_grid}
                ref={props.search_input.clone()} value={(*term).clone()} {oninput}/>
            {props.in_grid.then(|| html! {
                <div class="data-grid-column-setting-headings" aria-hidden="true">
                    <span>{"Column"}</span><span>{"Width (px)"}</span><span>{"Pin"}</span><span>{"Order"}</span>
                </div>
            })}
            {for settings.view.columns.iter().enumerate().filter_map(|(index, view)| {
                let column = settings.columns.iter().find(|spec| spec.id == view.id && spec.label.to_lowercase().contains(&find))?;
                let id = &column.id;
                let movable = column.movable != Some(false);
                let movable_neighbor = |neighbor: Option<&GridColumnView>| neighbor.and_then(|item| {
                    settings.columns.iter().find(|spec| spec.id == item.id)
                }).is_some_and(|spec| spec.movable != Some(false));
                let can_move_up = movable && index.checked_sub(1).is_some_and(|i| movable_neighbor(settings.view.columns.get(i)));
                let can_move_down = movable && movable_neighbor(settings.view.columns.get(index + 1));
                let resize = {
                    let id = id.clone();
                    let send = send.clone();
                    Callback::from(move |event: Event| {
                        let width = event.target_unchecked_into::<HtmlInputElement>().value_as_number();
                        if width.is_finite() {
                            send.emit(json!({"type":"width","columnId":id,"width":width}));
                        }
                    })
                };
                let pin = {
                    let id = id.clone();
                    send.reform(move |event: Event| {
                        let side = event.target_unchecked_into::<HtmlSelectElement>().value();
                        json!({"type":"pin","columnId":id,"pin":(!side.is_empty()).then_some(side)})
                    })
                };
                let visibility = {
                    let id = id.clone();
                    send.reform(move |event: Event| {
                        let checkbox: HtmlInputElement = event.target_unchecked_into();
                        json!({"type":"visibility","columnId":id,"hidden":!checkbox.checked()})
                    })
                };
                let ondragstart = {
                    let dragged = dragged.clone();
                    let id = id.clone();
                    Callback::from(move |event: DragEvent| {
                        if movable {
                            if let Some(transfer) = event.data_transfer() {
                                let _ = transfer.set_data("application/x-duskmoon-grid-column", &id);
                                transfer.set_effect_allowed("move");
                            }
                            dragged.replace(Some(id.clone()));
                        }
                    })
                };
                let ondragend = {
                    let dragged = dragged.clone();
                    Callback::from(move |_| { dragged.replace(None); })
                };
                let ondragover = {
                    let dragged = dragged.clone();
                    Callback::from(move |event: DragEvent| {
                        if movable && dragged.borrow().is_some() {
                            event.prevent_default();
                        }
                    })
                };
                let ondrop = {
                    let dragged = dragged.clone();
                    let target = id.clone();
                    let send = send.clone();
                    Callback::from(move |event: DragEvent| {
                        if movable {
                            if let Some(source) = dragged.take() {
                                event.prevent_default();
                                send.emit(json!({"type":"moveTo","columnId":source,"targetId":target}));
                            }
                        }
                    })
                };
                let visibility_input = html! {
                    <input class={props.in_grid.then_some("checkbox checkbox-sm")} type="checkbox" checked={!view.hidden}
                        onchange={visibility} disabled={column.hideable == Some(false)}/>
                };
                let width_label = if props.in_grid {format!("Width of {}", column.label)} else {format!("{} width", column.label)};
                let width_input = html! {
                    <input class={props.in_grid.then_some("input input-sm input-outlined")} type="number" aria-label={width_label}
                        min={column.min_width.unwrap_or(1.).to_string()} max={column.max_width.map(|v| v.to_string())}
                        value={view.width.to_string()} onchange={resize} disabled={column.resizable == Some(false)}/>
                };
                let pin_select = html! {
                        <Select aria_label={format!("Pin {}", column.label)}
                            class={classes!(props.in_grid.then_some("select-sm"), props.in_grid.then_some("select-outlined"))}
                            disabled={props.in_grid && column.pin_options.as_ref().is_some_and(|options| options.len() <= 1)}
                            value={Some(AttrValue::from(match view.pin {
                                Some(GridPin::Left) => "left",
                                Some(GridPin::Right) => "right",
                                None => "",
                            }))} onchange={pin}>
                            {for [None, Some(GridPin::Left), Some(GridPin::Right)].into_iter().filter(|pin| {
                                column.pin_options.as_ref().is_none_or(|options| options.contains(pin))
                            }).map(|pin| {
                                let (value, label) = match pin {
                                    Some(GridPin::Left) => ("left", "Left"),
                                    Some(GridPin::Right) => ("right", "Right"),
                                    None => ("", "Unpinned"),
                                };
                                html! { <option value={value}>{label}</option> }
                            })}
                        </Select>
                };
                let earlier = json!({"type":"move","columnId":id,"offset":-1});
                let later = json!({"type":"move","columnId":id,"offset":1});
                Some(if props.in_grid {
                    html! {
                        <div key={id.clone()} class="data-grid-column-setting" data-column-setting-id={id.clone()}
                            {ondragover} {ondrop}>
                            <div class="data-grid-column-setting-name">
                                {movable.then(|| html! {
                                    <span draggable="true" aria-hidden="true" title={format!("Drag to move {}", column.label)}
                                        style="cursor:grab" {ondragstart} {ondragend}>{"↕"}</span>
                                })}
                                <label class="data-grid-column-setting-visibility">
                                    {visibility_input}{&column.label}
                                </label>
                            </div>
                            <label class="data-grid-column-setting-width"><span>{"Width (px)"}</span>{width_input}</label>
                            <label class="data-grid-column-setting-pin"><span>{"Pin"}</span>{pin_select}</label>
                            <div class="data-grid-column-setting-move" role="group" aria-label={format!("Move {}", column.label)}>
                                <button type="button" class="btn btn-text btn-sm" disabled={!can_move_up}
                                    aria-label={format!("Move {} earlier", column.label)}
                                    onclick={send.reform(move |_| earlier.clone())}>{"↑"}</button>
                                <button type="button" class="btn btn-text btn-sm" disabled={!can_move_down}
                                    aria-label={format!("Move {} later", column.label)}
                                    onclick={send.reform(move |_| later.clone())}>{"↓"}</button>
                            </div>
                        </div>
                    }
                } else {
                    html! {
                        <fieldset key={id.clone()} draggable={movable.to_string()} {ondragstart} {ondragend} {ondragover} {ondrop}>
                            <legend>{&column.label}</legend>
                            <label>{visibility_input}{"Visible"}</label>
                            {button("Move up", earlier, send, !can_move_up)}
                            {button("Move down", later, send, !can_move_down)}
                            {width_input}{pin_select}
                        </fieldset>
                    }
                })
            })}
        </>
    }
}

#[derive(Properties, PartialEq)]
pub(super) struct GridSettingsProps {
    pub id: AttrValue,
    pub settings: GridColumnsProps,
    pub multi_sort: bool,
    pub on_multi_sort: Callback<bool>,
    pub on_reset: Callback<()>,
}

fn focus_without_scroll(reference: &NodeRef) {
    if let Some(element) = reference.cast::<HtmlElement>() {
        let options = FocusOptions::new();
        options.set_prevent_scroll(true);
        let _ = element.focus_with_options(&options);
    }
}

#[function_component(GridSettings)]
pub(super) fn grid_settings(props: &GridSettingsProps) -> Html {
    let dialog = use_node_ref();
    let trigger = use_node_ref();
    let search = use_node_ref();
    let open = use_state_eq(|| false);
    let onclick = {
        let dialog = dialog.clone();
        let search = search.clone();
        let open = open.clone();
        Callback::from(move |_: MouseEvent| {
            if let Some(dialog) = dialog.cast::<HtmlDialogElement>() {
                if !dialog.open() && dialog.show_modal().is_ok() {
                    open.set(true);
                    focus_without_scroll(&search);
                }
            }
        })
    };
    let close = {
        let dialog = dialog.clone();
        Callback::from(move |()| {
            if let Some(dialog) = dialog.cast::<HtmlDialogElement>() {
                dialog.close();
            }
        })
    };
    let onkeydown = {
        let close = close.clone();
        Callback::from(move |event: KeyboardEvent| {
            if event.key() == "Escape" && !event.is_composing() {
                event.prevent_default();
                event.stop_propagation();
                close.emit(());
            }
        })
    };
    let onclose = {
        let dialog = dialog.clone();
        let trigger = trigger.clone();
        let open = open.clone();
        Callback::from(move |_: Event| {
            if !dialog
                .cast::<HtmlDialogElement>()
                .is_some_and(|dialog| dialog.open())
            {
                open.set(false);
                focus_without_scroll(&trigger);
            }
        })
    };
    let send = &props.settings.dispatch;
    let view = &props.settings.view;
    let change_density = send.reform(|event: Event| {
        json!({"type":"density","density":event.target_unchecked_into::<HtmlSelectElement>().value()})
    });
    let change_size = send.reform(|event: Event| {
        let value = event.target_unchecked_into::<HtmlSelectElement>().value();
        json!({"type":"fontSize","fontSize":value.parse::<f64>().unwrap_or(14.)})
    });
    let density_value = match view.density {
        GridDensity::Compact => "compact",
        GridDensity::Default => "default",
        GridDensity::Comfortable => "comfortable",
    };
    let mut sizes = vec![12., 13., 14., view.font_size];
    sizes.sort_by(f64::total_cmp);
    sizes.dedup();
    let has_multi_sort = props
        .settings
        .columns
        .iter()
        .filter(|column| {
            column.sort.as_ref().is_some_and(|sort| {
                sort.directions
                    .as_ref()
                    .is_none_or(|directions| !directions.is_empty())
            })
        })
        .take(2)
        .count()
        == 2;
    let change_multi_sort = props
        .on_multi_sort
        .reform(|event: Event| event.target_unchecked_into::<HtmlInputElement>().checked());
    let title = format!("{}-title", props.id);
    html! {
        <div class="data-grid-toolbar-settings">
            <button ref={trigger} type="button" class="btn btn-outline btn-square btn-sm data-grid-settings-trigger"
                aria-label="Grid settings" aria-haspopup="dialog" aria-expanded={open.to_string()}
                aria-controls={props.id.clone()} title="Grid settings" {onclick}>
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M9.5 3.5h5l.6 2.6 1.5.9 2.6-.8 2.5 4.3-2 1.8v1.5l2 1.8-2.5 4.3-2.6-.8-1.5.9-.6 2.5h-5l-.6-2.5-1.5-.9-2.6.8-2.5-4.3 2-1.8v-1.5l-2-1.8 2.5-4.3 2.6.8 1.5-.9z"/>
                    <circle cx="12" cy="13" r="3"/>
                </svg>
            </button>
            <dialog ref={dialog} id={props.id.clone()} class="modal data-grid-settings-dialog"
                aria-labelledby={title.clone()} {onkeydown} {onclose}>
                <div class="modal-box data-grid-settings-box">
                    <header class="modal-header"><h2 class="modal-title" id={title}>{"Grid settings"}</h2></header>
                    <div class="modal-body">
                        <section class="data-grid-settings-section" aria-label="Display">
                            <h3>{"Display"}</h3>
                            <div class="data-grid-settings-display">
                                <label class="data-grid-field">
                                    <span>{"Density"}</span>
                                    <Select class={classes!("select-sm", "select-outlined")} aria_label="Density"
                                        value={Some(AttrValue::from(density_value))} onchange={change_density}>
                                        <option value="compact">{"Compact"}</option>
                                        <option value="default">{"Default"}</option>
                                        <option value="comfortable">{"Comfortable"}</option>
                                    </Select>
                                </label>
                                <label class="data-grid-field">
                                    <span>{"Font size"}</span>
                                    <Select class={classes!("select-sm", "select-outlined")} aria_label="Font size"
                                        value={Some(AttrValue::from(view.font_size.to_string()))} onchange={change_size}>
                                        {for sizes.into_iter().map(|value| html! {
                                            <option value={value.to_string()}>{format!("{value} px")}</option>
                                        })}
                                    </Select>
                                </label>
                                {has_multi_sort.then(|| html! {
                                    <label class="data-grid-multi-sort">
                                        <input class="checkbox checkbox-sm" type="checkbox" checked={props.multi_sort} onchange={change_multi_sort}/>
                                        {"Multi-column sorting"}
                                    </label>
                                })}
                            </div>
                        </section>
                        <section class="data-grid-settings-section data-grid-settings-columns" aria-label="Columns">
                            <h3>{"Columns"}</h3>
                            <div class="data-grid-columns">
                                <ColumnFields in_grid={true} settings={props.settings.clone()} search_input={search}/>
                            </div>
                        </section>
                    </div>
                    <footer class="modal-footer">
                        <div class="data-grid-settings-actions">
                            <button type="button" class="btn btn-outline btn-sm" onclick={props.on_reset.reform(|_| ())}>{"Reset view"}</button>
                            <button type="button" class="btn btn-primary btn-sm" onclick={close.reform(|_| ())}>{"Done"}</button>
                        </div>
                    </footer>
                </div>
            </dialog>
        </div>
    }
}
