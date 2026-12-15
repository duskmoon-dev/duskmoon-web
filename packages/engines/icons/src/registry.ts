/** Explicit opt-in dynamic registry. Static consumers should import ui/<name>. */
import { icons, aliases, roles } from "./generated/registry.js";
import { resolveIconReference } from "./generated/resolve.js";
import type { IconDefinition } from "./generated/types.js";

export interface ResolvedIcon {
  icon: IconDefinition;
  variant: string;
  mirror: boolean;
}

export function resolveIcon(name: string, variant?: string): ResolvedIcon | undefined {
  const reference = resolveIconReference(name, variant);
  if (!reference) return undefined;
  const icon = icons[reference.target];
  return {
    icon,
    variant: reference.variant,
    mirror: reference.direction === "mirror" || icon.rtl === "mirror",
  };
}

export { icons, aliases, roles };
