import { useId, useState } from "react";
import {
  DateTimeRangePicker,
  type DateTimeRangePreset,
  type DateTimeRangeValue,
} from "@duskmoon-dev/components/date-time-picker";

const presets: readonly DateTimeRangePreset[] = [
  ...[100, 30, 15, 7, 3].map((days) => ({
    label: `${days} days`,
    value: { days },
  })),
  { label: "Yesterday", value: { days: 1, daysAgo: 1 } },
  { label: "Today", value: { days: 1 } },
];

export function DateTimeRangePickerPreview() {
  const validationId = useId();
  const [confirmed, setConfirmed] = useState<DateTimeRangeValue | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const status = confirmed === null ? "error" : "success";

  return (
    <div style={{ width: "100%", display: "grid", gap: "0.75rem" }}>
      <form
        style={{ display: "grid", gap: "0.5rem" }}
        onReset={() => {
          setConfirmed(null);
          setSubmitted(null);
        }}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setSubmitted(`${data.get("start")} – ${data.get("end")}`);
        }}
      >
        <DateTimeRangePicker
          label="Activity range"
          value={confirmed}
          status={status}
          startInputProps={{
            name: "start",
            required: true,
            "aria-describedby": validationId,
          }}
          endInputProps={{
            name: "end",
            required: true,
            "aria-describedby": validationId,
          }}
          presets={presets}
          onChange={setConfirmed}
          allowClear
        />
        <p id={validationId} role="status" className={`text-${status}`}>
          {confirmed === null
            ? "Start and end are required. Choose a quick range or enter both times."
            : "Date and time range is valid."}
        </p>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button className="btn btn-primary btn-sm" type="submit">
            Submit range
          </button>
          <button className="btn btn-outline btn-sm" type="reset">
            Reset range
          </button>
        </div>
        <p>
          Confirmed range <output>{confirmed?.join(" – ") ?? "None"}</output>
        </p>
        {submitted && (
          <p>
            Submitted range <output>{submitted}</output>
          </p>
        )}
      </form>
      <DateTimeRangePicker
        label="Disabled activity range"
        defaultValue={["2026-11-29T21:30:00", "2026-11-30T02:00:00"]}
        startInputProps={{ "aria-label": "Disabled range start" }}
        endInputProps={{ "aria-label": "Disabled range end" }}
        disabled
      />
    </div>
  );
}
