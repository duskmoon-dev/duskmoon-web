use duskmoon_icons::{generated, icon, icon_by_name, render_icon, IconOptions};
use yew::Html;

#[test]
fn action_roles_match_direct_imports_and_keep_their_direction() {
    for (role, definition) in [
        ("action.enable", &generated::ui::enable::ICON),
        ("role:action.disable", &generated::ui::disable::ICON),
    ] {
        let options = IconOptions {
            rtl: true,
            size: Some(16),
            ..Default::default()
        };
        let rendered = icon_by_name(role, options);
        assert_eq!(rendered, icon(definition, 16));
        let Html::VTag(root) = rendered else {
            panic!("expected a native SVG element");
        };
        assert_eq!(root.tag(), "svg");
        assert!(root.attributes.iter().any(|a| a == ("aria-hidden", "true")));
        assert!(root
            .attributes
            .iter()
            .any(|a| a == ("data-icon", definition.id)));
    }
}

#[test]
fn brand_lockup_preserves_its_label_and_rectangular_view_box() {
    let options = IconOptions {
        label: Some("Duskmoon"),
        ..Default::default()
    };
    let Html::VTag(root) = icon_by_name("brand:duskmoon-lockup", options) else {
        panic!("expected a native SVG element");
    };
    let attrs: std::collections::HashMap<_, _> = root.attributes.iter().collect();
    assert_eq!(attrs["viewBox"], "0 0 1136 192");
    assert_eq!(attrs["role"], "img");
    assert_eq!(attrs["aria-label"], "Duskmoon");
    assert!(!attrs.contains_key("aria-hidden"));
}

#[test]
fn legacy_aliases_select_their_variant_and_unknown_names_fall_back() {
    let solid = IconOptions {
        variant: Some("solid"),
        ..Default::default()
    };
    assert_eq!(
        icon_by_name("mdi:star", IconOptions::default()),
        render_icon(&generated::ui::star::ICON, solid).unwrap()
    );
    let options = IconOptions::default();
    assert_eq!(
        icon_by_name("missing:icon", options),
        render_icon(&generated::ui::help_circle::ICON, options).unwrap()
    );
}
