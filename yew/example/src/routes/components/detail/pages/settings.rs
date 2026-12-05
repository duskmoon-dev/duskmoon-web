use crate::routes::components::catalog::ComponentSpec;
use crate::routes::components::detail::page::{ApiRow, ComponentPage};
use yew::prelude::*;
use yew_duskmoon::{
    Badge, BadgeSize, Color, SettingsHeadingLevel, SettingsLinkTile, SettingsList, SettingsSection,
    SettingsSwitchTile, SettingsTile,
};

const SETTINGS_API: &[ApiRow] = &[
    ApiRow {
        prop: "SettingsList",
        ty: "id, class, children",
        default: "empty",
        docs: "Vertical stack container for grouped settings sections.",
    },
    ApiRow {
        prop: "SettingsSection",
        ty: "title, description, heading_level",
        default: "H2",
        docs: "Semantic section landmark with heading, rounded items surface, inset separators, and optional description.",
    },
    ApiRow {
        prop: "SettingsTile",
        ty: "title, description, leading, trailing, stacked",
        default: "stacked = false",
        docs: "Static or custom-control settings row; use stacked for wider controls.",
    },
    ApiRow {
        prop: "SettingsLinkTile",
        ty: "title, description, leading, href, value",
        default: "value = None",
        docs: "Navigation settings row with native anchor, optional current value, and decorative chevron.",
    },
    ApiRow {
        prop: "SettingsSwitchTile",
        ty: "title, description, leading, checked: Option<bool>, disabled, onchange",
        default: "checked = None",
        docs: "Binary preference row with native role=\"switch\" input labeled by the row title and description; omit checked for uncontrolled browser state.",
    },
];

pub fn page(spec: &'static ComponentSpec) -> ComponentPage {
    ComponentPage::without_color_variants(spec, usage, SETTINGS_API, demo)
}

fn usage(_: &ComponentSpec) -> String {
    "use yew_duskmoon::{\n    SettingsHeadingLevel, SettingsLinkTile, SettingsList, SettingsSection,\n    SettingsSwitchTile, SettingsTile,\n};\n\nhtml! {\n    <SettingsList>\n        <SettingsSection\n            title=\"General\"\n            heading_level={SettingsHeadingLevel::H3}\n            description=\"Device preferences can apply to more than one workspace.\"\n        >\n            <SettingsLinkTile title=\"Language\" value=\"English\" href=\"#language\" />\n            <SettingsSwitchTile\n                title=\"Email updates\"\n                description=\"Receive a weekly summary.\"\n                checked={Some(true)}\n            />\n            <SettingsTile title=\"Release channel\">\n                <span>{ \"Stable\" }</span>\n            </SettingsTile>\n        </SettingsSection>\n    </SettingsList>\n}".to_owned()
}

#[function_component(SettingsDemo)]
fn settings_demo() -> Html {
    let email_updates = use_state(|| true);
    let on_email_change = {
        let email_updates = email_updates.clone();
        Callback::from(move |checked: bool| email_updates.set(checked))
    };
    let on_language_click = Callback::from(|event: MouseEvent| {
        // Keep the active route intact under hash routing while scrolling in-page.
        event.prevent_default();
        if let Some(target) = web_sys::window()
            .and_then(|window| window.document())
            .and_then(|document| document.get_element_by_id("demo-display-language"))
        {
            target.scroll_into_view();
        }
    });

    html! {
        <SettingsList class="max-w-2xl w-full">
            <SettingsSection
                id="demo-settings-general"
                title="General"
                heading_level={SettingsHeadingLevel::H3}
                description="Device preferences can apply to more than one workspace."
            >
                <SettingsLinkTile
                    title="Language"
                    value="English"
                    href="#demo-display-language"
                    onclick={on_language_click}
                />
                <SettingsTile
                    id="demo-display-language"
                    title="Display language"
                    description="Inherited from your device."
                    trailing={html! { <span>{ "English" }</span> }}
                />
                <SettingsSwitchTile
                    id="demo-email-updates"
                    title="Email updates"
                    description="Receive a weekly summary."
                    name="email_updates"
                    checked={Some(*email_updates)}
                    onchange={on_email_change}
                />
            </SettingsSection>

            <SettingsSection
                id="demo-settings-editor"
                title="Editor"
                heading_level={SettingsHeadingLevel::H3}
            >
                <SettingsTile title="Profile name">
                    <input class="input input-sm" value="Default" aria-label="Profile name" />
                </SettingsTile>
                <SettingsTile
                    title="Profile notes"
                    description="Attached to workspace diagnostics."
                    stacked={true}
                >
                    <textarea class="textarea w-full" rows="2" aria-label="Profile notes" />
                </SettingsTile>
            </SettingsSection>

            <SettingsSection
                id="demo-settings-about"
                title="About"
                heading_level={SettingsHeadingLevel::H3}
                description="Changes stay in this page for the current session."
            >
                <SettingsTile
                    title="Release channel"
                    trailing={html! {
                        <Badge color={Some(Color::Primary)} size={BadgeSize::Small}>{ "Stable" }</Badge>
                    }}
                />
            </SettingsSection>
        </SettingsList>
    }
}

fn demo(_: &ComponentSpec) -> Html {
    html! { <SettingsDemo /> }
}
