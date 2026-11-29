import React, { useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { DatePicker } from "@duskmoon-dev/components/date-picker";
import { TimePicker } from "@duskmoon-dev/components/time-picker";

export function Appointment() {
  const [draft, setDraft] = useState("");
  return (
    <form>
      <label htmlFor="day">Appointment date</label>
      <DatePicker
        defaultValue="2026-12-01"
        inputProps={{
          id: "day",
          name: "day",
          onInput: (event) => setDraft(event.currentTarget.value),
        }}
      />
      <TimePicker
        defaultValue="9:30 AM"
        format="h:mm A"
        inputProps={{ name: "time" }}
      />
      <output aria-label="Date input event">{draft}</output>
    </form>
  );
}

if (typeof document !== "undefined") {
  hydrateRoot(document.getElementById("root")!, <Appointment />);
}
