use super::input::optional_checked;
use std::sync::atomic::{AtomicUsize, Ordering};
use web_sys::HtmlInputElement;
use yew::prelude::*;

static NEXT_SETTINGS_ID: AtomicUsize = AtomicUsize::new(1);

fn next_settings_id(prefix: &str) -> AttrValue {
    let ordinal = NEXT_SETTINGS_ID.fetch_add(1, Ordering::Relaxed);
    AttrValue::from(format!("dm-{prefix}-{ordinal}"))
}

fn strip_edge_controls(input: &str) -> &str {
    input.trim_matches(|ch: char| ch <= '\u{0020}')
}

fn parse_scheme(normalized: &str) -> Option<&str> {
    let bytes = normalized.as_bytes();
    let first = *bytes.first()?;
    if !first.is_ascii_alphabetic() {
        return None;
    }
    for (idx, &byte) in bytes.iter().enumerate().skip(1) {
        if byte == b':' {
            return Some(&normalized[..idx]);
        }
        if !(byte.is_ascii_alphanumeric() || matches!(byte, b'+' | b'-' | b'.')) {
            return None;
        }
    }
    None
}

fn sanitize_href(href: &str) -> AttrValue {
    let trimmed = strip_edge_controls(href);
    if trimmed.is_empty() {
        return AttrValue::from("#");
    }

    // Mirror WHATWG URL normalization by stripping ASCII control characters
    // (including embedded tabs/newlines) before parsing an RFC 3986 scheme.
    let normalized: String = trimmed
        .chars()
        .filter(|ch| !ch.is_ascii_control())
        .collect();

    if let Some(scheme) = parse_scheme(&normalized) {
        let allowed = scheme.eq_ignore_ascii_case("http")
            || scheme.eq_ignore_ascii_case("https")
            || scheme.eq_ignore_ascii_case("mailto")
            || scheme.eq_ignore_ascii_case("tel");
        if !allowed {
            return AttrValue::from("#");
        }
    }

    AttrValue::from(trimmed.to_owned())
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum SettingsHeadingLevel {
    #[default]
    H2,
    H3,
    H4,
    H5,
    H6,
}

impl SettingsHeadingLevel {
    pub const fn tag(self) -> &'static str {
        match self {
            Self::H2 => "h2",
            Self::H3 => "h3",
            Self::H4 => "h4",
            Self::H5 => "h5",
            Self::H6 => "h6",
        }
    }
}

#[derive(Properties, Clone, PartialEq)]
pub struct SettingsListProps {
    #[prop_or_default]
    pub id: Option<AttrValue>,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub children: Children,
}

#[function_component(SettingsList)]
pub fn settings_list(props: &SettingsListProps) -> Html {
    settings_list_view(props)
}

fn settings_list_view(props: &SettingsListProps) -> Html {
    html! {
        <div id={props.id.clone()} class={classes!("settings-list", props.class.clone())}>
            { for props.children.iter() }
        </div>
    }
}

#[derive(Properties, Clone, PartialEq)]
pub struct SettingsSectionProps {
    #[prop_or_default]
    pub id: Option<AttrValue>,
    pub title: AttrValue,
    #[prop_or_default]
    pub description: Option<AttrValue>,
    #[prop_or_default]
    pub heading_level: SettingsHeadingLevel,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub children: Children,
}

#[function_component(SettingsSection)]
pub fn settings_section(props: &SettingsSectionProps) -> Html {
    let generated_id = use_state(|| next_settings_id("settings-section"));
    let base_id = props.id.clone().unwrap_or_else(|| (*generated_id).clone());
    settings_section_view(props, &base_id)
}

