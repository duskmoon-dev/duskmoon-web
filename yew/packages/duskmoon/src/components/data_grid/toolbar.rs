use crate::{components::tooltip::tooltip_trigger_style, Tooltip, TooltipContent};
use yew::prelude::*;

#[derive(Clone, PartialEq)]
pub struct GridToolbarAction {
    pub name: AttrValue,
    pub label: AttrValue,
    pub description: AttrValue,
    pub icon: Html,
    pub on_click: Callback<()>,
    pub primary: bool,
    pub danger: bool,
    pub disabled: bool,
}

#[derive(PartialEq, Properties)]
pub(super) struct ToolbarProps {
    pub id: String,
    pub actions: Vec<GridToolbarAction>,
    pub disabled: bool,
}

#[function_component(ToolbarActions)]
pub(super) fn toolbar_actions(props: &ToolbarProps) -> Html {
    let menu_id = format!("{}-overflow", props.id);
    let anchor = format!("--{menu_id}");
    let menu = use_node_ref();
    html! {
        <div class="data-grid-toolbar-actions" role="group" aria-label="Grid actions">
            <button type="button" class="btn btn-ghost btn-square data-grid-actions-overflow-trigger"
                aria-label="More actions" title="More actions" popovertarget={menu_id.clone()}
                style={format!("anchor-name:{anchor}")} hidden=true>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/>
                    <circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>
            </button>
            <div class="popover popover-bottom data-grid-actions-overflow-menu" id={menu_id} popover="auto"
                style={format!("position-anchor:{anchor}")} ref={menu.clone()}>
                {for props.actions.iter().map(|action| {
                    let menu = menu.clone();
                    let callback = action.on_click.clone();
                    let onclick = Callback::from(move |_| {
                        if let Some(menu) = menu.cast::<web_sys::HtmlElement>() { let _ = menu.hide_popover(); }
                        callback.emit(());
                    });
                    html! {<button type="button" hidden=true class={classes!("data-grid-actions-menu-item", action.danger.then_some("data-grid-actions-menu-item-danger"))}
                        data-grid-overflow-item={action.name.clone()} disabled={props.disabled || action.disabled} {onclick}>
                        {action.icon.clone()}<span><span class="data-grid-actions-menu-label">{action.label.clone()}</span>
                            <span class="data-grid-actions-menu-description">{action.description.clone()}</span></span>
                    </button>}
                })}
            </div>
            {for props.actions.iter().enumerate().map(|(index, action)| {
                let hint = format!("{}-action-{index}", props.id);
                html! {<>
                    <button type="button" class={classes!("btn", "btn-xs", "btn-square", if action.primary { "btn-primary" } else { "btn-ghost" }, action.danger.then_some("btn-error"))}
                        interestfor={hint.clone()} style={tooltip_trigger_style(&hint)}
                        data-grid-toolbar-action={action.name.clone()} data-grid-action-primary={action.primary.then_some("")}
                        aria-label={action.label.clone()} disabled={props.disabled || action.disabled}
                        onclick={action.on_click.reform(|_| ())}>{action.icon.clone()}</button>
                    <Tooltip id={hint} content={TooltipContent::Rich}>
                        <strong class="tooltip-rich-title">{action.label.clone()}</strong>
                        <span class="tooltip-rich-description">{action.description.clone()}</span>
                    </Tooltip>
                </>}
            })}
        </div>
    }
}
