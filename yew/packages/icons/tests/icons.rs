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
fn organization_and_software_marks_match_their_static_imports_in_rtl() {
    for definition in [
        &generated::brand::gsmlg_dev::ICON,
        &generated::brand::yellow_dog::ICON,
        &generated::brand::duskmoon_icons::ICON,
        &generated::brand::gaosense::ICON,
        &generated::brand::samgita::ICON,
    ] {
        assert_eq!(definition.default_variant, "mark");
        assert!(!definition.rtl);
        for variant in ["mark", "small", "mono", "reversed"] {
            let options = IconOptions {
                variant: Some(variant),
                rtl: true,
                ..Default::default()
            };
            assert_eq!(
                icon_by_name(definition.id, options),
                render_icon(definition, options).unwrap()
            );
        }
    }
}

#[test]
fn alternate_concepts_are_specific_to_the_mark() {
    let options = IconOptions {
        variant: Some("alternative"),
        ..Default::default()
    };
    assert_eq!(
        icon_by_name("brand:agent-note", options),
        render_icon(&generated::brand::agent_note::ICON, options).unwrap()
    );
    assert!(render_icon(&generated::brand::agent_note_wordmark::ICON, options).is_err());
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
