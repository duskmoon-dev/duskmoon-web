//! Thin Yew adapter for the pinned original icon catalog. No XML parsing or raw HTML.
// Keep the generated modules byte-identical to the Web icons.lock.json hashes.
#[rustfmt::skip]
pub mod generated;

pub use generated::{IconDefinition, IconNode, IconVariant};
use std::sync::atomic::{AtomicBool, Ordering};
use yew::{html, virtual_dom::VTag, Html};

#[derive(Clone, Copy, Debug, Default)]
pub struct IconOptions<'a> {
    pub variant: Option<&'a str>,
    pub size: Option<u16>,
    pub width: Option<&'a str>,
    pub height: Option<&'a str>,
    pub label: Option<&'a str>,
    /// Supply a stable ID with title text when this icon labels itself.
    pub title: Option<(&'a str, &'a str)>,
    pub class: Option<&'a str>,
    pub rtl: bool,
    pub mirror: Option<bool>,
}

#[derive(Debug, PartialEq)]
pub enum IconRenderError {
    UnknownVariant,
    UnsupportedNode,
    UnsupportedAttribute,
}

const ATTRIBUTES: &[&str] = &[
    "d",
    "points",
    "x",
    "y",
    "x1",
    "x2",
    "y1",
    "y2",
    "width",
    "height",
    "rx",
    "ry",
    "cx",
    "cy",
    "r",
    "fill",
    "fill-rule",
    "fill-opacity",
    "stroke",
    "stroke-width",
    "stroke-linecap",
    "stroke-linejoin",
    "stroke-miterlimit",
    "stroke-opacity",
    "stroke-dasharray",
    "stroke-dashoffset",
    "opacity",
];

fn add_attributes(
    tag: &mut VTag,
    attributes: &'static [(&'static str, &'static str)],
) -> Result<(), IconRenderError> {
    for &(key, value) in attributes {
        if !ATTRIBUTES.contains(&key) {
            return Err(IconRenderError::UnsupportedAttribute);
        }
        tag.add_attribute(key, value);
    }
    Ok(())
}

/// Render native SVG virtual nodes. Labels belong to the caller's locale.
pub fn render_icon(
    definition: &'static IconDefinition,
    options: IconOptions<'_>,
) -> Result<Html, IconRenderError> {
    let name = options.variant.unwrap_or(definition.default_variant);
    let variant = definition
        .variants
        .iter()
        .find(|variant| variant.name == name)
        .ok_or(IconRenderError::UnknownVariant)?;
    let mut root = VTag::new("svg");
    add_attributes(&mut root, variant.style)?;
    root.add_attribute("xmlns", "http://www.w3.org/2000/svg");
    let view_box = definition
        .view_box
        .iter()
        .map(ToString::to_string)
        .collect::<Vec<_>>()
        .join(" ");
    root.add_attribute("viewBox", view_box);
    let size = options
        .size
        .map(|value| value.to_string())
        .unwrap_or_else(|| "1em".into());
    let width = options
        .width
        .map(str::to_owned)
        .unwrap_or_else(|| size.clone());
    let height = options.height.map(str::to_owned).unwrap_or(size);
    root.add_attribute("width", width);
    root.add_attribute("height", height);
    let class = format!("dm-icon {}", options.class.unwrap_or_default());
    root.add_attribute("class", class.trim().to_string());
    root.add_attribute("data-icon", definition.id);
    root.add_attribute("data-icon-variant", name.to_owned());
    root.add_attribute("focusable", "false");
    if let Some(label) = options.label {
        root.add_attribute("role", "img");
        root.add_attribute("aria-label", label.to_owned());
    } else if let Some((id, _)) = options.title {
        root.add_attribute("role", "img");
        root.add_attribute("aria-labelledby", id.to_owned());
    } else {
        root.add_attribute("aria-hidden", "true");
    }
    if let Some((id, text)) = options.title {
        root.add_child(html! { <title id={id.to_owned()}>{text.to_owned()}</title> });
    }
    let mut nodes = Vec::new();
    for node in variant.nodes {
        if !matches!(
            node.tag,
            "path" | "line" | "rect" | "circle" | "ellipse" | "polyline" | "polygon"
        ) {
            return Err(IconRenderError::UnsupportedNode);
        }
        let mut tag = VTag::new(node.tag);
        add_attributes(&mut tag, node.attrs)?;
        nodes.push(Html::from(tag));
    }
    if options.rtl && options.mirror.unwrap_or(definition.rtl) {
        let mut group = VTag::new("g");
        let translation = 2. * definition.view_box[0] + definition.view_box[2];
        group.add_attribute(
            "transform",
            format!("translate({translation} 0) scale(-1 1)"),
        );
        for node in nodes {
            group.add_child(node);
        }
        root.add_child(group.into());
    } else {
        for node in nodes {
            root.add_child(node);
        }
    }
    Ok(root.into())
}

/// Static-definition convenience for existing decorative component defaults.
pub fn icon(definition: &'static IconDefinition, size: u16) -> Html {
    render_icon(
        definition,
        IconOptions {
            size: Some(size),
            ..Default::default()
        },
    )
    .expect("generated original icon must have a valid default variant")
}

/// Dynamic lookup is opt-in. Unknown values stay visible and warn once per process.
pub fn icon_by_name(name: &str, options: IconOptions<'_>) -> Html {
    let direct = generated::get(name).or_else(|| {
        if name.contains(':') {
            None
        } else {
            generated::get(&format!("ui:{name}"))
        }
    });
    let role = name.strip_prefix("role:").unwrap_or(name);
    let reference = if direct.is_some() {
        None
    } else {
        generated::ROLES
            .iter()
            .find(|entry| entry.name == role)
            .or_else(|| generated::ALIASES.iter().find(|entry| entry.name == name))
    };
    let definition = direct.or_else(|| reference.and_then(|entry| generated::get(entry.target)));
    if let Some(definition) = definition {
        let options = IconOptions {
            variant: options
                .variant
                .or_else(|| reference.map(|entry| entry.variant)),
            mirror: options
                .mirror
                .or_else(|| reference.map(|entry| entry.direction == "mirror" || definition.rtl)),
            ..options
        };
        if let Ok(result) = render_icon(definition, options) {
            return result;
        }
    }
    static MISSING_REPORTED: AtomicBool = AtomicBool::new(false);
    if !MISSING_REPORTED.swap(true, Ordering::Relaxed) {
        let printable = name.chars().take(160).collect::<String>();
        log::warn!("Original Duskmoon icon or variant could not be resolved: {printable}");
    }
    render_icon(
        &generated::ui::help_circle::ICON,
        IconOptions {
            variant: None,
            ..options
        },
    )
    .expect("missing icon placeholder must be valid")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn selected_state_has_a_real_variant_and_svg_nodes() {
        let star = &generated::ui::star::ICON;
        let outline = star
            .variants
            .iter()
            .find(|variant| variant.name == "outline");
        let solid = star.variants.iter().find(|variant| variant.name == "solid");
        assert_ne!(outline, solid);
        let selected = render_icon(
            star,
            IconOptions {
                variant: Some("solid"),
                ..Default::default()
            },
        );
        assert!(matches!(selected, Ok(Html::VTag(_))));
        let missing = render_icon(
            star,
            IconOptions {
                variant: Some("missing"),
                ..Default::default()
            },
        );
        assert_eq!(missing.unwrap_err(), IconRenderError::UnknownVariant);
    }
}
