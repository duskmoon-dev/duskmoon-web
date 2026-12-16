/** Full registry is opt-in; the static DmIcon/root entry never imports this file. */
import React, { forwardRef } from "react";
import { resolveIcon } from "@duskmoon-dev/icons/registry";
import missing from "@duskmoon-dev/icons/ui/help-circle";
import { DmIcon } from "./DmIcon";
import type { DmIconProps } from "./DmIcon";

export interface DmIconByNameProps extends Omit<DmIconProps, "icon"> {
  name: string;
}

const reported = new Set<string>();
function reportMissing(name: string, variant?: string) {
  const key = `${name}:${variant ?? "default"}`;
  if (reported.has(key) || reported.size >= 64) return;
  reported.add(key);
  console.warn(
    `[Duskmoon icons] Unknown icon or variant: ${key.slice(0, 160)}`,
  );
}

export const DmIconByName = forwardRef<SVGSVGElement, DmIconByNameProps>(
  function DmIconByName({ name, variant, mirror, ...props }, ref) {
    const resolved = resolveIcon(name, variant);
    if (!resolved) {
      reportMissing(name, variant);
      return (
        <DmIcon {...props} ref={ref} icon={missing} data-icon-missing={name} />
      );
    }
    return (
      <DmIcon
        {...props}
        ref={ref}
        icon={resolved.icon}
        variant={resolved.variant}
        mirror={mirror ?? resolved.mirror}
      />
    );
  },
);

export { resolveIcon };
