import type { IconDefinition, IconVariant } from "./generated/types.js";

export interface IconSvgOptions {
  variant?: string;
  size?: number | string;
  width?: number | string;
  height?: number | string;
  className?: string;
  part?: string;
  color?: string;
  label?: string;
  id?: string;
  direction?: "ltr" | "rtl";
  mirror?: boolean;
}

const tags = new Set([
  "path",
  "line",
  "rect",
  "circle",
  "ellipse",
  "polyline",
  "polygon",
]);
const allowed = new Set([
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
]);

/** A requested missing variant is an error; it must not silently lose selection state. */
export function iconVariant(
  icon: IconDefinition,
  variant = icon.defaultVariant,
): IconVariant {
  const result = icon.variants[variant];
  if (!result)
    throw new RangeError(`Unknown variant ${variant} for ${icon.id}`);
  return result;
}

export function iconMirrorTransform(icon: IconDefinition): string {
  const [x, , width] = icon.viewBox;
  return `translate(${2 * x + width} 0) scale(-1 1)`;
}

const reactAttributeNames: Record<string, string> = {
  "fill-rule": "fillRule",
  "fill-opacity": "fillOpacity",
  "stroke-width": "strokeWidth",
  "stroke-linecap": "strokeLinecap",
  "stroke-linejoin": "strokeLinejoin",
  "stroke-miterlimit": "strokeMiterlimit",
  "stroke-opacity": "strokeOpacity",
  "stroke-dasharray": "strokeDasharray",
  "stroke-dashoffset": "strokeDashoffset",
};

/** Convert the finite generated SVG vocabulary, never arbitrary HTML/event attributes. */
export function reactSvgAttributes(
  attrs: Readonly<Record<string, string | number>>,
) {
  return Object.fromEntries(
    Object.entries(attrs).map(([key, value]) => {
      if (!allowed.has(key))
        throw new TypeError(`Unsupported icon attribute: ${key}`);
      return [reactAttributeNames[key] ?? key, value];
    }),
  );
}

function escape(value: string | number): string {
  return String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c]!,
  );
}

function attributes(
  values: Readonly<Record<string, string | number | undefined>>,
): string {
  return Object.entries(values)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ` ${key}="${escape(value!)}"`)
    .join("");
}

/** HTML-string adapter for existing Elements render() methods. No runtime DOM or network. */
export function iconSvg(
  icon: IconDefinition,
  options: IconSvgOptions = {},
): string {
  const variant = iconVariant(icon, options.variant);
  for (const key of Object.keys(variant.style)) {
    if (!allowed.has(key))
      throw new TypeError(`Unsupported icon style attribute: ${key}`);
  }
  const content = variant.nodes
    .map(({ tag, attrs }) => {
      if (!tags.has(tag)) throw new TypeError(`Unsupported icon node: ${tag}`);
      for (const key of Object.keys(attrs)) {
        if (!allowed.has(key))
          throw new TypeError(`Unsupported icon attribute: ${key}`);
      }
      return `<${tag}${attributes(attrs)}/>`;
    })
    .join("");
  const mirror =
    options.direction === "rtl" && (options.mirror ?? icon.rtl === "mirror");
  const body = mirror
    ? `<g transform="${iconMirrorTransform(icon)}">${content}</g>`
    : content;
  return `<svg${attributes({
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: icon.viewBox.join(" "),
    ...variant.style,
    width: options.width ?? options.size ?? "1em",
    height: options.height ?? options.size ?? "1em",
    class: ["dm-icon", options.className].filter(Boolean).join(" "),
    id: options.id,
    color: options.color,
    part: options.part,
    "data-icon": icon.id,
    "data-icon-variant": options.variant ?? icon.defaultVariant,
    "aria-hidden": options.label ? undefined : "true",
    "aria-label": options.label,
    role: options.label ? "img" : undefined,
    focusable: "false",
  })}>${body}</svg>`;
}
