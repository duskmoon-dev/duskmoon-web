use super::controls::{ops, option_label, GridSearch, GridSearchMode};
use super::types::*;
use serde_json::{json, Value};
use std::{collections::BTreeMap, rc::Rc};
use wasm_bindgen::JsCast;
use web_sys::{HtmlElement, HtmlInputElement, HtmlSelectElement};
use yew::prelude::*;
use yew_hooks::{use_event, use_timeout};

#[derive(Properties, Clone, PartialEq)]
pub(super) struct SearchProps {
    pub columns: Rc<Vec<GridColumn>>,
    pub query: GridQuery,
    pub facets: BTreeMap<String, Vec<GridOption>>,
    pub dispatch: Callback<Value>,
    pub id: AttrValue,
    #[prop_or_default]
    pub mode: GridSearchMode,
}

fn text(value: &Value) -> String {
    match value {
        Value::Null => String::new(),
        Value::String(s) => s.clone(),
        v => v.to_string(),
    }
}

fn label(op: GridOperator) -> &'static str {
    match op {
        GridOperator::Contains => "Contains",
        GridOperator::Eq => "Equals",
        GridOperator::In => "Any of",
        GridOperator::Range => "Range",
        GridOperator::IsNull => "Is empty",
        GridOperator::IsNotNull => "Is not empty",
    }
}

fn describe_filter(
    rule: &GridFilter,
    column: Option<&GridColumn>,
    facets: &[GridOption],
) -> String {
    let column_label = column.map_or(rule.column_id.as_str(), |c| c.label.as_str());
    let spec = column.and_then(|c| c.filter.as_ref());
    let format_value = |value: &Value| {
        facets
            .iter()
            .chain(spec.into_iter().flat_map(|f| &f.options))
            .find(|option| option.value == *value)
            .map_or_else(|| text(value), |option| option.label.clone())
    };
    let value = match rule.operator {
        GridOperator::Range => {
            let low = format_value(&rule.value[0]);
            let high = format_value(&rule.value[1]);
            match (low.is_empty(), high.is_empty()) {
                (false, false) => format!("{low} – {high}"),
                (true, false) => format!("≤ {high}"),
                (false, true) => format!("≥ {low}"),
                _ => String::new(),
            }
        }
        GridOperator::In => rule
            .value
            .as_array()
            .map(|values| {
                values
                    .iter()
                    .map(format_value)
                    .collect::<Vec<_>>()
                    .join(", ")
            })
            .unwrap_or_default(),
        GridOperator::IsNull | GridOperator::IsNotNull => String::new(),
        _ => format_value(&rule.value),
    };
    format!("{} {} {}", column_label, label(rule.operator), value)
        .trim_end()
        .to_owned()
}

#[derive(Clone, PartialEq)]
struct Condition {
    column: String,
    operator: GridOperator,
    enabled: bool,
    explicit: bool,
    first: String,
    last: String,
    choices: Vec<Value>,
    applied: Option<GridFilter>,
}

impl Condition {
    fn new(column: &GridColumn, applied: Option<&GridFilter>) -> Self {
        let available = ops(column);
        let preferred = match column.value_type {
            GridValueType::Text => GridOperator::Contains,
            GridValueType::Boolean | GridValueType::Enum => GridOperator::Eq,
            _ => GridOperator::Range,
        };
        let operator = applied.map(|f| f.operator).unwrap_or_else(|| {
            if available.contains(&preferred) {
                preferred
            } else {
                available[0]
            }
        });
        let value = applied.map_or(&Value::Null, |f| &f.value);
        let mut state = Self {
            column: column.id.clone(),
            operator,
            enabled: applied.is_some()
                || !matches!(operator, GridOperator::IsNull | GridOperator::IsNotNull),
            explicit: applied.is_some(),
            first: String::new(),
            last: String::new(),
            choices: vec![],
            applied: applied.cloned(),
        };
        match operator {
            GridOperator::Range => {
                state.first = text(&value[0]);
                state.last = text(&value[1]);
            }
            GridOperator::In => state.choices = value.as_array().cloned().unwrap_or_default(),
            GridOperator::Eq if column.value_type == GridValueType::Enum => {
                if applied.is_some() {
                    state.choices.push(value.clone());
                }
            }
            _ => state.first = text(value),
        }
        state
    }