fn settings_section_view(props: &SettingsSectionProps, base_id: &str) -> Html {
    let heading_id = AttrValue::from(format!("{base_id}-title"));
    let description_id = props
        .description
        .as_ref()
        .map(|_| AttrValue::from(format!("{base_id}-description")));

    html! {
        <section
            id={props.id.clone()}
            class={classes!("settings-section", props.class.clone())}
            aria-labelledby={heading_id.clone()}
            aria-describedby={description_id.clone()}
        >
            <@{props.heading_level.tag()} id={heading_id} class="settings-section-title">
                { &props.title }
            </@>
            <ul class="settings-section-items" role="list">
                { for props.children.iter() }
            </ul>
            if let (Some(description), Some(desc_id)) = (&props.description, description_id) {
                <div id={desc_id} class="settings-section-description">
                    { description }
                </div>
            }
        </section>
    }
}

fn tile_content(
    title: &AttrValue,
    description: Option<&AttrValue>,
    leading: Option<&Html>,
    title_id: Option<AttrValue>,
    description_id: Option<AttrValue>,
) -> Html {
    html! {
        <>
            if let Some(icon) = leading {
                <span class="settings-row-leading" aria-hidden="true">
                    { icon.clone() }
                </span>
            }
            <span class="settings-row-content">
                <span id={title_id} class="settings-row-title">
                    { title }
                </span>
                if let Some(desc) = description {
                    <span id={description_id} class="settings-row-description">
                        { desc }
                    </span>
                }
            </span>
        </>
    }
}

#[derive(Properties, Clone, PartialEq)]
pub struct SettingsTileProps {
    #[prop_or_default]
    pub id: Option<AttrValue>,
    pub title: AttrValue,
    #[prop_or_default]
    pub description: Option<AttrValue>,
    #[prop_or_default]
    pub leading: Option<Html>,
    #[prop_or_default]
    pub trailing: Option<Html>,
    #[prop_or_default]
    pub stacked: bool,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub row_class: Classes,
    #[prop_or_default]
    pub children: Children,
}

#[function_component(SettingsTile)]
pub fn settings_tile(props: &SettingsTileProps) -> Html {
    settings_tile_view(props)
}

fn settings_tile_view(props: &SettingsTileProps) -> Html {
    let row_classes = classes!(
        "settings-row",
        props.stacked.then_some("settings-row-stacked"),
        props.row_class.clone()
    );
    let has_trailing = props.trailing.is_some() || !props.children.is_empty();

    html! {
        <li id={props.id.clone()} class={props.class.clone()}>
            <div class={row_classes}>
                { tile_content(
                    &props.title,
                    props.description.as_ref(),
                    props.leading.as_ref(),
                    None,
                    None,
                ) }
                if has_trailing {
                    <div class="settings-row-trailing">
                        if let Some(trailing) = &props.trailing {
                            { trailing.clone() }
                        } else {
                            { for props.children.iter() }
                        }
                    </div>
                }
            </div>
        </li>
    }
}

#[derive(Properties, Clone, PartialEq)]
pub struct SettingsLinkTileProps {
    #[prop_or_default]
    pub id: Option<AttrValue>,
    pub title: AttrValue,
    #[prop_or_default]
    pub description: Option<AttrValue>,
    #[prop_or_default]
    pub leading: Option<Html>,
    pub href: AttrValue,
    #[prop_or_default]
    pub value: Option<AttrValue>,
    #[prop_or_default]
    pub target: Option<AttrValue>,
    #[prop_or_default]
    pub rel: Option<AttrValue>,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub onclick: Option<Callback<MouseEvent>>,
}

#[function_component(SettingsLinkTile)]
pub fn settings_link_tile(props: &SettingsLinkTileProps) -> Html {
    settings_link_tile_view(props)
}

fn settings_link_tile_view(props: &SettingsLinkTileProps) -> Html {
    let href = sanitize_href(&props.href);
    let rel = props.rel.clone().or_else(|| {
        (props.target.as_deref() == Some("_blank")).then(|| AttrValue::from("noopener noreferrer"))
    });

    html! {
        <li>
            <a
                id={props.id.clone()}
                href={href}
                target={props.target.clone()}
                rel={rel}
                class={classes!("settings-row", props.class.clone())}
                onclick={props.onclick.clone()}
            >
                { tile_content(
                    &props.title,
                    props.description.as_ref(),
                    props.leading.as_ref(),
                    None,
                    None,
                ) }
                <span class="settings-row-trailing">
                    if let Some(value) = &props.value {
                        { value }
                    }
                    <span class="settings-row-chevron" aria-hidden="true"></span>
                </span>
            </a>
        </li>
    }
}

