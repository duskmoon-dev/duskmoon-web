use serde_json::{json, Value};
use std::collections::BTreeSet;
use web_sys::{HtmlInputElement, HtmlSelectElement};
use yew::prelude::*;

#[derive(Properties, PartialEq)]
pub(super) struct GridPagerProps {
    pub page_index: usize,
    pub page_size: usize,
    pub sizes: Vec<usize>,
    pub refresh_label: AttrValue,
    pub page_count: Option<usize>,
    pub has_next: bool,
    pub initial: bool,
    pub refreshing: bool,
    pub disabled: bool,
    pub total: Option<usize>,
    pub selected: usize,
    pub loaded: usize,
    pub on_refresh: Option<Callback<()>>,
    pub dispatch: Callback<Value>,
}

fn pages(current: usize, count: usize) -> Vec<Option<usize>> {
    if count <= 7 {
        return (1..=count).map(Some).collect();
    }
    let mut numbers = BTreeSet::from([1, count, current]);
    numbers.extend(current.saturating_sub(1)..=current.saturating_add(1));
    if current <= 4 {
        numbers.extend(2..=5);
    }
    if current >= count - 3 {
        numbers.extend((count - 4)..count);
    }
    let mut items = Vec::new();
    let mut before = 0;
    for number in numbers.into_iter().filter(|n| (1..=count).contains(n)) {
        match number - before {
            2 => items.push(Some(before + 1)),
            3.. => items.push(None),
            _ => {}
        }
        items.push(Some(number));
        before = number;
    }
    items
}

fn jump_index(value: &str, page_count: Option<usize>, max: usize) -> Option<usize> {
    let page = value.parse::<f64>().ok()?;
    if !page.is_finite() || page.fract() != 0. {
        return None;
    }
    let page = page as usize;
    if page_count.is_none() && !(1..=max).contains(&page) {
        return None;
    }
    Some(page.clamp(1, max) - 1)
}

