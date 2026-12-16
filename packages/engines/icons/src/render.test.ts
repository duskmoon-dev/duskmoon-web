import { describe, expect, test } from "bun:test";
import { iconSvg, iconMirrorTransform, reactSvgAttributes } from "./render";
import { resolveIcon } from "./registry";
import star from "./generated/ui/star";
import close from "./generated/ui/close";
import enable from "./generated/ui/enable";
import disable from "./generated/ui/disable";
import type { IconDefinition } from "./generated/types";

describe("original icon adapter", () => {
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
