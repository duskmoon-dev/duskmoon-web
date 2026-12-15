import React, { createElement, forwardRef, useId } from "react";
import {
  iconMirrorTransform,
  iconVariant,
  reactSvgAttributes,
} from "@duskmoon-dev/icons";
import type { IconDefinition } from "@duskmoon-dev/icons";

export interface DmIconProps extends Omit<
  React.SVGProps<SVGSVGElement>,
  "children" | "dangerouslySetInnerHTML"
> {
  /** Import one original definition from @duskmoon-dev/icons/ui/<name>. */
  icon: IconDefinition;
  variant?: string;
  size?: number | string;
  /** A localized accessible name. No canonical ID is used as an implicit label. */
  label?: string;
  title?: string;
  titleId?: string;
  decorative?: boolean;
  direction?: "ltr" | "rtl";
  /** Used by semantic role resolvers; physical arrows need not mirror. */
  mirror?: boolean;
}

const supportedTags = new Set([
  "path",
  "line",
  "rect",
  "circle",
  "ellipse",
  "polyline",
  "polygon",
]);

/** Pure SVG node adapter. Existing ReactNode icon slots remain unchanged. */
export const DmIcon = forwardRef<SVGSVGElement, DmIconProps>(function DmIcon(
  {
    icon,
    variant,
    size = "1em",
    width,
    height,
    label,
    title,
    titleId,
    decorative,
    direction,
    mirror,
    className,
    ...rest
  },
  ref,
) {
  // Always call useId, including decorative renders, so server/client trees agree.
  const generatedId = useId();
  const id = titleId ?? `${generatedId}-icon-title`;
  const selected = iconVariant(icon, variant);
  const named = Boolean(
    label || title || rest["aria-label"] || rest["aria-labelledby"],
  );
  const hidden = decorative ?? !named;
  const content = selected.nodes.map(({ tag, attrs }, index) => {
    if (!supportedTags.has(tag))
      throw new TypeError(`Unsupported icon node: ${tag}`);
    return createElement(tag, { ...reactSvgAttributes(attrs), key: index });
  });
  const mirrored = direction === "rtl" && (mirror ?? icon.rtl === "mirror");

  return (
    <svg
      {...reactSvgAttributes(selected.style)}
      {...rest}
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={icon.viewBox.join(" ")}
      width={width ?? size}
      height={height ?? size}
      className={["dm-icon", className].filter(Boolean).join(" ")}
      data-icon={icon.id}
      data-icon-variant={variant ?? icon.defaultVariant}
      focusable="false"
      aria-hidden={hidden ? true : undefined}
      aria-label={hidden ? undefined : (label ?? rest["aria-label"])}
      aria-labelledby={
        hidden
          ? undefined
          : (rest["aria-labelledby"] ?? (!label && title ? id : undefined))
      }
      role={hidden ? undefined : (rest.role ?? "img")}
    >
      {!hidden && title ? <title id={id}>{title}</title> : null}
      {mirrored ? (
        <g transform={iconMirrorTransform(icon)}>{content}</g>
      ) : (
        content
      )}
    </svg>
  );
});

DmIcon.displayName = "DmIcon";