    fn filter(&self, column: &GridColumn) -> Result<Option<GridFilter>, String> {
        if !self.enabled {
            return Ok(None);
        }
        if let Some(applied) = &self.applied {
            return Ok(Some(applied.clone()));
        }
        let scalar = |s: &str| -> Result<Value, String> {
            if s.is_empty() {
                return Ok(Value::Null);
            }
            match column.value_type {
                GridValueType::Number => s
                    .parse::<f64>()
                    .ok()
                    .filter(|n| n.is_finite())
                    .map(|n| json!(n))
                    .ok_or_else(|| format!("Enter a valid number for {}.", column.label)),
                GridValueType::Boolean => Ok(json!(s == "true")),
                _ => Ok(json!(s)),
            }
        };
        let value = match self.operator {
            GridOperator::Range => {
                if self.first.is_empty() && self.last.is_empty() {
                    return Ok(None);
                }
                let lo = scalar(&self.first)?;
                let hi = scalar(&self.last)?;
                if lo.as_f64().zip(hi.as_f64()).is_some_and(|(a, b)| a > b)
                    || lo.as_str().zip(hi.as_str()).is_some_and(|(a, b)| a > b)
                {
                    return Err(format!("Check the range for {}.", column.label));
                }
                json!([lo, hi])
            }
            GridOperator::In => {
                if self.choices.is_empty() {
                    return Ok(None);
                }
                json!(self.choices)
            }
            GridOperator::IsNull | GridOperator::IsNotNull => Value::Null,
            GridOperator::Eq if column.value_type == GridValueType::Enum => {
                let Some(choice) = self.choices.first() else {
                    return Ok(None);
                };
                choice.clone()
            }
            GridOperator::Eq | GridOperator::Contains
                if column.value_type == GridValueType::Text && self.explicit =>
            {
                Value::String(self.first.clone())
            }
            _ => {
                if self.first.is_empty() {
                    return Ok(None);
                }
                scalar(&self.first)?
            }
        };
        Ok(Some(GridFilter {
            column_id: column.id.clone(),
            operator: self.operator,
            value,
        }))
    }
}

#[derive(Properties, Clone, PartialEq)]
struct RuleProps {
    condition: Condition,
    column: GridColumn,
    options: Vec<GridOption>,
    change: Callback<Condition>,
    available: Vec<GridOperator>,
    caption: String,
    remove: Option<Callback<MouseEvent>>,
}

