use crate::Select;
use serde_json::{json, Value};
use std::collections::BTreeSet;
use web_sys::{HtmlInputElement, HtmlSelectElement};
use yew::prelude::*;

#[derive(Properties, PartialEq)]
pub(super) struct GridPagerProps {
    pub page_index: usize,
    pub page_size: usize,
    pub page_count: Option<usize>,
    pub has_next: bool,
    pub loading: bool,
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
    let current = props.page_index.saturating_add(1);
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
                input.set_value("");
                send.emit(json!({"type":"page","pageIndex":index}));
            }
        })
    };
    let resize = send.reform(|event: Event| {
        let select: HtmlSelectElement = event.target_unchecked_into();
        json!({"type":"pageSize","pageSize":select.value().parse::<usize>().unwrap_or(20)})
    });
    let sizes = BTreeSet::from([10, 20, 50, 100, props.page_size]);
    let numbered = page_count.map(|_| pages(current, max));
    html! {
        <div class="data-grid-pagination">
            <nav class="pagination pagination-sm pagination-responsive" aria-label="Data grid pagination">
                <button type="button" class="pagination-prev" aria-label="Previous page"
                    disabled={props.loading || current <= 1} onclick={navigate(current.saturating_sub(1).max(1))}>
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                        stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 19-7-7 7-7"/></svg>
                </button>
                {if let Some(items) = numbered {
                    html! {<>{for items.into_iter().map(|token| match token {
                        Some(number) => html! {
                            <button key={number} type="button" class="pagination-item" aria-current={(number == current).then_some("page")}
                                aria-label={format!("Page {number}")} disabled={props.loading} onclick={navigate(number)}>{number}</button>
                        },
                        None => html! {<span class="pagination-ellipsis" aria-hidden="true"/>},
                    })}</>}
                } else {
                    html! {<span class="pagination-item" aria-current="page" aria-live="polite"><span class="sr-only">{"Page "}</span>{current}</span>}
                }}
                <button type="button" class="pagination-next" aria-label="Next page"
                    disabled={props.loading || current >= max} onclick={navigate(current.saturating_add(1))}>
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                        stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>
                </button>
                <span class="pagination-size-changer">
                    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                        stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/></svg>
                    <Select aria_label="Page size" value={Some(AttrValue::from(props.page_size.to_string()))} onchange={resize}>
                        {for sizes.into_iter().map(|size| html! {<option value={size.to_string()}>{size}</option>})}
                    </Select>
                    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                        stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                </span>
                <span class="pagination-input pagination-jumper">
                    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                        stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h12m-5-5 5 5-5 5m9-12v14"/></svg>
                    <input type="number" aria-label="Jump to page" min="1" max={max.to_string()} disabled={props.loading} onkeydown={jump}/>
                </span>
            </nav>
        </div>
    }
}

#[cfg(test)]
mod tests {
    use super::*;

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
