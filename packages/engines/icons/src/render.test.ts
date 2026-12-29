import { describe, expect, test } from "bun:test";
import { iconSvg, iconMirrorTransform, reactSvgAttributes } from "./render";
import { icons, resolveIcon } from "./registry";
import gsmlgDev from "./generated/brand/gsmlg-dev";
import gsmlgDevLockup from "./generated/brand/gsmlg-dev-lockup";
import samgita from "./generated/brand/samgita";
import star from "./generated/ui/star";
import close from "./generated/ui/close";
import enable from "./generated/ui/enable";
import disable from "./generated/ui/disable";
import type { IconDefinition } from "./generated/types";

describe("original icon adapter", () => {
  test("distinguishes organizations, products and components without guessing the namespace", () => {
    for (const name of [
      "gsmlg-dev", "gsmlg-app", "gsmlg-opt", "gsmlg-ci", "gsmlg-games",
      "duskmoon", "gao-os", "gaoos", "gsmlg", "duskmoon-icons",
      "duskmoon-code-engine", "duskmoon-visualization", "backplane-host-agent",
    ]) {
      const id = "brand:" + name;
      const result = resolveIcon(id);
      expect(result?.icon.id).toBe(id);
      expect(result?.variant).toBe("mark");
      expect(result?.mirror).toBe(false);
    }
    expect(resolveIcon("gsmlg-dev")).toBeUndefined();
    expect(resolveIcon("brand:gsmlg-dev")?.icon).toBe(gsmlgDev);
    expect(resolveIcon("brand:samgita", "small")).toEqual({
      icon: samgita, variant: "small", mirror: false,
    });
    expect(resolveIcon("brand:gsmlg-dev", "outline")).toBeUndefined();
    expect(resolveIcon("brand:yellow-dog", "alternative")?.variant).toBe("alternative");
    expect(resolveIcon("artwork:gsmlg-dev-banner")).toBeUndefined();
  });

  test("renders every brand variant without mirroring, including wide lockups", () => {
    const brands = Object.values(icons).filter(icon => icon.id.startsWith("brand:"));
    expect(brands.length).toBeGreaterThanOrEqual(145);
    for (const icon of brands) {
      for (const variant of Object.keys(icon.variants)) {
        expect(resolveIcon(icon.id, variant)?.icon).toBe(icon);
        const svg = iconSvg(icon, { direction: "rtl", variant });
        expect(svg).toContain('viewBox="' + icon.viewBox.join(" ") + '"');
        expect(svg).not.toContain("scale(-1");
      }
    }
    expect(iconSvg(gsmlgDev, { variant: "mono" })).toContain('fill="currentColor"');
    expect(iconSvg(gsmlgDev, { variant: "reversed" })).toContain('fill="#ffffff"');
    expect(iconSvg(gsmlgDev, { variant: "small" })).not.toBe(iconSvg(gsmlgDev));
    expect(samgita.variants.small.nodes).not.toEqual(samgita.variants.mark.nodes);
    expect(gsmlgDevLockup.viewBox[2]).toBeGreaterThan(gsmlgDevLockup.viewBox[3]);
    expect(iconSvg(gsmlgDevLockup, { label: "GSMLG.DEV" })).toContain('aria-label="GSMLG.DEV"');
  });

  test("a static brand import leaves other brands and UI glyphs out of the bundle", async () => {
    const bundle = await Bun.build({
      entrypoints: [import.meta.dir + "/generated/brand/gsmlg-dev.ts"],
      target: "browser",
      minify: true,
    });
    expect(bundle.success).toBe(true);
    const text = await bundle.outputs[0].text();
    expect(text).toContain("brand:gsmlg-dev");
    expect(text).not.toContain("brand:gsmlg-app");
    expect(text).not.toContain("ui:close");
  });

  test("keeps outline and selected solid geometry/styles explicit", () => {
    const outline = iconSvg(star);
    const selected = iconSvg(star, { variant: "solid" });
    expect(outline).toContain('viewBox="0 0 24 24"');
    expect(outline).toContain('fill="none"');
    expect(outline).toContain('stroke="currentColor"');
    expect(selected).toContain('fill="currentColor"');
    expect(selected).not.toEqual(outline);
    expect(() => iconSvg(close, { variant: "unavailable" })).toThrow(
      RangeError,
    );
  });

  test("keeps accessible names local and escapes caller text", () => {
    expect(iconSvg(close)).toContain('aria-hidden="true"');
    const named = iconSvg(close, { label: '关闭 "窗口" & 返回' });
    expect(named).toContain('aria-label="关闭 &quot;窗口&quot; &amp; 返回"');
    expect(named).not.toContain('aria-hidden="true"');
    expect(named).toContain('role="img"');
  });

  test("mirrors relative to rectangular and offset viewBoxes", () => {
    const rectangular = {
      ...close,
      viewBox: [4, 2, 96, 24],
      rtl: "mirror",
    } as IconDefinition;
    expect(iconMirrorTransform(rectangular)).toEqual(
      "translate(104 0) scale(-1 1)",
    );
    expect(iconSvg(rectangular, { direction: "rtl" })).toContain(
      'transform="translate(104 0) scale(-1 1)"',
    );
    expect(
      iconSvg(rectangular, { direction: "rtl", mirror: false }),
    ).not.toContain("transform=");
  });

  test("validates node attributes and converts React native attribute spelling", () => {
    expect(
      reactSvgAttributes({ "stroke-width": 1.8, "fill-rule": "evenodd", "stroke-dasharray": "2 3", "stroke-dashoffset": 1 }),
    ).toEqual({ strokeWidth: 1.8, fillRule: "evenodd", strokeDasharray: "2 3", strokeDashoffset: 1 });
    expect(() => reactSvgAttributes({ href: "untrusted" })).toThrow(TypeError);
    const invalid = {
      ...close,
      variants: {
        outline: {
          ...close.variants.outline,
          nodes: [{ tag: "foreignObject", attrs: {} }],
        },
      },
    } as unknown as IconDefinition;
    expect(() => iconSvg(invalid)).toThrow(TypeError);
  });

  test("keeps scoped semantics and selected aliases distinct", () => {
    expect(resolveIcon("action.close")?.icon.id).toBe("ui:close");
    expect(resolveIcon("role:action.close")?.icon.id).toBe("ui:close");
    expect(resolveIcon("action.delete")?.icon.id).toBe("ui:trash");
    expect(resolveIcon("mdi:star")?.variant).toBe("solid");
    expect(resolveIcon("remove")).toBeUndefined();
    expect(resolveIcon("missing-name")).toBeUndefined();
    for (const name of ["constructor", "toString", "__proto__"]) {
      expect(resolveIcon(name)).toBeUndefined();
    }
    expect(resolveIcon("ui:star", "missing-variant")).toBeUndefined();
  });

  test("keeps enable and disable actions distinct in both text directions", () => {
    for (const [name, icon] of Object.entries({ enable, disable })) {
      expect(icon.id).toBe(`ui:${name}`);
      const role = `action.${name}`;
      const expected = { icon, variant: "outline", mirror: false };
      for (const key of [name, icon.id, role, `role:${role}`]) {
        expect(resolveIcon(key)).toEqual(expected);
      }
      expect(resolveIcon(role, "solid")?.variant).toBe("solid");
      for (const variant of ["outline", "solid"]) {
        expect(iconSvg(icon, { variant, direction: "rtl" })).toBe(
          iconSvg(icon, { variant, direction: "ltr" }),
        );
      }
    }
    for (const variant of ["outline", "solid"]) {
      expect(enable.variants[variant].nodes).not.toEqual(
        disable.variants[variant].nodes,
      );
    }
  });

  test("one static icon bundles without a dynamic registry or another icon", async () => {
    const bundle = await Bun.build({
      entrypoints: [import.meta.dir + "/generated/ui/close.ts"],
      target: "browser",
      minify: true,
    });
    expect(bundle.success).toBe(true);
    const text = await bundle.outputs[0].text();
    expect(text).toContain("ui:close");
    expect(text).not.toContain("ui:star");
    expect(text.length).toBeLessThan(4000);
  });
});
