import React, { useState } from "react";
import { describe, expect, test } from "bun:test";
import { fireEvent, render, screen, within } from "@testing-library/react";
import {
  JsonSchemaForm,
  compileForm,
  widgetNames,
  type FormErrors,
  type FormValue,
  type RenderableSchema,
} from "./index";

const schema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  type: "object",
  additionalProperties: false,
  required: ["name"],
  properties: {
    name: { type: "string", title: "Name", minLength: 1 },
    age: { type: "integer", title: "Age", minimum: 0 },
    active: { type: "boolean", title: "Active" },
  },
} satisfies RenderableSchema;

describe("published JSON Schema form contract", () => {
  test.each(["schema", "compiled"] as const)(
    "applies className to the native form with %s input",
    (source) => {
      const input =
        source === "schema" ? { schema } : { compiled: compileForm(schema) };
      const { container, rerender } = render(
        <JsonSchemaForm
          {...input}
          className="space-y-6 custom-form"
          onSubmit={() => {}}
        />,
      );
      const form = container.querySelector("form")!;
      expect(form.className).toBe(
        "form form-vertical schema-form space-y-6 custom-form",
      );
      expect(form.parentElement?.className).toBe("schema-form-container");

      rerender(<JsonSchemaForm {...input} onSubmit={() => {}} />);
      expect(form.className).toBe("form form-vertical schema-form");
    },
  );

  test("accepts a schema and submits typed JSON without mutating defaults", () => {
    const defaultValue: FormValue = { name: "Ada", active: true };
    let submitted: FormValue | undefined;
    render(
      <JsonSchemaForm
        schema={schema}
        className="space-y-6"
        defaultValue={defaultValue}
        onSubmit={(next) => {
          submitted = next;
        }}
      />,
    );
    fireEvent.change(screen.getByRole("spinbutton", { name: "Age" }), {
      target: { value: "37" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(submitted).toEqual({ name: "Ada", age: 37, active: true });
    expect(defaultValue).toEqual({ name: "Ada", active: true });
  });

  test("controlled edits notify the owner and render only the supplied value", () => {
    const value: FormValue = { name: "Ada" };
    let changed: FormValue | undefined;
    const props = {
      schema,
      value,
      onChange: (next: FormValue) => {
        changed = next;
      },
      onSubmit: () => {},
    };
    const { rerender } = render(<JsonSchemaForm {...props} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), {
      target: { value: "Grace" },
    });
    expect(changed).toEqual({ name: "Grace" });
    expect(value).toEqual({ name: "Ada" });
    expect(
      (screen.getByRole("textbox", { name: "Name" }) as HTMLInputElement).value,
    ).toBe("Ada");
    rerender(<JsonSchemaForm {...props} value={changed} />);
    expect(
      (screen.getByRole("textbox", { name: "Name" }) as HTMLInputElement).value,
    ).toBe("Grace");
  });

  test("validates before submit and reports JSON Pointer errors for the backend", () => {
    let submitted = false;
    let errors: FormErrors = {};
    render(
      <JsonSchemaForm
        compiled={compileForm(schema)}
        className="space-y-6"
        onErrorsChange={(next) => {
          errors = next;
        }}
        onSubmit={() => {
          submitted = true;
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(submitted).toBe(false);
    expect(errors["/name"]).toContain("required");
    expect(document.activeElement).toBe(
      screen.getByRole("textbox", { name: "Name" }),
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), {
      target: { value: "Ada" },
    });
    expect(errors).toEqual({});
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(submitted).toBe(true);
  });

  test("backend errors can be cleared on edit and controlled reset restores defaults", () => {
    let resets = 0;
    function Island() {
      const [value, setValue] = useState<FormValue>({ name: "Grace" });
      const [errors, setErrors] = useState<FormErrors>({
        "/name": "Already taken",
      });
      return (
        <JsonSchemaForm
          schema={schema}
          className="space-y-6"
          value={value}
          defaultValue={{ name: "Ada" }}
          onChange={setValue}
          errors={errors}
          onErrorsChange={setErrors}
          onSubmit={() => {}}
          onReset={() => {
            resets += 1;
          }}
        />
      );
    }
    render(<Island />);
    expect(screen.getByRole("alert").textContent).toBe("Already taken");
    expect(
      screen
        .getByRole("textbox", { name: "Name" })
        .getAttribute("aria-invalid"),
    ).toBe("true");
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), {
      target: { value: "Lin" },
    });
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Reset form" }));
    expect(
      (screen.getByRole("textbox", { name: "Name" }) as HTMLInputElement).value,
    ).toBe("Ada");
    expect(resets).toBe(1);
  });

  test("publishes widget names and rejects unsupported schema features", () => {
    expect(widgetNames).toContain("select");
    expect(() => compileForm({ ...schema, oneOf: [] })).toThrow(
      'unsupported keyword "oneOf"',
    );
  });

  test("rejects the removed date picker widget name", () => {
    expect(() =>
      compileForm({
        type: "object",
        properties: {
          date: { type: "string", "x-widget": "dm-date-picker" },
        },
      }),
    ).toThrow('unsupported x-widget "dm-date-picker"');
  });

  test("edits and submits local datetime widgets as confirmed JSON values", () => {
    const start = "2028-02-29T09:30:00";
    const end = "2028-02-29T16:00:00";
    const schema = {
      type: "object",
      required: ["departure", "window"],
      properties: {
        departure: {
          type: "string",
          title: "Departure",
          description: "Use local time.",
          "x-widget": "date-time-picker",
          "x-widget-options": { precision: "minute", min: start, max: end },
        },
        window: {
          type: "array",
          title: "Window",
          description: "Choose both endpoints.",
          items: { type: "string" },
          "x-widget": "date-time-range-picker",
          "x-widget-options": {
            presets: [{ label: "Maintenance", value: [start, end] }],
          },
        },
      },
    } satisfies RenderableSchema;
    const compiled = compileForm(schema);
    expect(compiled.initialValue()).toEqual({});

    const changes: FormValue[] = [];
    const submissions: FormValue[] = [];
    render(
      <JsonSchemaForm
        compiled={compiled}
        onChange={(value) => changes.push(value)}
        onSubmit={(value) => submissions.push(value)}
      />,
    );
    const submit = screen.getByRole("button", { name: /^Submit$/ });
    const departure = screen.getByRole<HTMLInputElement>("textbox", {
      name: "Departure",
    });
    const rangeStart = screen.getByRole("textbox", { name: "Window start" });
    const rangeEnd = screen.getByRole("textbox", { name: "Window end" });
    fireEvent.click(submit);
    expect(departure.getAttribute("aria-invalid")).toBe("true");
    expect(departure.required).toBe(true);
    expect(rangeStart.getAttribute("aria-describedby")).toBe(
      rangeEnd.getAttribute("aria-describedby"),
    );
    expect(rangeStart.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(departure);

    fireEvent.input(departure, { target: { value: "2028-02-29 09:30" } });
    expect(changes).toEqual([]);
    fireEvent.keyDown(departure, { key: "Enter" });
    expect(changes).toEqual([{ departure: start }]);
    fireEvent.click(
      screen.getByRole("button", { name: "Open date and time range picker" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Maintenance" }));
    expect(changes).toEqual([{ departure: start }]);
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(changes.at(-1)).toEqual({ departure: start, window: [start, end] });
    fireEvent.click(submit);
    expect(submissions).toEqual([{ departure: start, window: [start, end] }]);

    fireEvent.click(
      within(rangeStart.closest<HTMLElement>(".dm-datetime-picker")!).getByRole(
        "button",
        { name: "Clear selection" },
      ),
    );
    expect(changes.at(-1)).toEqual({ departure: start });
    fireEvent.click(submit);
    expect(submissions).toHaveLength(1);
    expect(rangeEnd.getAttribute("aria-invalid")).toBe("true");
  });

  test("validates canonical complete local datetimes without changing RFC 3339 formats", () => {
    const first = "2028-02-29T09:30:00";
    const last = "2028-02-29T17:00:00";
    const schema = {
      type: "object",
      properties: {
        start: {
          type: "string",
          "x-widget": "date-time-picker",
          "x-widget-options": { precision: "minute", min: first },
        },
        range: {
          type: "array",
          items: { type: "string" },
          "x-widget": "date-time-range-picker",
          "x-widget-options": { max: last },
        },
        standard: { type: "string", format: "date-time" },
      },
    };
    const { validate } = compileForm(schema);
    expect(
      validate({ start: first, range: [first, last], standard: `${first}Z` })
        .valid,
    ).toBe(true);
    expect(
      validate({ start: "2028-02-29T09:30:01" }).errors["/start"],
    ).toContain("zero seconds");
    expect(
      validate({ start: "2028-02-29T09:29:00" }).errors["/start"],
    ).toContain(`on or after ${first}`);
    for (const invalid of [
      "2028-02-30T09:30:00",
      "2028-02-29T09:30",
      "2028-02-29 09:30:00",
      `${first}Z`,
    ])
      expect(validate({ start: invalid }).errors["/start"]).toContain(
        "valid local datetime",
      );
    expect(validate({ range: [first] }).errors["/range"]).toContain(
      "two valid local datetimes",
    );
    expect(validate({ range: [last, first] }).errors["/range"]).toContain(
      "end must be on or after start",
    );
    expect(
      validate({ range: [first, "2028-02-29T17:00:01"] }).errors["/range"],
    ).toContain(`on or before ${last}`);
    expect(validate({ range: [first, first] }).valid).toBe(true);
    expect(validate({ standard: first }).errors["/standard"]).toContain(
      "date-time",
    );
  });

  test("omits unset optional datetime ranges in newly added rows", () => {
    const window = {
      type: "array",
      items: { type: "string" },
      "x-widget": "date-time-range-picker",
    } satisfies RenderableSchema;
    const defaultWindow = ["2028-02-29T09:30:00", "2028-02-29T17:00:00"];
    const schema = {
      type: "object",
      properties: {
        rows: {
          type: "array",
          title: "Rows",
          items: {
            type: "object",
            properties: {
              window,
              nested: { type: "object", properties: { window } },
              scheduled: { ...window, default: defaultWindow },
              tags: { type: "array", items: { type: "string" } },
            },
          },
        },
      },
    } satisfies RenderableSchema;
    const changes: FormValue[] = [];
    const submissions: FormValue[] = [];
    render(
      <JsonSchemaForm
        schema={schema}
        onChange={(value) => changes.push(value)}
        onSubmit={(value) => submissions.push(value)}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Add Rows" }));
    const expected = {
      rows: [{ nested: {}, scheduled: defaultWindow, tags: [] }],
    };
    expect(changes).toEqual([expected]);
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(submissions).toEqual([expected]);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
