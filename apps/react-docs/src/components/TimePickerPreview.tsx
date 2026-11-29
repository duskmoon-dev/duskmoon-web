import { useState } from "react";
import { TimePicker } from "@duskmoon-dev/components/time-picker";

export function TimePickerPreview() {
  const [time, setTime] = useState("09:30:00");
  const [range, setRange] = useState<[string, string]>([
    "09:30:00",
    "17:00:00",
  ]);

  return (
    <div style={{ display: "grid", gap: "0.75rem", width: "100%" }}>
      <TimePicker
        value={time}
        inputProps={{ "aria-label": "Opening time" }}
        format="HH:mm:ss"
        onChange={(_, text) => setTime(text)}
        allowClear
      />
      <p>
        Confirmed time <output>{time || "None"}</output>
      </p>
      <TimePicker.RangePicker
        value={range}
        placeholder={["Opening time", "Closing time"]}
        format="HH:mm:ss"
        onChange={(_, text) => setRange(text)}
        allowClear
      />
      <p>
        Confirmed range <output>{range[0] ? range.join(" – ") : "None"}</output>
      </p>
    </div>
  );
}
