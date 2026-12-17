/**
 * Web owns each package target. The design checkout supplies a validated
 * in-memory catalog of the original SVGs, roles and metadata.
 */
const banner = "// GENERATED FROM DUSKMOON SVG + YAML — DO NOT EDIT\n";
const q = (value) => JSON.stringify(value);
const snakeName = (value) => value.replaceAll("-", "_");
const rustFloat = (value) =>
  Number.isInteger(value) ? `${value}.0` : String(value);
function stableJSON(value, pretty = false) {
  return JSON.stringify(
    value,
    (_, entry) => {
      if (entry && typeof entry === "object" && !Array.isArray(entry)) {
        return Object.fromEntries(
          Object.keys(entry)
            .sort()
            .map((key) => [key, entry[key]]),
        );
      }
      return entry;
    },
    pretty ? 2 : undefined,
  );
}

const tsTypes =
  banner +
  [
    "export type IconAttribute = string | number;",
    "export type IconNode = Readonly<{ tag: 'path' | 'line' | 'rect' | 'circle' | 'ellipse' | 'polyline' | 'polygon'; attrs: Readonly<Record<string, IconAttribute>> }>;",
    "export type IconVariant = Readonly<{ style: Readonly<Record<string, IconAttribute>>; nodes: readonly IconNode[]; svg: string }>;",
    "export type IconDefinition = Readonly<{ id: string; category: string; labels: Readonly<Record<string, string>>; phase?: 'P0' | 'P1' | 'brand'; viewBox: readonly [number, number, number, number]; rtl: 'none' | 'mirror'; status: string; defaultVariant: string; variants: Readonly<Record<string, IconVariant>> }>;",
    "export type IconReference = Readonly<{ target: string; variant: string; direction: 'none' | 'mirror' }>;",
    "",
  ].join("\n");
function emitTypeScript({ icons, aliases, roles }, out) {
  out["types.ts"] = tsTypes;
  out["names.ts"] =
    banner +
    "export const iconNames = " +
    stableJSON(
      icons.map((icon) => icon.id),
      true,
    ) +
    " as const;\nexport type IconName = typeof iconNames[number];\n";
  out["aliases.ts"] =
    banner +
    "import type { IconReference } from './types.js';\nexport const aliases: Readonly<Record<string, IconReference>> = " +
    stableJSON(aliases, true) +
    ";\n";
  out["roles.ts"] =
    banner +
    "import type { IconReference } from './types.js';\nexport const roles: Readonly<Record<string, IconReference>> = " +
    stableJSON(roles, true) +
    ";\n";
  const available = Object.fromEntries(
    icons.map((icon) => [
      icon.id,
      {
        defaultVariant: icon.defaultVariant,
        variants: Object.keys(icon.variants),
      },
    ]),
  );
  out["resolve.ts"] =
    banner +
    [
      "import type { IconReference } from './types.js';",
      "import { aliases } from './aliases.js';",
      "import { roles } from './roles.js';",
      "const available: Readonly<Record<string, { readonly defaultVariant: string; readonly variants: readonly string[] }>> = " +
        stableJSON(available, true) +
        ";",
      "export function resolveIconReference(name: string, variant?: string): IconReference | undefined {",
      "  const canonical = name.includes(':') ? name : 'ui:' + name;",
      "  const roleName = name.startsWith('role:') ? name.slice(5) : name;",
      '  const reference = Object.hasOwn(available, canonical) ? { target: canonical, variant: available[canonical].defaultVariant, direction: "none" as const } : Object.hasOwn(roles,roleName) ? roles[roleName] : Object.hasOwn(aliases,name) ? aliases[name] : undefined;',
      "  if (!reference) return undefined;",
      "  const selected = variant ?? reference.variant;",
      "  return available[reference.target].variants.includes(selected) ? { ...reference, variant: selected } : undefined;",
      "}",
      "",
    ].join("\n");
  out["index.ts"] =
    banner +
    [
      "export type { IconAttribute, IconNode, IconVariant, IconDefinition, IconReference } from './types.js';",
      "export { iconNames } from './names.js';",
      "export type { IconName } from './names.js';",
      "export { aliases } from './aliases.js';",
      "export { roles } from './roles.js';",
      "export { resolveIconReference } from './resolve.js';",
      "",
    ].join("\n");
  const imports = icons.map(
    (icon, index) =>
      "import icon" +
      index +
      " from " +
      q("./" + icon.id.replace(":", "/") + ".js") +
      ";",
  );
  out["registry.ts"] =
    banner +
    [
      "import type { IconDefinition } from './types.js';",
      ...imports,
      "export { aliases } from './aliases.js';",
      "export { roles } from './roles.js';",
      "export { resolveIconReference } from './resolve.js';",
      "export const icons: Readonly<Record<string, IconDefinition>> = {",
      ...icons.map((icon, index) => "  " + q(icon.id) + ": icon" + index + ","),
      "};",
      "export function getIcon(id: string): IconDefinition | undefined { return Object.hasOwn(icons,id) ? icons[id] : undefined; }",
      "",
    ].join("\n");
  for (const icon of icons) {
    out[icon.id.replace(":", "/") + ".ts"] =
      banner +
      "import type { IconDefinition } from '../types.js';\nexport const icon: IconDefinition = " +
      stableJSON(icon, true) +
      ";\nexport default icon;\n";
  }
}