#[function_component(RuleEditor)]
fn rule_editor(p: &RuleProps) -> Html {
    let current = &p.condition;
    let column = &p.column;
    let allowed = &p.available;
    let change_op = {
        let change = p.change.clone();
        let column = column.clone();
        Callback::from(move |e: Event| {
            let s = e.target_unchecked_into::<HtmlSelectElement>().value();
            let mut next = Condition::new(&column, None);
            let op = serde_json::from_value(Value::String(s)).ok();
            next.enabled = op.is_some();
            next.explicit = op.is_some();
            if let Some(op) = op {
                next.operator = op;
            }
            change.emit(next);
        })
    };
    let input = |last: bool, suffix: &str| {
        let mut next = current.clone();
        next.applied = None;
        let change = p.change.clone();
        let oninput = Callback::from(move |event: InputEvent| {
            let mut next = next.clone();
            let value = event.target_unchecked_into::<HtmlInputElement>().value();
            if last {
                next.last = value;
            } else {
                next.first = value;
            }
            change.emit(next);
        });
        let kind = match column
            .filter
            .as_ref()
            .and_then(|f| f.control)
            .unwrap_or(column.value_type)
        {
            GridValueType::Date => "date",
            GridValueType::Number => "number",
            _ => "text",
        };
        let placeholder = match suffix {
            "from" => "From",
            "through" => "To",
            _ => "",
        };
        html! {<label class="data-grid-filter-value"><span>{suffix.to_owned()}</span><input class="input input-sm" type={kind} step="any" {placeholder} aria-label={format!("{} {suffix}",p.caption)} value={if last{current.last.clone()}else{current.first.clone()}} {oninput}/></label>}
    };
    let mut options = p.options.clone();
    for selected in &current.choices {
        if !options.iter().any(|o| o.value == *selected) {
            options.push(GridOption {
                label: text(selected),
                value: selected.clone(),
                count: None,
            });
        }
    }
    let widget = match current.operator {
        GridOperator::IsNull | GridOperator::IsNotNull => Html::default(),
        GridOperator::Range => html! {<>{input(false,"from")}{input(true,"through")}</>},
        GridOperator::In => html! {<>{for options.iter().map(|o|{
            let v=o.value.clone();let change=p.change.clone();let next=current.clone();let checked=next.choices.contains(&v);
            html!{<label><input type="checkbox" class="checkbox checkbox-sm" {checked} onchange={Callback::from(move|e:Event|{
                let mut next=next.clone();next.applied=None;next.choices.retain(|item|item!=&v);
                if e.target_unchecked_into::<HtmlInputElement>().checked(){next.choices.push(v.clone());}change.emit(next);
            })}/>{option_label(o)}</label>}
        })}</>},
        GridOperator::Eq
            if matches!(
                column.value_type,
                GridValueType::Boolean | GridValueType::Enum
            ) =>
        {
            let is_bool = column.value_type == GridValueType::Boolean;
            if is_bool {
                options = [("True", true), ("False", false)]
                    .into_iter()
                    .map(|(name, v)| GridOption {
                        label: name.into(),
                        value: json!(v),
                        count: None,
                    })
                    .collect();
            }
            let selected = if is_bool {
                options.iter().position(|o| text(&o.value) == current.first)
            } else {
                options
                    .iter()
                    .position(|o| Some(&o.value) == current.choices.first())
            };
            let value = selected.map(|i| i.to_string()).unwrap_or_default();
            let change = p.change.clone();
            let next = current.clone();
            let choices = options.clone();
            html! {<label class="data-grid-filter-value"><select class="select select-sm select-outlined" aria-label={format!("{} value",p.caption)} value={value.clone()} onchange={Callback::from(move |e:Event|{
                let choice=e.target_unchecked_into::<HtmlSelectElement>().value().parse::<usize>().ok().and_then(|i|choices.get(i));
                let mut next=next.clone();next.applied=None;next.first=choice.map(|v|text(&v.value)).unwrap_or_default();
                next.choices=choice.map(|v|vec![v.value.clone()]).unwrap_or_default();change.emit(next);
            })}><option value="" selected={selected.is_none()}>{"Any"}</option>
                {for options.iter().enumerate().map(|(i,o)|html!{<option value={i.to_string()} selected={selected==Some(i)}>{option_label(o)}</option>})}
            </select></label>}
        }
        _ => input(false, "value"),
    };
    html! {<div class="data-grid-advanced-search-condition">
        <select class="select select-sm select-outlined" aria-label={format!("{} operator",p.caption)} onchange={change_op}>
          <option value="" selected={!current.enabled}>{"Any"}</option>
          {for allowed.iter().map(|op|html!{<option selected={current.enabled && *op==current.operator} value={text(&json!(op))}>{label(*op)}</option>})}
        </select>
        {current.enabled.then_some(widget)}
        {p.remove.as_ref().map(|remove|html!{<button type="button" class="btn btn-sm btn-square btn-ghost" aria-label={format!("Remove {} condition",p.caption)} onclick={remove}>{"×"}</button>})}
    </div>}
}

fn focus(reference: &NodeRef) {
    if let Some(el) = reference.cast::<HtmlElement>() {
        let options = web_sys::FocusOptions::new();
        options.set_prevent_scroll(true);
        let _ = el.focus_with_options(&options);
    }
}

