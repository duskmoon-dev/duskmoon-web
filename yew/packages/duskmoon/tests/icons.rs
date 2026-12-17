use yew_duskmoon::icons;

#[test]
fn legacy_import_uses_the_standalone_crate_and_catalog() {
    let enable: &duskmoon_icons::IconDefinition = &icons::generated::ui::enable::ICON;
    assert!(std::ptr::eq(
        enable,
        &duskmoon_icons::generated::ui::enable::ICON
    ));
    assert_eq!(
        icons::icon(enable, 16),
        duskmoon_icons::icon_by_name(
            "action.enable",
            icons::IconOptions {
                size: Some(16),
                ..Default::default()
            },
        )
    );
}
