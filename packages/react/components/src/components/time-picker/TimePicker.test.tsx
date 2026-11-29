import React from "react";
import { describe, expect, mock, test } from "bun:test";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { TimePicker } from "./TimePicker";

const applyButton = () =>
  screen.getByRole<HTMLButtonElement>("button", { name: "Apply" });
const column = (name: string) =>
  screen.getByLabelText<HTMLSelectElement>(name, { selector: "select" });

describe("TimePicker", () => {
  test("stages time column changes and commits only when applied", () => {
    const onChange = mock();
    render(
      <TimePicker
        defaultValue="09:15:20"
        showNow={false}
        onChange={onChange}
      />,
    );
    const trigger = screen.getByRole("button", { name: "Open time picker" });
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "Choose time" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Now" })).toBeNull();
    fireEvent.change(column("Hour"), { target: { value: "10" } });
    fireEvent.change(column("Minute"), { target: { value: "30" } });
    fireEvent.change(column("Second"), { target: { value: "45" } });
    expect(screen.getByDisplayValue("10:30:45")).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(applyButton());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("10:30:45", "10:30:45");
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByPlaceholderText("Select time"));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(trigger);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("disables panel choices and honors controlled open", () => {
    const onOpenChange = mock();
    const { rerender } = render(
      <TimePicker open={false} onOpenChange={onOpenChange} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open time picker" }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(
      <TimePicker open disabledTime={() => ({ disabledHours: () => [13] })} />,
    );
    expect(
      within(column("Hour")).getByRole<HTMLOptionElement>("option", {
        name: "13",
      }).disabled,
    ).toBe(true);
    rerender(<TimePicker open disabled />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("preserves Date seconds when selecting a displayed hour or minute", () => {
    const onChange = mock();
    const { container } = render(
      <TimePicker
        defaultValue={new Date(2026, 10, 29, 13, 5, 9)}
        defaultOpen
        format="HH:mm"
        use12Hours
        size="lg"
        status="error"
        className="custom-time"
        onChange={onChange}
      />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.classList.contains("custom-time")).toBe(true);
    expect(root.dataset).toMatchObject({
      mode: "time",
      size: "lg",
      status: "error",
    });
    expect(screen.getByDisplayValue("13:05")).toBeTruthy();
    expect(
      within(column("Hour")).getByRole("option", { name: "1 PM" }),
    ).toBeTruthy();
    expect(
      screen.queryByLabelText("Second", { selector: "select" }),
    ).toBeNull();
    fireEvent.change(column("Minute"), { target: { value: "18" } });
    fireEvent.click(applyButton());
    expect(onChange).toHaveBeenCalledWith("13:18:09", "13:18");
  });

  test("clears the legacy single value", () => {
    const onChange = mock();
    render(
      <TimePicker allowClear defaultValue="12:00:00" onChange={onChange} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(onChange).toHaveBeenCalledWith(undefined, "");
  });

  test("stages Now and applies a local time", () => {
    const onChange = mock();
    render(<TimePicker defaultOpen onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Now" }));
    expect(onChange).not.toHaveBeenCalled();
    const now =
      screen.getByPlaceholderText<HTMLInputElement>("Select time").value;
    expect(now).toMatch(/^\d{2}:\d{2}:\d{2}$/);
    fireEvent.click(applyButton());
    expect(onChange).toHaveBeenCalledWith(now, now);
  });

  test("supports legacy clock input forms and modern 12-hour display", () => {
    const onChange = mock();
    const { rerender } = render(
      <TimePicker
        use12Hours
        value="1:05 pm"
        format="h:mm A"
        onChange={onChange}
      />,
    );
    const input = screen.getByPlaceholderText<HTMLInputElement>("Select time");
    expect(input.value).toBe("1:05 PM");
    fireEvent.input(input, { target: { value: "2:15 PM" } });
    fireEvent.click(applyButton());
    expect(onChange).toHaveBeenCalledWith("14:15:00", "2:15 PM");
    expect(input.value).toBe("1:05 PM");
    rerender(<TimePicker use12Hours value="14:15" format="h:mm A" />);
    expect(input.value).toBe("2:15 PM");
  });

  test("validates typed values with disabledTime and native bounds", () => {
    const onChange = mock();
    render(
      <TimePicker
        inputProps={{ min: "08:00", max: "17:00" }}
        disabledTime={() => ({
          disabledHours: () => [13],
          disabledMinutes: () => [30],
        })}
        onChange={onChange}
      />,
    );
    const input = screen.getByPlaceholderText("Select time");
    for (const value of ["13:15:00", "12:30:00", "07:59:00", "17:00:01"]) {
      fireEvent.input(input, { target: { value } });
      expect(applyButton().disabled).toBe(true);
    }
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.input(input, { target: { value: "12:15:00" } });
    fireEvent.click(applyButton());
    expect(onChange).toHaveBeenCalledWith("12:15:00", "12:15:00");
  });

  test("confirms the full ordered range and clears both values", () => {
    const onChange = mock();
    render(
      <TimePicker.RangePicker
        defaultValue={[new Date(2026, 10, 29, 9, 0), undefined]}
        allowClear
        showNow
        onChange={onChange}
      />,
    );
    const start = screen.getByPlaceholderText<HTMLInputElement>("Start time");
    const end = screen.getByPlaceholderText<HTMLInputElement>("End time");
    fireEvent.click(start);
    fireEvent.click(screen.getByRole("button", { name: "Now" }));
    expect(start.value).toMatch(/^\d{2}:\d{2}:\d{2}$/);
    expect(start.value).toBe(end.value);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(start.value).toBe("09:00:00");
    expect(end.value).toBe("");

    fireEvent.input(end, { target: { value: "08:30:00" } });
    expect(applyButton().disabled).toBe(true);
    fireEvent.input(end, { target: { value: "18:30:00" } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(applyButton());
    expect(onChange).toHaveBeenCalledWith(
      ["09:00:00", "18:30:00"],
      ["09:00:00", "18:30:00"],
    );
    fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(onChange).toHaveBeenLastCalledWith([undefined, undefined], ["", ""]);
  });

  test("keeps partial controlled text editable and forwards native input attributes", () => {
    const ignored = mock();
    const changes = mock();
    function ControlledTime() {
      const [value, setValue] = React.useState<string | Date>("");
      return (
        <TimePicker
          value={value}
          inputProps={{
            id: "clock",
            "aria-label": "Meeting time",
            "aria-invalid": true,
            ...{ "data-analytics-id": "meeting-clock" },
            inputMode: "numeric",
            value: "wrong",
            onChange: ignored,
          }}
          onChange={(next, text) => {
            changes(next, text);
            setValue(next ?? "");
          }}
        />
      );
    }
    render(<ControlledTime />);
    const input = screen.getByRole<HTMLInputElement>("textbox", {
      name: "Meeting time",
    });
    expect(input.id).toBe("clock");
    expect(input.type).toBe("text");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("inputmode")).toBe("numeric");
    expect(input.dataset.analyticsId).toBe("meeting-clock");
    for (const value of ["1", "12", "12:", "12:3"]) {
      fireEvent.input(input, { target: { value } });
      expect(input.value).toBe(value);
      expect(applyButton().disabled).toBe(true);
    }
    expect(changes).not.toHaveBeenCalled();
    fireEvent.input(input, { target: { value: "12:30:05" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(input.value).toBe("12:30:05");
    expect(changes).toHaveBeenCalledWith("12:30:05", "12:30:05");
    expect(ignored).not.toHaveBeenCalled();
  });

  test("forwards range input handlers to the endpoint receiving the event", () => {
    const targets: string[] = [];
    render(
      <TimePicker.RangePicker
        inputProps={{
          id: "clock",
          onPaste: (event) => targets.push(event.currentTarget.id),
        }}
      />,
    );
    fireEvent.paste(screen.getByPlaceholderText("Start time"));
    fireEvent.paste(screen.getByPlaceholderText("End time"));
    expect(targets).toEqual(["clock", "clock-end"]);
  });
});