#[function_component(GridPager)]
pub(super) fn grid_pager(props: &GridPagerProps) -> Html {
    let current = if props.initial {
        1
    } else {
        props.page_index.saturating_add(1)
    };
    let max = props.page_count.map_or_else(
        || current.saturating_add(usize::from(props.has_next)),
        |count| count.max(1),
    );
    let current = current.min(max);
    let send = &props.dispatch;
    let navigate = |number: usize| {
        send.reform(move |_: MouseEvent| json!({"type":"page","pageIndex":number - 1}))
    };
    let page_count = props.page_count;
    let jump = {
        let send = send.clone();
        Callback::from(move |event: KeyboardEvent| {
            if event.key() != "Enter" || event.is_composing() {
                return;
            }
            event.prevent_default();
            let input = event.target_unchecked_into::<HtmlInputElement>();
            if let Some(index) = jump_index(&input.value(), page_count, max) {
                input.set_value(&(index + 1).to_string());
                send.emit(json!({"type":"page","pageIndex":index}));
            }
        })
    };
    let resize = send.reform(|event: Event| {
        let select: HtmlSelectElement = event.target_unchecked_into();
        json!({"type":"pageSize","pageSize":select.value().parse::<usize>().unwrap_or(20)})
    });
    let sizes = if props.initial {
        BTreeSet::from([props.page_size])
    } else {
        props
            .sizes
            .iter()
            .copied()
            .filter(|n| *n > 0)
            .chain([props.page_size])
            .collect()
    };
    let range = page_range(current, props.page_size, props.loaded, props.total);
    let icon = |path: &'static str| {
        html! {<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d={path}/></svg>}
    };
    html! {
        <footer class="data-grid-pagination">
            if !props.initial {
                <div class="data-grid-pagination-summary"><span data-grid-page-range="">{range}</span>
                    <span aria-hidden="true">{" · "}</span><span role="status" data-grid-selected-count="">{format!("{} selected", props.selected)}</span>
                </div>
            }
            <nav class="pagination pagination-sm pagination-outlined" aria-label="Data grid pagination">
                if props.initial {
                    <button type="button" class="pagination-item" aria-current="page" aria-label="Page 1" disabled=true>{"1"}</button>
                } else {
                    <button type="button" class="pagination-prev" aria-label="Previous page" title="Previous page"
                        disabled={props.disabled || current <= 1} onclick={navigate(current.saturating_sub(1).max(1))}>
                        {icon("m15 19-7-7 7-7")}
                    </button>
                    if page_count.is_some() {
                        {for pages(current, max).into_iter().map(|token| match token {
                            Some(number) => html! {
                                <button key={number} type="button" class="pagination-item" aria-current={(number == current).then_some("page")}
                                    aria-label={format!("Page {number}")} disabled={props.disabled} onclick={navigate(number)}>{number}</button>
                            },
                            None => html! {<span class="pagination-ellipsis" aria-hidden="true"/>},
                        })}
                    } else {
                        <span class="pagination-item" aria-current="page" aria-live="polite"><span class="sr-only">{"Page "}</span>{current}</span>
                    }
                    <button type="button" class="pagination-next" aria-label="Next page" title="Next page"
                        disabled={props.disabled || current >= max} onclick={navigate(current.saturating_add(1))}>
                        {icon("m9 5 7 7-7 7")}
                    </button>
                }
                <label class="pagination-size-changer">
                    {icon("m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5")}
                    <select aria-label="Page size" name="page-size" disabled={props.initial || props.disabled} onchange={resize}>
                        {for sizes.into_iter().map(|size| html! {<option value={size.to_string()} selected={size == props.page_size}>{size}</option>})}
                    </select>
                    {icon("m6 9 6 6 6-6")}
                </label>
                if !props.initial {
                    <label class="pagination-jumper">
                        {icon("M4 12h12m-5-5 5 5-5 5m9-12v14")}
                        <input type="number" aria-label="Jump to page" min="1" max={max.to_string()} value={current.to_string()} disabled={props.disabled} onkeydown={jump}/>
                    </label>
                    if let Some(refresh) = &props.on_refresh {
                        <button type="button" data-grid-refresh="" class="pagination-item" aria-label={props.refresh_label.clone()} title={props.refresh_label.clone()}
                            disabled={props.refreshing} onclick={refresh.reform(|_| ())}>
                            {icon("M20 7v5h-5M4 17v-5h5M6.3 7a7 7 0 0 1 12-.7L20 9M4 15l1.7 2.7a7 7 0 0 0 12-.7")}
                        </button>
                    }
                }
            </nav>
        </footer>
    }
}

fn page_range(current: usize, size: usize, loaded: usize, total: Option<usize>) -> String {
    let offset = current.saturating_sub(1).saturating_mul(size);
    let end = total.map_or_else(
        || offset.saturating_add(loaded),
        |count| offset.saturating_add(size).min(count),
    );
    let start = if end > offset { offset + 1 } else { 0 };
    total.map_or_else(
        || format!("{start}–{end}"),
        |count| format!("{start}–{end} of {count}"),
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn compact_summary_handles_empty_partial_and_unknown_totals() {
        assert_eq!(page_range(1, 10, 0, Some(0)), "0–0 of 0");
        assert_eq!(page_range(2, 10, 4, Some(14)), "11–14 of 14");
        assert_eq!(page_range(2, 10, 4, None), "11–14");
    }

    #[test]
    fn large_page_ranges_keep_the_ends_and_current_window() {
        assert_eq!(
            pages(1, 100),
            vec![Some(1), Some(2), Some(3), Some(4), Some(5), None, Some(100)]
        );
        assert_eq!(
            pages(50, 100),
            vec![Some(1), None, Some(49), Some(50), Some(51), None, Some(100)]
        );
    }

    #[test]
    fn known_jumps_clamp_and_unknown_jumps_cannot_request_unverified_pages() {
        assert_eq!(jump_index("90", Some(7), 7), Some(6));
        assert_eq!(jump_index("0", Some(7), 7), Some(0));
        assert_eq!(jump_index("2.5", Some(7), 7), None);
        assert_eq!(jump_index("3", None, 3), Some(2));
        assert_eq!(jump_index("4", None, 3), None);
    }
}