function elixir(value) {
  if (value === null || value === undefined) return "nil";
  if (typeof value === "string") return q(value).replaceAll("#{", "\\#{");
  if (typeof value === "number" || typeof value === "boolean")
    return String(value);
  if (Array.isArray(value)) return "[" + value.map(elixir).join(", ") + "]";
  return (
    "%{" +
    Object.keys(value)
      .sort()
      .map((key) => elixir(key) + " => " + elixir(value[key]))
      .join(", ") +
    "}"
  );
}
function emitElixir(bundle) {
  return [
    "# GENERATED FROM DUSKMOON SVG + YAML — DO NOT EDIT",
    "defmodule Duskmoon.Icons.Generated do",
    '  @moduledoc "Generated original icon data. All public map keys are strings."',
    "  @icons " +
      elixir(Object.fromEntries(bundle.icons.map((icon) => [icon.id, icon]))),
    "  @aliases " + elixir(bundle.aliases),
    "  @roles " + elixir(bundle.roles),
    "  @metadata " +
      elixir({
        schemaVersion: bundle.schemaVersion,
        catalogVersion: bundle.catalogVersion,
        generatorVersion: bundle.generatorVersion,
        contentHash: bundle.contentHash,
        sourceHash: bundle.sourceHash,
      }),
    "  def all, do: @icons",
    "  def icons, do: @icons",
    "  def get(id) when is_binary(id), do: Map.get(@icons, id)",
    "  def get(_), do: nil",
    "  def aliases, do: @aliases",
    "  def roles, do: @roles",
    "  def metadata, do: @metadata",
    "  def resolve(name, variant \\\\ nil)",
    "  def resolve(name, variant) when is_binary(name) and (is_nil(variant) or is_binary(variant)) do",
    '    canonical = if String.contains?(name, ":"), do: name, else: "ui:" <> name',
    '    role = String.replace_prefix(name, "role:", "")',
    "    reference = cond do",
    '      Map.has_key?(@icons, canonical) -> %{"target" => canonical, "variant" => @icons[canonical]["defaultVariant"], "direction" => "none"}',
    "      Map.has_key?(@roles, role) -> @roles[role]",
    "      Map.has_key?(@aliases, name) -> @aliases[name]",
    "      true -> nil",
    "    end",
    "    if reference do",
    '      selected = variant || reference["variant"]',
    '      if Map.has_key?(@icons[reference["target"]]["variants"], selected), do: Map.put(reference, "variant", selected), else: nil',
    "    end",
    "  end",
    "  def resolve(_, _), do: nil",
    "end",
    "",
  ].join("\n");
}

