import { afterAll, afterEach, beforeAll, expect, mock, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

let ThemeSwitcher, hook;
beforeAll(async () => {
  GlobalRegistrator.register();
  ({ ThemeSwitcher } = await import("../../assets/js/hooks/theme_switcher.js"));
});
afterAll(() => GlobalRegistrator.unregister());
afterEach(() => {
  hook.destroyed();
  document.body.replaceChildren();
  localStorage.clear();
});

function mount(parent = document.body) {
  const el = document.createElement("details");
  el.innerHTML = `
    <input type="radio" name="theme" class="theme-controller-item" value="default">
    <input type="radio" name="theme" class="theme-controller-item" value="moonlight">
  `;
  parent.append(el);
  hook = Object.assign(Object.create(ThemeSwitcher), { el, pushEvent: mock() });
  hook.mounted();
  return async (theme) => {
    el.open = true;
    el.querySelector(`[value="${theme}"]`).click();
    await new Promise(requestAnimationFrame);
    expect(localStorage.getItem("theme")).toBe(theme);
    expect(el.open).toBe(false);
  };
}

test("controller pages keep manual and automatic theme changes local", async () => {
  const choose = mount();
  await choose("moonlight");
  expect(document.documentElement.dataset.theme).toBe("moonlight");
  await choose("default");
  expect(document.documentElement.dataset.theme).toBe("sunshine");
  expect(hook.pushEvent).not.toHaveBeenCalled();
});

test("only the nearest connected LiveView receives theme changes", async () => {
  document.body.innerHTML = `
    <div data-phx-session="outer" class="phx-connected">
      <div data-phx-session="inner" class="phx-connected"></div>
    </div>
  `;
  const view = document.querySelector('[data-phx-session="inner"]');
  const choose = mount(view);
  await choose("moonlight");
  view.classList.remove("phx-connected");
  await choose("default");
  view.classList.add("phx-connected");
  await choose("moonlight");
  await choose("default");
  expect(hook.pushEvent.mock.calls).toEqual([
    ["theme_changed", { theme: "moonlight" }],
    ["theme_changed", { theme: "moonlight" }],
    ["theme_changed", { theme: "default" }],
  ]);
});
