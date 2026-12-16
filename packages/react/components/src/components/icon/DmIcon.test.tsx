import React, { createRef } from "react";
import { describe, expect, test, spyOn } from "bun:test";
import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { DmIcon } from "./DmIcon";
import { DmIconByName } from "./registry";
import star from "@duskmoon-dev/icons/ui/star";
import arrow from "@duskmoon-dev/icons/ui/arrow-right";

describe("DmIcon", () => {
  test("renders ordinary SVG nodes with currentColor and forwards a ref", () => {
    const ref = createRef<SVGSVGElement>();
    const { container } = render(
      <DmIcon ref={ref} icon={star} size={20} className="custom" />,
    );
    expect(ref.current).toBe(container.querySelector("svg"));
    expect(ref.current?.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(ref.current?.getAttribute("aria-hidden")).toBe("true");
    expect(ref.current?.getAttribute("fill")).toBe("none");
    expect(ref.current?.getAttribute("stroke")).toBe("currentColor");
    expect(ref.current?.querySelector("polygon")).not.toBeNull();
    expect(ref.current?.getAttribute("class")).toContain("custom");
  });

  test("SSR title IDs are unique within a tree and stable across matching renders", () => {
    const tree = (
      <>
        <DmIcon icon={star} title="收藏" />
        <DmIcon icon={star} title="评分" />
      </>
    );
    const html = renderToString(tree);
    expect(renderToString(tree)).toBe(html);
    const ids = [...html.matchAll(/<title id="([^"]+)"/g)].map(
      (match) => match[1],
    );
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    for (const id of ids) expect(html).toContain(`aria-labelledby="${id}"`);
    expect(html).not.toContain("aria-hidden");
  });

  test("named and decorative modes do not infer an English name from the ID", () => {
    const { rerender, container } = render(
      <DmIcon icon={star} label="收藏" variant="solid" />,
    );
    expect(screen.getByRole("img", { name: "收藏" }).getAttribute("fill")).toBe(
      "currentColor",
    );
    rerender(<DmIcon icon={star} decorative title="unused" />);
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
    expect(container.querySelector("title")).toBeNull();
  });

  test("direction only mirrors the selected semantic policy", () => {
    const { container, rerender } = render(
      <DmIcon icon={arrow} direction="rtl" mirror />,
    );
    expect(container.querySelector("g")?.getAttribute("transform")).toBe(
      "translate(24 0) scale(-1 1)",
    );
    rerender(<DmIcon icon={arrow} direction="rtl" mirror={false} />);
    expect(container.querySelector("g")).toBeNull();
  });

  test("dynamic missing names are visible and diagnosed once", () => {
    const warning = spyOn(console, "warn").mockImplementation(() => {});
    try {
      const { container, rerender } = render(
        <DmIconByName name="missing-test-icon" />,
      );
      expect(container.querySelector("svg")?.getAttribute("data-icon")).toBe(
        "ui:help-circle",
      );
      expect(
        container.querySelector("svg")?.getAttribute("data-icon-missing"),
      ).toBe("missing-test-icon");
      rerender(<DmIconByName name="missing-test-icon" />);
      expect(warning).toHaveBeenCalledTimes(1);
    } finally {
      warning.mockRestore();
    }
  });
});