const rustTypes =
  banner +
  [
    "#[derive(Debug, Clone, Copy, PartialEq)]",
    "pub struct IconNode { pub tag: &'static str, pub attrs: &'static [(&'static str, &'static str)] }",
    "#[derive(Debug, Clone, Copy, PartialEq)]",
    "pub struct IconVariant { pub name: &'static str, pub style: &'static [(&'static str, &'static str)], pub nodes: &'static [IconNode], pub svg: &'static str }",
    "#[derive(Debug, Clone, Copy, PartialEq)]",
    "pub struct IconDefinition { pub id: &'static str, pub view_box: [f64; 4], pub rtl: bool, pub status: &'static str, pub default_variant: &'static str, pub variants: &'static [IconVariant] }",
    "#[derive(Debug, Clone, Copy, PartialEq)]",
    "pub struct IconAlias { pub name: &'static str, pub target: &'static str, pub variant: &'static str, pub direction: &'static str }",
    "",
  ].join("\n");
function rustAttrs(attrs) {
  return (
    "&[" +
    Object.keys(attrs)
      .sort()
      .map((key) => "(" + q(key) + ", " + q(String(attrs[key])) + ")")
      .join(", ") +
    "]"
  );
}
function rustVariant(name, variant) {
  return (
    "IconVariant { name: " +
    q(name) +
    ", style: " +
    rustAttrs(variant.style) +
    ", nodes: &[" +
    variant.nodes
      .map(
        (node) =>
          "IconNode { tag: " +
          q(node.tag) +
          ", attrs: " +
          rustAttrs(node.attrs) +
          " }",
      )
      .join(", ") +
    "], svg: " +
    q(variant.svg) +
    " }"
  );
}
function rustAliases(name, aliases) {
  return (
    "pub static " +
    name +
    ": &[IconAlias] = &[\n" +
    Object.entries(aliases)
      .map(
        ([key, ref]) =>
          "  IconAlias { name: " +
          q(key) +
          ", target: " +
          q(ref.target) +
          ", variant: " +
          q(ref.variant) +
          ", direction: " +
          q(ref.direction) +
          " },",
      )
      .join("\n") +
    "\n];\n"
  );
}
function emitRust({ icons, aliases, roles }, out) {
  out["types.rs"] = rustTypes;
  const namespaces = ["ui", "brand"].filter((namespace) =>
    icons.some((icon) => icon.id.startsWith(namespace + ":")),
  );
  out["mod.rs"] =
    banner +
    [
      "pub mod types;",
      ...namespaces.map(
        (namespace) =>
          "pub mod " +
          namespace +
          " {\n" +
          icons
            .filter((icon) => icon.id.startsWith(namespace + ":"))
            .map(
              (icon) => "  pub mod " + snakeName(icon.id.split(":")[1]) + ";",
            )
            .join("\n") +
          "\n}",
      ),
      "pub mod registry;",
      "pub use self::types::{IconAlias, IconDefinition, IconNode, IconVariant};",
      "pub use self::registry::{get, ICONS, ALIASES, ROLES};",
      "",
    ].join("\n");
  out["registry.rs"] =
    banner +
    [
      "use super::types::{IconAlias, IconDefinition};",
      "pub static ICONS: &[&IconDefinition] = &[",
      ...icons.map(
        (icon) =>
          "  &super::" +
          icon.id.split(":")[0] +
          "::" +
          snakeName(icon.id.split(":")[1]) +
          "::ICON,",
      ),
      "];",
      rustAliases("ALIASES", aliases),
      rustAliases("ROLES", roles),
      "pub fn get(id: &str) -> Option<&'static IconDefinition> { ICONS.iter().copied().find(|icon| icon.id == id) }",
      "",
    ].join("\n");
  for (const icon of icons) {
    out[icon.id.replace(":", "/").replaceAll("-", "_") + ".rs"] =
      banner +
      [
        "use super::super::types::{IconDefinition, IconNode, IconVariant};",
        "pub static ICON: IconDefinition = IconDefinition {",
        "  id: " + q(icon.id) + ",",
        "  view_box: [" + icon.viewBox.map(rustFloat).join(", ") + "],",
        "  rtl: " + String(icon.rtl === "mirror") + ",",
        "  status: " + q(icon.status) + ",",
        "  default_variant: " + q(icon.defaultVariant) + ",",
        "  variants: &[" +
          Object.entries(icon.variants)
            .map(([name, variant]) => rustVariant(name, variant))
            .join(", ") +
          "],",
        "};",
        "",
      ].join("\n");
  }
}

