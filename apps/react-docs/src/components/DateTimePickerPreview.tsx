import { useId, useState } from "react";
import { DateTimePicker } from "@duskmoon-dev/components/date-time-picker";

export function DateTimePickerPreview() {
  const validationId = useId();
  const [value, setValue] = useState<string | null>(null);
  const status = value === null ? "error" : "success";

  return (
    <div style={{ width: "100%", display: "grid", gap: "0.75rem" }}>
      <form
        style={{ display: "grid", gap: "0.5rem" }}
        onReset={() => setValue(null)}
        onSubmit={(event) => event.preventDefault()}
      >
        <DateTimePicker
          label="Starts at"
          value={value}
          onChange={setValue}
          status={status}
          inputProps={{ required: true, "aria-describedby": validationId }}
          precision="minute"
          min="2026-11-29T09:00:00"
          max="2026-11-29T17:00:00"
          allowClear
        />
        <p id={validationId} role="status" className={`text-${status}`}>
          {value === null
            ? "Start time is required. Choose 09:00 to 17:00 on November 29, 2026."
            : "Start time is valid."}
        </p>
        <button
          className="btn btn-outline btn-sm"
          type="reset"
          style={{ justifySelf: "start" }}
        >
          Reset start time
        </button>
        <p>
          Confirmed value <output>{value ?? "None"}</output>
        </p>
      </form>
      <DateTimePicker
        label="Disabled start time"
        defaultValue="2026-11-29T09:30:00"
        precision="minute"
        disabled
      />
    </div>
  );
}
