import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { DuskmoonDateTimePicker } from "../../assets/js/hooks/date_time_picker.js";

const mounted = [];
const start = "2026-11-29T21:30:00";
const end = "2026-11-30T02:00:00";

beforeAll(() => GlobalRegistrator.register());
afterAll(() => GlobalRegistrator.unregister());
afterEach(() => {
  for (const hook of mounted.splice(0)) hook.destroyed();
  document.body.replaceChildren();
});

function mount() {
  const form = document.createElement("form");
  const el = document.createElement("div");
  el.innerHTML = "<div data-dm-datetime-renderer></div>";
  form.append(el);
  document.body.append(form);
  const config = {
    range: true,
    value: [start, end],
    startInput: { id: "start", name: "window[start]" },
    endInput: { id: "end", name: "window[end]" },
  };
  el.dataset.dmDatetimeOptions = JSON.stringify(config);

  const hook = Object.assign(Object.create(DuskmoonDateTimePicker), { el });
  hook.mounted();
  mounted.push(hook);
  const patch = (changes) => {
    Object.assign(config, changes);
    el.dataset.dmDatetimeOptions = JSON.stringify(config);
    hook.updated();
  };

  return { form, el, hook, patch };
}

test("range commits one native form event after both values are available", () => {
  const { form, el, hook } = mount();
  const panel = el.querySelector("[popover]");
  panel.showPopover = () => {};
  panel.hidePopover = () => {};

  const values = () => Object.fromEntries(new FormData(form));
  const observed = [];
  form.addEventListener("input", (event) => observed.push([event.target.name, values()]));
  const from = el.querySelector("#start");
  from.value = "2026-11-29 22:30:00";
  from.dispatchEvent(new Event("input", { bubbles: true }));
  expect(values()).toEqual({ "window[start]": start, "window[end]": end });
  expect(observed).toHaveLength(0);

  const to = el.querySelector("#end");
  to.value = "2026-11-30 03:00:00";
  to.dispatchEvent(new Event("input", { bubbles: true }));
  el.querySelector(".dm-datetime-apply").click();

  const committed = {
    "window[start]": "2026-11-29T22:30:00",
    "window[end]": "2026-11-30T03:00:00",
  };
  expect(hook.pickerController.value).toEqual(Object.values(committed));
  expect(observed).toEqual([["window[start]", committed]]);
});

test("LiveView updates preserve the mounted controller unless the server replaces its value", () => {
  const { el, hook, patch } = mount();
  const input = el.querySelector("#start");
  input.focus();

  patch({ label: "Maintenance", disabled: true });

  expect(el.querySelector("#start")).toBe(input);
  expect(input.disabled).toBe(true);
  expect(hook.pickerController.value).toEqual([start, end]);

  const replacement = ["2026-12-01T12:00:00", "2026-12-01T15:00:00"];
  patch({ disabled: false, value: replacement });
  expect(el.querySelector("#start").value).toBe("2026-12-01 12:00:00");
  expect(hook.pickerController.value).toEqual(replacement);
});