function emitSelect({ icons }, targets) {
  // Native select backgrounds cannot inherit page currentColor through a data URL.
  // Use original geometry with the existing neutral affordance color; the origin
  // SVG and all other adapter output retain currentColor.
  const selectSvg = icons.find((icon) => icon.id === "ui:chevron-down")
    ?.variants.outline?.svg;
  if (!selectSvg)
    throw new Error(
      "Missing original chevron-down SVG for native select affordance",
    );
  const dataUrl = `url("data:image/svg+xml,${encodeURIComponent(selectSvg.replaceAll("currentColor", "#6b7280").trim())}")`;
  targets.set(
    "packages/css/core/src/icons/select.ts",
    Buffer.from(
      `// Generated by scripts/icons/sync.mjs from the pinned original design catalog.\nexport const originalSelectBackground = ${JSON.stringify(dataUrl)};\n`,
    ),
  );
  targets.set(
    "packages/css/core/src/icons/select.css",
    Buffer.from(
      `/* Generated from original ui:chevron-down; do not edit geometry here. */\n:where(.select) { --dm-original-select-arrow: ${dataUrl}; }\n`,
    ),
  );
}

export const artworkNotices = new Set([
  "packages/engines/icons/ICON-LICENSE.md",
  "packages/css/core/ICON-LICENSE.md",
  "phoenix/apps/duskmoon_icons/ICON-LICENSE.md",
  "yew/packages/icons/ICON-LICENSE.md",
]);

function emitArtworkNotices({ uiArtworkLicense }, targets) {
  const { spdx, url, source, credit } = uiArtworkLicense ?? {};
  if (
    spdx !== "CC-BY-NC-ND-4.0" ||
    url !== "https://creativecommons.org/licenses/by-nc-nd/4.0/" ||
    !source ||
    !credit
  ) {
    throw new Error("Review the design UI artwork license before syncing");
  }
  for (const path of artworkNotices) {
    const usage = path.startsWith("packages/css/core/")
      ? "The native select arrow embeds ui:chevron-down as an SVG data URL.\nIts currentColor is resolved to #6b7280 for use as a CSS background."
      : "This package encodes the original UI artwork as SVG strings and drawing data.";
    targets.set(
      path,
      Buffer.from(`# Duskmoon UI icon artwork

[${spdx}](${url}) · [Duskmoon UI icons](${source}) by ${credit}

${usage}

When sharing under this license, credit the source, retain the notices and
license link, and indicate any changes. Only noncommercial use is permitted.
Do not distribute adapted artwork. The [full terms](${url}legalcode.en) govern.

This notice covers UI artwork only. Package code has separate terms.
It grants no rights to brand drafts, product marks or trademarks.
`),
    );
  }
}

export function emitPackages(catalog) {
  if (catalog.schemaVersion !== 1 || !Array.isArray(catalog.icons))
    throw new Error("Unsupported design catalog");
  const targets = new Map();
  emitArtworkNotices(catalog, targets);
  const typescript = {};
  const rust = {};
  emitTypeScript(catalog, typescript);
  emitRust(catalog, rust);
  for (const [file, code] of Object.entries(typescript))
    targets.set(
      "packages/engines/icons/src/generated/" + file,
      Buffer.from(code),
    );
  for (const [file, code] of Object.entries(rust))
    targets.set("yew/packages/icons/src/generated/" + file, Buffer.from(code));
  targets.set(
    "phoenix/apps/duskmoon_icons/lib/duskmoon/icons/generated.ex",
    Buffer.from(emitElixir(catalog)),
  );
  emitSelect(catalog, targets);
  return targets;
}
