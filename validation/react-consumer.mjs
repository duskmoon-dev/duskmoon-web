import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import * as root from "@duskmoon-dev/components";
import * as theme from "@duskmoon-dev/components/theme";
import { ConfigProvider } from "@duskmoon-dev/components/config-provider";
import { Button } from "@duskmoon-dev/components/button";
import { ArtMoon } from "@duskmoon-dev/art-components";

// Applications can mix the package root and subpaths in either direction.
for (const [provider, consumer] of [[root, theme], [theme, root]]) {
  function ReadTheme() {
    return typeof consumer.useTheme().setTheme;
  }
  const markup = renderToStaticMarkup(createElement(provider.ThemeProvider, null, createElement(ReadTheme)));
  assert.equal(markup, "function");
}
for (const [Provider, Consumer] of [[root.ConfigProvider, ConfigProvider], [ConfigProvider, root.ConfigProvider]]) {
  function ReadDirection() {
    return Consumer.useConfig().direction;
  }
  const markup = renderToStaticMarkup(
    createElement(Provider, { direction: "rtl", component: false }, createElement(ReadDirection)),
  );
  assert.equal(markup, "rtl");
}

root.message.config({ maxCount: 1 });
await import("@duskmoon-dev/components/dm-message");
root.message.info("first", 0);
root.message.info("second", 0);
const messages = renderToStaticMarkup(createElement(root.MessageHolder));
assert.doesNotMatch(messages, /first/);
assert.match(messages, /second/);
root.message.destroy();

const html = renderToStaticMarkup(createElement("main", {}, [
  createElement(Button, { key: "button", type: "button" }, "Native React"),
  createElement(ArtMoon, { key: "moon" }),
]));
process.stdout.write(html);