#[function_component(GridAdvancedSearch)]
pub(super) fn grid_advanced_search(p: &SearchProps) -> Html {
    let surface = use_node_ref();
    let trigger = use_node_ref();
    let keyword_input = use_node_ref();
    let open = use_state(|| false);
    let quick = use_state(|| p.query.keyword.clone());
    let keyword = use_state(String::new);
    let conditions = use_state(Vec::<Condition>::new);
    let error = use_state(String::new);
    let draft_facets = use_state(BTreeMap::<String, Vec<GridOption>>::new);
    let submitted = use_mut_ref(|| false);
    {
        let quick = quick.clone();
        use_effect_with(p.query.keyword.clone(), move |k| quick.set(k.clone()));
    }
    {
        let open = open.clone();
        let surface = surface.clone();
        let quick = quick.clone();
        let accepted = p.query.keyword.clone();
        let submitted = submitted.clone();
        use_event(surface.clone(), "beforetoggle", move |_: Event| {
            let opening = !surface
                .cast::<HtmlElement>()
                .is_some_and(|element| element.matches(":popover-open").unwrap_or(false));
            open.set(opening);
            // Restore before the panel closes. A queued toggle event can arrive
            // after the user has already focused and typed into quick search.
            if !opening && !*submitted.borrow() {
                quick.set(accepted.clone());
            }
        });
    }
    {
        let surface = surface.clone();
        let keyword_input = keyword_input.clone();
        use_event(surface.clone(), "toggle", move |_: Event| {
            let visible = surface
                .cast::<HtmlElement>()
                .is_some_and(|e| e.matches(":popover-open").unwrap_or(false));
            if visible {
                focus(&keyword_input);
            }
        });
    }
    let close = {
        let surface = surface.clone();
        let trigger = trigger.clone();
        Callback::from(move |()| {
            if let Some(el) = surface.cast::<HtmlElement>() {
                let _ = el.hide_popover();
            }
            focus(&trigger);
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
    let show = {
        let conditions = conditions.clone();
        let columns = p.columns.clone();
        let filters = p.query.filters.clone();
        let keyword = keyword.clone();
        let quick = quick.clone();
        let error = error.clone();
        let draft_facets = draft_facets.clone();
        let facets = p.facets.clone();
        let open = open.clone();
        let submitted = submitted.clone();
        Callback::from(move |_| {
            if *open {
                return;
            }
            *submitted.borrow_mut() = false;
            let mut draft = Vec::new();
            for c in columns.iter().filter(|c| c.filter.is_some()) {
                let mut rules = filters.iter().filter(|r| r.column_id == c.id).peekable();
                if rules.peek().is_none() {
                    draft.push(Condition::new(c, None));
                } else {
                    draft.extend(rules.map(|r| Condition::new(c, Some(r))));
                }
            }
            conditions.set(draft);
            keyword.set((*quick).clone());
            error.set(String::new());
            draft_facets.set(facets.clone());
            open.set(true);
        })
    };
    let submit = {
        let conditions = conditions.clone();
        let columns = p.columns.clone();
        let applied_filters = p.query.filters.clone();
        let keyword = keyword.clone();
        let dispatch = p.dispatch.clone();
        let error = error.clone();
        let close = close.clone();
        let quick = quick.clone();
        Callback::from(move |e: SubmitEvent| {
            e.prevent_default();
            let mut filters: Vec<_> = applied_filters
                .iter()
                .filter(|r| {
                    !columns
                        .iter()
                        .any(|c| c.id == r.column_id && c.filter.is_some())
                })
                .cloned()
                .collect();
            for d in conditions.iter() {
                let Some(c) = columns.iter().find(|c| c.id == d.column) else {
                    continue;
                };
                match d.filter(c) {
                    Ok(Some(f)) => filters.push(f),
                    Ok(None) => {}
                    Err(message) => {
                        error.set(message);
                        return;
                    }
                }
            }
            // Filter order is part of the public query key. Opening the editor
            // must preserve previously applied rules, including hidden fields.
            filters.sort_by_key(|f| {
                applied_filters
                    .iter()
                    .position(|prior| {
                        prior.column_id == f.column_id && prior.operator == f.operator
                    })
                    .unwrap_or(usize::MAX)
            });
            *submitted.borrow_mut() = true;
            dispatch.emit(json!({"type":"search","keyword":keyword.trim(),"filters":filters}));
            quick.set(keyword.trim().to_owned());
            close.emit(());
        })
    };
    let searchable = p.columns.iter().any(|c| c.searchable);
    let filterable = p.columns.iter().any(|c| c.filter.is_some());
    if !searchable && !filterable {
        return Html::default();
    }
    let id = format!("{}-advanced", p.id);
    let anchor = format!("--{}", id);
    let send_keyword = {
        let dispatch = p.dispatch.clone();
        Callback::from(move |s: String| dispatch.emit(json!({"type":"keyword","keyword":s})))
    };
    html! {<div class="popover-wrapper data-grid-search-box" style={format!("anchor-name:{anchor}")}>
        {searchable.then(||html!{<GridSearch integrated={true} keyword={p.query.keyword.clone()} draft={Some((*quick).clone())} on_draft={quick.setter()} mode={p.mode} suspended={*open} on_submit={send_keyword}/>})}
        {filterable.then(||html!{<>
        <button type="button" class="btn btn-sm btn-square data-grid-advanced-search-trigger" ref={trigger.clone()} aria-label="Advanced search" title="Advanced search" aria-haspopup="dialog" aria-expanded={open.to_string()} popovertarget={id.clone()} onclick={show}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h9m5 0h4M3 12h2m5 0h11M3 18h10m5 0h3M14 3v6M7 9v6m8 0v6"/></svg>
        </button>
        <div ref={surface} id={id} popover="auto" class="popover popover-bottom data-grid-advanced-search-popover" style={format!("position-anchor:{anchor}")}>
        <form role="dialog" aria-label="Advanced search" class="data-grid-advanced-search" onsubmit={submit} {onkeydown}>
          <strong class="popover-title">{"Advanced search"}</strong>
          <div class="data-grid-advanced-search-fields">
          {searchable.then(||html!{<label class="data-grid-advanced-search-keyword"><span>{"Keywords"}</span><input class="input input-sm" type="search" ref={keyword_input} value={(*keyword).clone()} oninput={{let keyword=keyword.clone();Callback::from(move |e:InputEvent|keyword.set(e.target_unchecked_into::<HtmlInputElement>().value()))}}/></label>})}
          {for p.columns.iter().filter_map(|column|{
            let spec = column.filter.as_ref()?;
            let options = if spec.source == Some(GridOptionSource::Static) { &spec.options }
                else { draft_facets.get(&column.id).unwrap_or(&spec.options) };
            let lines: Vec<_> = conditions.iter().enumerate().filter(|(_,d)| d.column == column.id).collect();
            let operators = ops(column);
            let unused: Vec<_> = operators.iter().copied().filter(|op| !lines.iter().any(|(_,d)| d.enabled && d.operator == *op)).collect();
            let add = unused.first().filter(|_| lines.iter().all(|(_, d)| matches!(d.filter(column), Ok(Some(_))))).map(|op| {
                let mut blank = Condition::new(column, None);
                blank.operator = *op;
                blank.enabled = false;
                let state = conditions.clone();
                let onclick = Callback::from(move |_| {
                    let mut next = (*state).clone();
                    next.push(blank.clone());
                    state.set(next);
                });
                html! {<button type="button" class="btn btn-xs btn-square btn-text data-grid-advanced-search-add-condition" aria-label={format!("Add {} condition",column.label)} title={format!("Add {} condition",column.label)} {onclick}><span aria-hidden="true">{"+"}</span></button>}
            });
            Some(html!{<div class="data-grid-advanced-search-field" role="group" aria-label={column.label.clone()}>
              <span class="data-grid-advanced-search-label">{&column.label}</span>
              <div class="data-grid-advanced-search-field-controls">
              {for lines.iter().enumerate().map(|(idx,(i,d))|{
                let index = *i;
                let caption = if idx == 0 {column.label.clone()} else {format!("{} condition {}",column.label,idx+1)};
                let available = operators.iter().copied().filter(|op| unused.contains(op) || (d.enabled && *op == d.operator)).collect::<Vec<_>>();
                let state = conditions.clone();
                let change = Callback::from(move|condition|{let mut next=(*state).clone();next[index]=condition; state.set(next);});
                let remove = (lines.len() > 1).then(||{
                    let state = conditions.clone();
                    Callback::from(move |_| { let mut next=(*state).clone(); next.remove(index); state.set(next); })
                });
                html!{<RuleEditor column={column.clone()} condition={(*d).clone()} options={options.clone()} {available} {caption} {change} {remove}/>}
              })}
              {add}
              </div></div>})
          })}
          </div>
          {(!error.is_empty()).then(||html!{<p role="alert">{&*error}</p>})}
          <div class="data-grid-advanced-search-actions"><button type="button" class="btn btn-sm btn-text" onclick={close.reform(|_|())}>{"Cancel"}</button><button type="submit" class="btn btn-sm btn-primary">{"Search"}</button></div>
        </form></div></>})}
    </div>}
}

#[function_component(GridQueryDetails)]
pub(super) fn grid_query_details(p: &SearchProps) -> Html {
    let surface = use_node_ref();
    let trigger = use_node_ref();
    let pinned = use_mut_ref(|| false);
    let open = use_state(|| false);
    {
        let surface = surface.clone();
        let open = open.clone();
        let pinned = pinned.clone();
        use_event(surface.clone(), "toggle", move |_: Event| {
            let visible = surface
                .cast::<HtmlElement>()
                .is_some_and(|e| e.matches(":popover-open").unwrap_or(false));
            open.set(visible);
            if !visible {
                *pinned.borrow_mut() = false;
            }
        });
    }
    let name = |id: &str| {
        p.columns
            .iter()
            .find(|c| c.id == id)
            .map_or(id.to_owned(), |c| c.label.clone())
    };
    let chip = |description: String, accessible: String, action: Value| {
        let dispatch = p.dispatch.clone();
        html! {<button type="button" class="btn btn-tonal btn-sm" aria-label={accessible} onclick={Callback::from(move |_|dispatch.emit(action.clone()))}>{description}{" ×"}</button>}
    };
    let id = format!("{}-query-details", p.id);
    let anchor = format!("--{}", id);
    let q = &p.query;
    let active = !q.keyword.is_empty() || !q.filters.is_empty() || !q.sorting.is_empty();
    let onclick = {
        let surface = surface.clone();
        let pinned = pinned.clone();
        Callback::from(move |e: MouseEvent| {
            e.prevent_default();
            if let Some(el) = surface.cast::<HtmlElement>() {
                if *pinned.borrow() {
                    let _ = el.hide_popover();
                } else {
                    let _ = el.show_popover();
                    focus(&surface);
                }
                let next = !*pinned.borrow();
                *pinned.borrow_mut() = next;
            }
        })
    };
    let hide_later = {
        let surface = surface.clone();
        let pinned = pinned.clone();
        use_timeout(
            move || {
                if !*pinned.borrow() {
                    if let Some(el) = surface.cast::<HtmlElement>() {
                        let _ = el.hide_popover();
                    }
                }
            },
            180,
        )
    };
    let onenter = {
        let hide_later = hide_later.clone();
        let surface = surface.clone();
        Callback::from(move |e: PointerEvent| {
            hide_later.cancel();
            if e.pointer_type() == "mouse" {
                if let Some(el) = surface.cast::<HtmlElement>() {
                    let _ = el.show_popover();
                }
            }
        })
    };
    let onleave = {
        let pinned = pinned.clone();
        Callback::from(move |e: PointerEvent| {
            if *pinned.borrow() {
                return;
            }
            let Some(wrapper) = e
                .current_target()
                .and_then(|t| t.dyn_into::<web_sys::Element>().ok())
            else {
                return;
            };
            let inside = e
                .related_target()
                .and_then(|t| t.dyn_into::<web_sys::Node>().ok())
                .is_some_and(|n| wrapper.contains(Some(&n)));
            if !inside {
                hide_later.reset();
            }
        })
    };
    html! {<div class="popover-wrapper" onpointerleave={onleave}>
        <button type="button" ref={trigger} class={classes!("btn","btn-sm","btn-square","data-grid-query-trigger",if active{"btn-tonal"}else{"btn-outlined"})} style={format!("anchor-name:{anchor}")} aria-label="Query details" title="Query details" aria-haspopup="dialog" aria-expanded={open.to_string()} popovertarget={id.clone()} {onclick} onpointerenter={onenter.clone()}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/></svg>
        </button>
        <section ref={surface} {id} onpointerenter={onenter} tabindex="-1" role="dialog" aria-label="Query details" popover="auto" class="popover popover-bottom data-grid-query-popover" style={format!("position-anchor:{anchor}")}>
          <div class="data-grid-query-details"><strong>{"Query details"}</strong>
          {(!active).then(||html!{<p>{"No active search, filters or sorting."}</p>})}
          {(!q.keyword.is_empty()).then(||chip(q.keyword.clone(),"Remove search".into(),json!({"type":"keyword","keyword":""})))}
          {for q.filters.iter().map(|rule|{
              let column = p.columns.iter().find(|c| c.id == rule.column_id);
              let facets = p.facets.get(&rule.column_id).map_or(&[][..],Vec::as_slice);
              let description = describe_filter(rule,column,facets);
              chip(description,format!("Remove filter {}",name(&rule.column_id)),
                  json!({"type":"removeFilter","columnId":rule.column_id,"operator":rule.operator}))
          })}
          {for q.sorting.iter().enumerate().map(|(i,r)|{let name=name(&r.column_id);chip(format!("{}. {} {}",i+1,name,if r.direction==GridDirection::Asc{"ascending"}else{"descending"}),format!("Remove sort {name}"),json!({"type":"removeSort","columnId":r.column_id}))})}
          {(!q.keyword.is_empty() || !q.filters.is_empty()).then(||{let send=p.dispatch.clone();html!{<button type="button" class="btn btn-sm btn-text" onclick={Callback::from(move |_|send.emit(json!({"type":"clearFilters"})))}>{"Clear filters"}</button>}})}
          {(active || q.page_index > 0).then(||{let send=p.dispatch.clone();html!{<button type="button" class="btn btn-sm btn-text" onclick={Callback::from(move |_|send.emit(json!({"type":"reset","scope":"query"})))}>{"Reset query"}</button>}})}
          </div>
        </section>
    </div>}
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_untouched_empty_test_does_not_filter() {
        let mut column = GridColumn::new("flag", "Flag", GridValueType::Boolean);
        column.filter = Some(GridFilterSpec {
            operators: vec![GridOperator::IsNull],
            ..Default::default()
        });
        let mut row = Condition::new(&column, None);
        assert_eq!(row.filter(&column), Ok(None));
        row.enabled = true;
        assert_eq!(
            row.filter(&column).unwrap().unwrap().operator,
            GridOperator::IsNull
        );
    }

    #[test]
    fn summary_displays_open_ranges_and_option_labels() {
        let range = GridFilter {
            column_id: "Score".into(),
            operator: GridOperator::Range,
            value: json!([null, 0]),
        };
        assert_eq!(describe_filter(&range, None, &[]), "Score Range ≤ 0");
        let choice = GridOption {
            value: json!(7),
            label: "Ready".into(),
            count: None,
        };
        let list = GridFilter {
            column_id: "Status".into(),
            operator: GridOperator::In,
            value: json!([7, 9]),
        };
        assert_eq!(
            describe_filter(&list, None, &[choice]),
            "Status Any of Ready, 9"
        );
    }
}
