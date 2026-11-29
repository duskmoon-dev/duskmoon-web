import { useState } from "react";
import { DatePicker } from "@duskmoon-dev/components/date-picker";

export function DatePickerPreview() {
  const [date, setDate] = useState("2026-11-29");
  const [range, setRange] = useState<[string, string]>([
    "2026-11-29",
    "2026-12-02",
  ]);

  return (
    <div style={{ display: "grid", gap: "0.75rem", width: "100%" }}>
      <DatePicker
        value={date}
        inputProps={{ "aria-label": "Departure date" }}
        onChange={(_, text) => setDate(text)}
        allowClear
      />
      <p>
        Confirmed date <output>{date || "None"}</output>
      </p>
      <DatePicker.RangePicker
        value={range}
        placeholder={["Departure date", "Return date"]}
        onChange={(_, text) => setRange(text)}
        allowClear
      />
      <p>
        Confirmed range <output>{range[0] ? range.join(" – ") : "None"}</output>
      </p>
    </div>
  );
}