#[derive(Properties, Clone, PartialEq)]
pub struct SettingsSwitchTileProps {
    #[prop_or_default]
    pub id: Option<AttrValue>,
    pub title: AttrValue,
    #[prop_or_default]
    pub description: Option<AttrValue>,
    #[prop_or_default]
    pub leading: Option<Html>,
    #[prop_or_default]
    pub checked: Option<bool>,
    #[prop_or_default]
    pub disabled: bool,
    #[prop_or_default]
    pub name: Option<AttrValue>,
    #[prop_or(AttrValue::from("on"))]
    pub value: AttrValue,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub switch_class: Classes,
    #[prop_or_default]
    pub onchange: Option<Callback<bool>>,
    #[prop_or_default]
    pub on_event: Option<Callback<Event>>,
}

#[function_component(SettingsSwitchTile)]
pub fn settings_switch_tile(props: &SettingsSwitchTileProps) -> Html {
    let generated_id = use_state(|| next_settings_id("settings-switch"));
    let base_id = props.id.clone().unwrap_or_else(|| (*generated_id).clone());
    settings_switch_tile_view(props, &base_id)
}

fn settings_switch_tile_view(props: &SettingsSwitchTileProps, base_id: &str) -> Html {
    let switch_id = AttrValue::from(base_id.to_owned());
    let title_id = AttrValue::from(format!("{base_id}-title"));
    let description_id = props
        .description
        .as_ref()
        .map(|_| AttrValue::from(format!("{base_id}-description")));

    let disabled = props.disabled;
    let onchange_cb = props.onchange.clone();
    let on_event_cb = props.on_event.clone();
    let handle_change = Callback::from(move |event: Event| {
        if disabled {
            return;
        }
        if let Some(cb) = &on_event_cb {
            cb.emit(event.clone());
        }
        if let Some(cb) = &onchange_cb {
            if let Some(input) = event.target_dyn_into::<HtmlInputElement>() {
                cb.emit(input.checked());
            }
        }
    });

    let switch_input = optional_checked(
        html! {
            <input
                id={switch_id}
                class={classes!("switch", props.switch_class.clone())}
                type="checkbox"
                role="switch"
                name={props.name.clone()}
                value={props.value.clone()}
                checked={props.checked.unwrap_or_default()}
                disabled={props.disabled}
                aria-labelledby={title_id.clone()}
                aria-describedby={description_id.clone()}
                onchange={handle_change}
            />
        },
        props.checked,
    );

    html! {
        <li class={props.class.clone()}>
            <div class="settings-row">
                { tile_content(
                    &props.title,
                    props.description.as_ref(),
                    props.leading.as_ref(),
                    Some(title_id),
                    description_id,
                ) }
                <div class="settings-row-trailing">
                    { switch_input }
                </div>
            </div>
        </li>
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;
    use yew::virtual_dom::VNode;

    fn attrs_of(tag: &yew::virtual_dom::VTag) -> HashMap<String, String> {
        tag.attributes
            .iter()
            .map(|(k, v)| (k.to_owned(), v.to_owned()))
            .collect()
    }

    #[test]
    fn settings_list_renders_settings_list_class() {
        let props = SettingsListProps {
            id: Some("prefs".into()),
            class: classes!("extra"),
            children: Children::default(),
        };
        let VNode::VTag(tag) = settings_list_view(&props) else {
            panic!("SettingsList should render a div");
        };
        let attrs = attrs_of(&tag);

        assert_eq!(tag.tag(), "div");
        assert_eq!(attrs.get("id").map(String::as_str), Some("prefs"));
        assert_eq!(
            attrs.get("class").map(String::as_str),
            Some("settings-list extra")
        );
    }

    fn collect_tags<'a>(node: &'a VNode, out: &mut Vec<&'a yew::virtual_dom::VTag>) {
        match node {
            VNode::VTag(tag) => out.push(tag),
            VNode::VList(list) => {
                for child in list.iter() {
                    collect_tags(child, out);
                }
            }
            _ => {}
        }
    }

    #[test]
    fn settings_section_wires_heading_level_list_and_description() {
        let props = SettingsSectionProps {
            id: Some("general".into()),
            title: "General".into(),
            description: Some("Applies to all profiles.".into()),
            heading_level: SettingsHeadingLevel::H3,
            class: Classes::new(),
            children: Children::default(),
        };
        let VNode::VTag(section) = settings_section_view(&props, "general") else {
            panic!("SettingsSection should render a section");
        };
        let attrs = attrs_of(&section);

        assert_eq!(section.tag(), "section");
        assert_eq!(
            attrs.get("class").map(String::as_str),
            Some("settings-section")
        );
        assert_eq!(
            attrs.get("aria-labelledby").map(String::as_str),
            Some("general-title")
        );
        assert_eq!(
            attrs.get("aria-describedby").map(String::as_str),
            Some("general-description")
        );

        let children = section.children().expect("section should have children");
        let mut tags = Vec::new();
        collect_tags(children, &mut tags);
        assert_eq!(tags.len(), 3);
        assert_eq!(tags[0].tag(), "h3");
        assert_eq!(tags[1].tag(), "ul");
        assert_eq!(
            attrs_of(tags[1]).get("role").map(String::as_str),
            Some("list")
        );
        assert_eq!(tags[2].tag(), "div");
        assert_eq!(
            attrs_of(tags[2]).get("id").map(String::as_str),
            Some("general-description")
        );
    }

    #[test]
    fn settings_tile_supports_stacked_layout_and_trailing_slot() {
        let props = SettingsTileProps {
            id: Some("text-size".into()),
            title: "Text size".into(),
            description: Some("Adjust font scaling.".into()),
            leading: None,
            trailing: Some(html! { <input type="range" aria-label="Text size" /> }),
            stacked: true,
            class: Classes::new(),
            row_class: Classes::new(),
            children: Children::default(),
        };
        let VNode::VTag(li) = settings_tile_view(&props) else {
            panic!("SettingsTile should render an li");
        };
        assert_eq!(li.tag(), "li");
        let Some(VNode::VTag(row)) = li.children() else {
            panic!("li should contain settings-row div");
        };
        assert_eq!(
            attrs_of(row).get("class").map(String::as_str),
            Some("settings-row settings-row-stacked")
        );
    }

    #[test]
    fn settings_link_tile_validates_parsed_protocols_and_preserves_relative_urls() {
        assert_eq!(sanitize_href("javascript:alert(1)"), "#");
        assert_eq!(sanitize_href("java\tscript:alert(1)"), "#");
        assert_eq!(sanitize_href("java\nscript:alert(1)"), "#");
        assert_eq!(sanitize_href("\u{0001}javascript:alert(1)"), "#");
        assert_eq!(sanitize_href("  \u{0000}JaVa\r\nScRiPt:alert(1)"), "#");
        assert_eq!(
            sanitize_href("data:text/html,<script>alert(1)</script>"),
            "#"
        );
        assert_eq!(sanitize_href("vbscript:msgbox(1)"), "#");
        assert_eq!(sanitize_href("file:///etc/passwd"), "#");

        assert_eq!(sanitize_href("/language"), "/language");
        assert_eq!(sanitize_href("#display-language"), "#display-language");
        assert_eq!(sanitize_href("./profile?tab=1"), "./profile?tab=1");
        assert_eq!(sanitize_href("@me:settings"), "@me:settings");
        assert_eq!(sanitize_href("12:30"), "12:30");
        assert_eq!(
            sanitize_href("settings/profile:edit"),
            "settings/profile:edit"
        );
        assert_eq!(
            sanitize_href("https://example.com/settings"),
            "https://example.com/settings"
        );
        assert_eq!(
            sanitize_href("mailto:support@example.com"),
            "mailto:support@example.com"
        );
        assert_eq!(sanitize_href("tel:+15551234"), "tel:+15551234");

        let unsafe_props = SettingsLinkTileProps {
            id: None,
            title: "Unsafe".into(),
            description: None,
            leading: None,
            href: "java\tscript:alert(1)".into(),
            value: Some("Blocked".into()),
            target: Some("_blank".into()),
            rel: None,
            class: Classes::new(),
            onclick: None,
        };
        let VNode::VTag(li) = settings_link_tile_view(&unsafe_props) else {
            panic!("SettingsLinkTile should render an li");
        };
        let Some(VNode::VTag(anchor)) = li.children() else {
            panic!("li should contain anchor");
        };
        let attrs = attrs_of(anchor);
        assert_eq!(anchor.tag(), "a");
        assert_eq!(attrs.get("href").map(String::as_str), Some("#"));
        assert_eq!(
            attrs.get("rel").map(String::as_str),
            Some("noopener noreferrer")
        );
        assert_eq!(attrs.get("class").map(String::as_str), Some("settings-row"));
    }

    #[test]
    fn settings_switch_tile_wires_aria_labels_and_switch_state() {
        let props = SettingsSwitchTileProps {
            id: Some("email".into()),
            title: "Email updates".into(),
            description: Some("Receive a weekly summary.".into()),
            leading: None,
            checked: Some(true),
            disabled: false,
            name: Some("email".into()),
            value: "on".into(),
            class: Classes::new(),
            switch_class: Classes::new(),
            onchange: None,
            on_event: None,
        };
        let VNode::VTag(li) = settings_switch_tile_view(&props, "email") else {
            panic!("SettingsSwitchTile should render an li");
        };
        assert_eq!(attrs_of(&li).get("id"), None);
        let Some(VNode::VTag(row)) = li.children() else {
            panic!("li should contain settings-row");
        };
        let Some(VNode::VList(row_children)) = row.children() else {
            panic!("settings-row should have children");
        };
        let trailing = row_children
            .iter()
            .find_map(|node| match node {
                VNode::VTag(tag)
                    if attrs_of(tag).get("class").map(String::as_str)
                        == Some("settings-row-trailing") =>
                {
                    Some(tag)
                }
                _ => None,
            })
            .expect("settings-row-trailing should exist");
        let Some(VNode::VTag(input)) = trailing.children() else {
            panic!("trailing should contain switch input");
        };
        let attrs = attrs_of(input);
        assert_eq!(input.tag(), "input");
        assert_eq!(attrs.get("id").map(String::as_str), Some("email"));
        assert_eq!(input.checked(), Some(true));
        assert_eq!(attrs.get("role").map(String::as_str), Some("switch"));
        assert_eq!(attrs.get("aria-checked"), None);
        assert_eq!(
            attrs.get("aria-labelledby").map(String::as_str),
            Some("email-title")
        );
        assert_eq!(
            attrs.get("aria-describedby").map(String::as_str),
            Some("email-description")
        );
        assert_eq!(attrs.get("name").map(String::as_str), Some("email"));

        let uncontrolled_props = SettingsSwitchTileProps {
            checked: None,
            ..props
        };
        let VNode::VTag(li) = settings_switch_tile_view(&uncontrolled_props, "email") else {
            panic!("SettingsSwitchTile should render an li");
        };
        let Some(VNode::VTag(row)) = li.children() else {
            panic!("li should contain settings-row");
        };
        let Some(VNode::VList(row_children)) = row.children() else {
            panic!("settings-row should have children");
        };
        let trailing = row_children
            .iter()
            .find_map(|node| match node {
                VNode::VTag(tag)
                    if attrs_of(tag).get("class").map(String::as_str)
                        == Some("settings-row-trailing") =>
                {
                    Some(tag)
                }
                _ => None,
            })
            .expect("settings-row-trailing should exist");
        let Some(VNode::VTag(uncontrolled_input)) = trailing.children() else {
            panic!("trailing should contain switch input");
        };
        assert_eq!(uncontrolled_input.checked(), None);
    }
}
