use yew::prelude::*;

pub(super) fn skeleton_rows(count: usize, columns: usize, actions: bool) -> Html {
    html! {
        {for (0..count).map(|row| html! {
            <tr aria-hidden="true">
                {for (0..columns).map(|column| {
                    let control = column == 0 || (actions && column + 1 == columns);
                    let width = 55 + (row + column * 2) % 5 * 7;
                    html! { <td><div class={classes!("skeleton", (!control).then_some("skeleton-sm"))}
                        style={if control { "width:1rem;height:1rem;margin-inline:auto".into() } else { format!("width:{width}%") }}/></td> }
                })}
            </tr>
        })}
    }
}

pub(super) fn status_panel(error: bool, message: &str, content: Html) -> Html {
    html! {
        <div class={classes!("data-grid-state", error.then_some("data-grid-state-error"))}>
            <svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                if error {
                    <path d="M14 10h25l9 9v15m-12 18H17a3 3 0 0 1-3-3Z" fill="currentColor" fill-opacity=".07"/>
                    <path d="M38 10v10h10M21 26h16M21 33h12M21 40h7"/>
                    <circle cx="46" cy="45" r="12" fill="var(--color-surface)"/>
                    <path d="M46 38v8"/><circle cx="46" cy="51" r="1.4" fill="currentColor" stroke="none"/>
                } else {
                    <path d="m9 37 9-18h28l9 18v12a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3Z" fill="currentColor" fill-opacity=".08"/>
                    <path d="M9 37h14l3 5h12l3-5h14M25 26h14M23 32h18M32 8v4m-10-2 2 4m18-4-2 4"/>
                }
            </svg>
            <p role={if error { "alert" } else { "status" }}>{message.to_owned()}</p>
            {content}
        </div>
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use yew::virtual_dom::VNode;

    #[test]
    fn initial_load_renders_one_skeleton_in_each_cell_of_the_requested_page() {
        let VNode::VList(rows) = skeleton_rows(10, 5, true) else {
            panic!("expected skeleton rows")
        };
        assert_eq!(rows.len(), 10);
        for row in rows.iter() {
            let VNode::VTag(row) = row else {
                panic!("expected row")
            };
            assert_eq!(row.tag(), "tr");
            assert!(row
                .attributes
                .iter()
                .any(|(k, v)| k == "aria-hidden" && v == "true"));
            let Some(VNode::VList(cells)) = row.children() else {
                panic!("expected cells")
            };
            assert_eq!(cells.len(), 5);
            for (index, cell) in cells.iter().enumerate() {
                let VNode::VTag(cell) = cell else {
                    panic!("expected table cell")
                };
                let Some(VNode::VTag(block)) = cell.children() else {
                    panic!("expected skeleton")
                };
                let (_, classes) = block
                    .attributes
                    .iter()
                    .find(|(k, _)| *k == "class")
                    .unwrap();
                assert!(classes.contains("skeleton"));
                assert_eq!(classes.contains("skeleton-sm"), (1..4).contains(&index));
            }
        }
    }

    #[test]
    fn empty_and_error_slots_keep_the_icon_message_and_supplied_action() {
        for error in [false, true] {
            let action = html! {<button>{"Custom action"}</button>};
            let VNode::VTag(panel) = status_panel(error, "Custom message", action.clone()) else {
                panic!("expected panel")
            };
            let Some(VNode::VList(children)) = panel.children() else {
                panic!("expected panel contents")
            };
            let VNode::VTag(icon) = &children[0] else {
                panic!("expected icon")
            };
            assert_eq!(icon.tag(), "svg");
            let VNode::VTag(message) = &children[1] else {
                panic!("expected status text")
            };
            let role = if error { "alert" } else { "status" };
            assert!(message
                .attributes
                .iter()
                .any(|(key, value)| key == "role" && value == role));
            assert_eq!(message.children(), Some(&html! {"Custom message"}));
            assert_eq!(children[2], action);
        }
    }
}
