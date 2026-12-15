import React, { createRef, StrictMode } from "react";
import { describe, expect, mock, test } from "bun:test";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { DatePicker } from "./DatePicker";

const applyButton = () =>
  screen.getByRole<HTMLButtonElement>("button", { name: "Apply" });

describe("DatePicker", () => {
  test("keeps the calendar and clear actions inside the date field", () => {
    const { rerender } = render(
      <DatePicker defaultValue="2026-05-25" allowClear />,
    );
    const input = screen.getByPlaceholderText("Select date");
    const trigger = screen.getByRole<HTMLButtonElement>("button", {
      name: "Open date picker",
    });
    const clear = screen.getByRole("button", { name: "Clear selection" });
    const icon = trigger.querySelector("svg")!;
    expect(input.closest(".dm-datetime-fields")?.contains(trigger)).toBe(true);
    expect(input.closest(".dm-datetime-fields")?.contains(clear)).toBe(true);
    expect(icon.getAttribute("aria-hidden")).toBe("true");
    expect(icon.getAttribute("data-icon")).toBe("ui:calendar");
    expect(icon.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(icon.hasAttribute("hidden")).toBe(false);
    expect(
      trigger.querySelector('[data-icon="ui:clock"]')?.hasAttribute("hidden"),
    ).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Choose date" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(dialog.id);
    rerender(<DatePicker disabled />);
    expect(trigger.disabled).toBe(true);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("browses years and months, stages an enabled date and applies it once", () => {
    const onChange = mock();
    render(
      <DatePicker
        value="2026-05-25"
        open
        disabledDate={(date) => date === "2027-06-15"}
        onChange={onChange}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "May 2026, choose year" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "2027" }));
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByRole("grid", { name: "June 2027" })).toBeTruthy();
    const input = screen.getByPlaceholderText<HTMLInputElement>("Select date");
    expect(input.value).toBe("2026-05-25");
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: /June 15, 2027/ })
        .disabled,
    ).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: /June 16, 2027/ }));
    expect(input.value).toBe("2027-06-16");
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(applyButton());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("2027-06-16", "2027-06-16");
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  test("supports specialized picker aliases and month selection", () => {
    const onChange = mock();
    render(
      <>
        <DatePicker.MonthPicker
          defaultValue="2026-05"
          defaultOpen
          onChange={onChange}
        />
        <DatePicker.WeekPicker />
        <DatePicker.QuarterPicker />
        <DatePicker.YearPicker />
      </>,
    );
    for (const name of ["month", "week", "quarter", "year"]) {
      expect(screen.getByPlaceholderText(`Select ${name}`)).toBeTruthy();
    }
    fireEvent.click(screen.getByRole("button", { name: "2026-08-01" }));
    expect(onChange).toHaveBeenCalledWith("2026-08", "2026-08");
    expect(screen.getByDisplayValue("2026-08")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("discards drafts on Escape and outside pointer down", () => {
    const onChange = mock();
    render(<DatePicker defaultValue="2026-05-25" onChange={onChange} />);
    const input = screen.getByPlaceholderText<HTMLInputElement>("Select date");
    fireEvent.click(input);
    fireEvent.click(screen.getByRole("button", { name: /May 27, 2026/ }));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(input.value).toBe("2026-05-25");
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(input);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  test("honors controlled open and disabled states", () => {
    const onOpenChange = mock();
    const { rerender } = render(
      <DatePicker open={false} onOpenChange={onOpenChange} />,
    );
    const trigger = screen.getByRole<HTMLButtonElement>("button", {
      name: "Open date picker",
    });
    fireEvent.click(trigger);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<DatePicker disabled open />);
    expect(trigger.disabled).toBe(true);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("forwards the ref, host class, size and status and clears the legacy value", () => {
    const onChange = mock();
    const ref = createRef<HTMLDivElement>();
    render(
      <DatePicker
        ref={ref}
        defaultValue="2026-05-25"
        allowClear
        size="lg"
        status="error"
        className="custom-picker"
        onChange={onChange}
      />,
    );
    expect(ref.current?.classList.contains("custom-picker")).toBe(true);
    expect(ref.current?.dataset).toMatchObject({
      mode: "date",
      size: "lg",
      status: "error",
    });
    fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(onChange).toHaveBeenCalledWith(undefined, "");
  });

  test("stages both Now and a preset without emitting before Apply", () => {
    const onChange = mock();
    render(
      <DatePicker
        defaultOpen
        presets={[{ label: "Release", value: "2026-05-25" }]}
        showNow
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Now" }));
    expect(
      screen.getByPlaceholderText<HTMLInputElement>("Select date").value,
    ).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    fireEvent.click(screen.getByRole("button", { name: "Release" }));
    expect(screen.getByDisplayValue("2026-05-25")).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(applyButton());
    expect(onChange).toHaveBeenCalledWith("2026-05-25", "2026-05-25");
  });

  test("keeps rich preset labels on the same confirmation path and preserves uncontrolled selections", () => {
    const onChange = mock();
    const picker = (label: React.ReactNode) => (
      <DatePicker
        defaultValue="2026-05-25"
        defaultOpen
        presets={[{ label, value: "2026-05-27" }]}
        onChange={onChange}
      />
    );
    const { rerender } = render(picker("Release"));
    const input = screen.getByPlaceholderText<HTMLInputElement>("Select date");
    fireEvent.input(input, { target: { value: "2026-05-26" } });
    fireEvent.click(applyButton());
    expect(onChange).toHaveBeenLastCalledWith("2026-05-26", "2026-05-26");

    rerender(picker(<span>Release</span>));
    expect(screen.getByPlaceholderText("Select date")).toBe(input);
    expect(input.value).toBe("2026-05-26");
    fireEvent.click(input);
    rerender(
      picker(
        <span>
          <strong>Release</strong>
        </span>,
      ),
    );
    const preset = screen.getByRole("button", { name: "Release" });
    expect(preset.querySelector("span")?.textContent).toBe("Release");
    fireEvent.click(preset);
    expect(input.value).toBe("2026-05-27");
    expect(onChange).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(input.value).toBe("2026-05-26");

    fireEvent.click(input);
    fireEvent.click(screen.getByRole("button", { name: "Release" }));
    fireEvent.click(applyButton());
    expect(onChange).toHaveBeenLastCalledWith("2026-05-27", "2026-05-27");
    rerender(picker("Release"));
    expect(input.value).toBe("2026-05-27");
  });

  test("forwards caller input events with the input as currentTarget and keeps Enter confirmation", () => {
    const events: string[] = [];
    const inputEvent =
      (name: string) => (event: React.SyntheticEvent<HTMLInputElement>) => {
        expect(event.currentTarget.id).toBe("appointment");
        expect(event.nativeEvent).toBeTruthy();
        events.push(name);
      };
    const onChange = mock();
    const { rerender } = render(
      <DatePicker
        inputProps={{
          id: "appointment",
          onKeyDown: inputEvent("keydown"),
          onPaste: inputEvent("paste"),
          onMouseEnter: inputEvent("mouseenter"),
          onInput: inputEvent("input"),
          onScroll: inputEvent("scroll"),
          onInvalidCapture: inputEvent("invalid capture"),
          onInvalid: inputEvent("invalid"),
        }}
        onChange={onChange}
      />,
    );
    const input = screen.getByPlaceholderText<HTMLInputElement>("Select date");
    fireEvent.paste(input);
    fireEvent.mouseEnter(input);
    fireEvent.scroll(input);
    fireEvent.invalid(input);
    fireEvent.input(input, { target: { value: "2026-05-26" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(events).toEqual([
      "paste",
      "mouseenter",
      "scroll",
      "invalid capture",
      "invalid",
      "input",
      "keydown",
    ]);
    expect(onChange).toHaveBeenCalledWith("2026-05-26", "2026-05-26");
    rerender(<DatePicker inputProps={{ id: "appointment" }} />);
    fireEvent.paste(input);
    expect(events).toHaveLength(7);
  });

  test("honors capture and bubble propagation while keeping Core input handling", () => {
    const events: string[] = [];
    render(
      <DatePicker
        onPasteCapture={() => events.push("host capture")}
        onPaste={() => events.push("host bubble")}
        inputProps={{
          onPasteCapture: () => events.push("input capture"),
          onPaste: (event) => {
            events.push("input bubble");
            event.stopPropagation();
          },
          onInput: (event) => {
            events.push("input");
            event.stopPropagation();
          },
        }}
      />,
    );
    const input = screen.getByPlaceholderText("Select date");
    fireEvent.paste(input);
    expect(events).toEqual(["host capture", "input capture", "input bubble"]);
    fireEvent.input(input, { target: { value: "2026-05-26" } });
    expect(applyButton().disabled).toBe(false);
    fireEvent.click(applyButton());
    expect((input as HTMLInputElement).value).toBe("2026-05-26");
    expect(events).toEqual([
      "host capture",
      "input capture",
      "input bubble",
      "input",
    ]);
  });

  test("checks typed dates against bounds and disabledDate", () => {
    const onChange = mock();
    render(
      <DatePicker
        inputProps={{ min: "2026-05-01", max: "2026-05-31" }}
        disabledDate={(date) => date === "2026-05-25"}
        onChange={onChange}
      />,
    );
    const input = screen.getByPlaceholderText("Select date");
    for (const value of ["2026-05-25", "2026-06-01", "2026-02-30"]) {
      fireEvent.input(input, { target: { value } });
      expect(applyButton().disabled).toBe(true);
    }
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.input(input, { target: { value: "2026-05-31" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onChange).toHaveBeenLastCalledWith("2026-05-31", "2026-05-31");
  });

  test("preserves native labeling, validation and focus callbacks", () => {
    const onChange = mock();
    const ignored = mock();
    const onFocus = mock((event: React.FocusEvent<HTMLInputElement>) => {
      expect(event.currentTarget.id).toBe("due");
      expect(event.isPropagationStopped()).toBe(false);
      event.stopPropagation();
    });
    const onBlur = mock((event: React.FocusEvent<HTMLInputElement>) => {
      expect(event.currentTarget.id).toBe("due");
    });
    render(
      <>
        <label htmlFor="due">Due date</label>
        <DatePicker
          value="2026-05-25"
          inputProps={{
            id: "due",
            "aria-describedby": "due-help",
            "aria-invalid": true,
            type: "email",
            value: "wrong",
            onChange: ignored,
          }}
          onChange={onChange}
          onFocus={onFocus}
          onBlur={onBlur}
        />
      </>,
    );
    const input = screen.getByLabelText<HTMLInputElement>("Due date");
    expect(input.type).toBe("text");
    expect(input.value).toBe("2026-05-25");
    expect(input.getAttribute("aria-describedby")?.split(" ")).toContain(
      "due-help",
    );
    expect(input.getAttribute("aria-invalid")).toBe("true");
    fireEvent.focus(input);
    fireEvent.blur(input);
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);
    fireEvent.input(input, { target: { value: "2026-06-01" } });
    fireEvent.click(applyButton());
    expect(onChange).toHaveBeenCalledWith("2026-06-01", "2026-06-01");
    expect(input.value).toBe("2026-05-25");
    expect(ignored).not.toHaveBeenCalled();
  });

  test("confirms a complete range, preserves native form values and clears both endpoints", async () => {
    const onChange = mock();
    const picker = (separator: string) => (
      <StrictMode>
        <form aria-label="Report">
          <DatePicker.RangePicker
            defaultValue={["2026-05-01", undefined]}
            allowClear
            inputProps={{
              id: "dates",
              name: "dates",
              "aria-describedby": "date-range-help",
            }}
            separator={<span>{separator}</span>}
            onChange={onChange}
          />
        </form>
      </StrictMode>
    );
    const { rerender } = render(picker("through"));
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Report" });
    const start = screen.getByPlaceholderText<HTMLInputElement>("Start date");
    const end = screen.getByPlaceholderText<HTMLInputElement>("End date");
    const submitted = () => new FormData(form).getAll("dates");
    expect(start.id).toBe("dates");
    expect(end.id).toBe("dates-end");
    expect(end.getAttribute("aria-describedby")?.split(" ")).toContain(
      "date-range-help",
    );
    const fields = start.closest<HTMLElement>(".dm-datetime-fields")!;
    expect(within(fields).getByText("through")).toBeTruthy();
    expect(end.closest(".dm-datetime-fields")).toBe(fields);
    rerender(picker("until"));
    expect(within(fields).getByText("until")).toBeTruthy();
    expect(submitted()).toEqual(["2026-05-01", ""]);
    fireEvent.input(end, { target: { value: "2026-04-30" } });
    expect(applyButton().disabled).toBe(true);
    fireEvent.input(end, { target: { value: "2026-05-25" } });
    expect(submitted()).toEqual(["2026-05-01", ""]);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(applyButton());
    expect(onChange).toHaveBeenCalledWith(
      ["2026-05-01", "2026-05-25"],
      ["2026-05-01", "2026-05-25"],
    );
    expect(submitted()).toEqual(["2026-05-01", "2026-05-25"]);
    await act(async () => form.reset());
    expect(submitted()).toEqual(["2026-05-01", ""]);
    fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(onChange).toHaveBeenLastCalledWith([undefined, undefined], ["", ""]);
    expect(submitted()).toEqual(["", ""]);
  });
});
