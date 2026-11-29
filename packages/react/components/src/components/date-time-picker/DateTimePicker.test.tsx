import { describe, expect, mock, test } from "bun:test";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { StrictMode, createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { DatePicker } from "../date-picker/DatePicker";
import { TimePicker } from "../time-picker/TimePicker";
import { DateTimePicker, DateTimeRangePicker } from "./DateTimePicker";

describe("DateTimePicker", () => {
  test("renders named fields and their values on the server and enhances them on hydration", async () => {
    const fields = (
      <StrictMode>
        <form>
          <label htmlFor="due">Due date</label>
          <DatePicker
            defaultValue="2026-05-25"
            inputProps={{ id: "due", name: "due" }}
          />
          <TimePicker defaultValue="9:30 AM" inputProps={{ name: "time" }} />
          <TimePicker value="09:30" inputProps={{ name: "short-time" }} />
          <DateTimePicker
            defaultValue="2026-05-25T09:30:00"
            inputProps={{ name: "appointment" }}
          />
          <DatePicker.RangePicker
            defaultValue={["2026-05-25", "2026-05-27"]}
            inputProps={{ name: "range" }}
          />
        </form>
      </StrictMode>
    );
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(fields);
    const submitted = () =>
      Array.from(new FormData(container.querySelector("form")!));
    const expected: [string, FormDataEntryValue][] = [
      ["due", "2026-05-25"],
      ["time", "09:30:00"],
      ["short-time", "09:30:00"],
      ["appointment", "2026-05-25T09:30:00"],
      ["range", "2026-05-25"],
      ["range", "2026-05-27"],
    ];
    expect(submitted()).toEqual(expected);
    expect(container.querySelector<HTMLInputElement>("#due")?.value).toBe(
      "2026-05-25",
    );
    const recoverable = mock();
    let root: ReturnType<typeof hydrateRoot>;
    try {
      await act(async () => {
        root = hydrateRoot(container, fields, {
          onRecoverableError: recoverable,
        });
      });
      expect(recoverable).not.toHaveBeenCalled();
      expect(submitted()).toEqual(expected);
      expect(container.querySelectorAll("fieldset")).toHaveLength(5);
    } finally {
      await act(async () => root?.unmount());
      container.remove();
    }
  });

  test("preserves an uncontrolled field edited before hydration and its original reset value", async () => {
    const fields = (
      <form>
        <DatePicker defaultValue="2026-05-25" inputProps={{ name: "due" }} />
      </form>
    );
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(fields);
    container.querySelector<HTMLInputElement>("input")!.value = "2026-05-27";
    let root: ReturnType<typeof hydrateRoot>;
    try {
      await act(async () => {
        root = hydrateRoot(container, fields);
      });
      const form = container.querySelector("form")!;
      expect(new FormData(form).get("due")).toBe("2026-05-27");
      expect(
        container.querySelector<HTMLInputElement>("[data-input]")?.value,
      ).toBe("2026-05-27");
      await act(async () => form.reset());
      expect(new FormData(form).get("due")).toBe("2026-05-25");
    } finally {
      await act(async () => root?.unmount());
      container.remove();
    }
  });

  test("keeps a controlled empty value until its owner accepts the change", () => {
    const onChange = mock();
    const { rerender } = render(
      <DateTimePicker
        label="Departure"
        value={null}
        onChange={onChange}
        allowClear
      />,
    );
    const input = screen.getByRole<HTMLInputElement>("textbox", {
      name: "Departure",
    });
    fireEvent.input(input, { target: { value: "2028-02-29 09:15" } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(
      "2028-02-29T09:15:00",
      "2028-02-29 09:15:00",
    );
    expect(input.value).toBe("");

    rerender(
      <DateTimePicker
        label="Departure"
        value="2028-02-29T09:15:00"
        onChange={onChange}
        allowClear
      />,
    );
    expect(input.value).toBe("2028-02-29 09:15:00");
    fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(onChange).toHaveBeenLastCalledWith(null, "");
    expect(input.value).toBe("2028-02-29 09:15:00");
  });

  test("keeps draft input events inside the field and bubbles its confirmed value to a React form", () => {
    const formInput = mock();
    const formChange = mock();
    const inputEvent = mock();
    render(
      <form onInput={formInput} onChange={formChange}>
        <DatePicker inputProps={{ name: "due", onInput: inputEvent }} />
      </form>,
    );
    const input = screen.getByPlaceholderText("Select date");
    fireEvent.input(input, { target: { value: "2026-05-26" } });
    expect(inputEvent).toHaveBeenCalledTimes(1);
    expect(formInput).not.toHaveBeenCalled();
    expect(formChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(formInput).toHaveBeenCalledTimes(1);
    expect((formInput.mock.calls[0][0].target as HTMLInputElement).value).toBe(
      "2026-05-26",
    );
    expect(formChange).not.toHaveBeenCalled();
  });

  test("requests controlled visibility and keeps one native field through a strict mount", () => {
    const ref = createRef<HTMLDivElement>();
    const onOpenChange = mock();
    const picker = (open: boolean, className: string) => (
      <StrictMode>
        <DateTimePicker
          ref={ref}
          label="Departure"
          open={open}
          onOpenChange={onOpenChange}
          className={className}
        />
      </StrictMode>
    );
    const { rerender } = render(picker(false, "before"));
    const trigger = screen.getByRole("button", {
      name: "Open departure picker",
    });
    expect(ref.current?.querySelectorAll("fieldset")).toHaveLength(1);
    fireEvent.click(trigger);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    rerender(picker(true, "after"));
    expect(ref.current?.classList.contains("dm-datetime-picker")).toBe(true);
    expect(ref.current?.classList.contains("after")).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(
      screen.getByRole("dialog", { name: "Choose departure" }),
      { key: "Escape" },
    );
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    rerender(picker(false, "after"));
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });
});

describe("DateTimeRangePicker", () => {
  test("confirms a preset once and submits independent endpoint names", () => {
    const onChange = mock();
    const preset = ["2026-11-29T21:30:00", "2026-11-30T02:00:00"] as const;
    render(
      <form aria-label="Maintenance">
        <DateTimeRangePicker
          label="Window"
          precision="minute"
          startInputProps={{ name: "from", "aria-label": "Begin" }}
          endInputProps={{ name: "to", "aria-label": "Finish" }}
          presets={[{ label: "Overnight", value: () => preset }]}
          onChange={onChange}
        />
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>("form", {
      name: "Maintenance",
    });
    const from = screen.getByRole<HTMLInputElement>("textbox", {
      name: "Begin",
    });
    const to = screen.getByRole<HTMLInputElement>("textbox", {
      name: "Finish",
    });
    const submitted = () => new FormData(form);

    fireEvent.click(screen.getByRole("button", { name: "Open window picker" }));
    const panel = within(screen.getByRole("dialog", { name: "Choose window" }));
    fireEvent.click(panel.getByRole("button", { name: "Overnight" }));
    expect(from.value).toBe("2026-11-29 21:30");
    expect(to.value).toBe("2026-11-30 02:00");
    expect(onChange).not.toHaveBeenCalled();
    expect(submitted().get("from")).toBe("");
    fireEvent.click(panel.getByRole("button", { name: "Apply" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(preset, [
      "2026-11-29 21:30",
      "2026-11-30 02:00",
    ]);
    expect(submitted().get("from")).toBe(preset[0]);
    expect(submitted().get("to")).toBe(preset[1]);

    fireEvent.input(to, { target: { value: "2026-11-29 06:00" } });
    expect(
      panel.getByRole<HTMLButtonElement>("button", { name: "Apply" }).disabled,
    ).toBe(true);
    fireEvent.click(panel.getByRole("button", { name: "Cancel" }));
    expect(to.value).toBe("2026-11-30 02:00");
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
