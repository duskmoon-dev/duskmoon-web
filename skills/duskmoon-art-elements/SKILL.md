---
name: duskmoon-art-elements
description: Embed Duskmoon CSS Art as custom elements, choose leaf or aggregate registration, and configure element attributes, sizes, and accessible content.
---

# Duskmoon Art Elements

Install only the art packages your page uses and import their registration entries in the browser bundle.

```sh
npm install --save-exact @duskmoon-dev/el-art-atom@2.7.1 @duskmoon-dev/el-art-moon@2.7.1
```

```js
import "@duskmoon-dev/el-art-atom/register";
import "@duskmoon-dev/el-art-moon/register";
```

```html
<el-dm-art-atom size="sm" aria-hidden="true"></el-dm-art-atom>
<el-dm-art-moon variant="crescent" aria-hidden="true"></el-dm-art-moon>
```

Choose one illustration for a header or an empty state. Reserve space for its rendered size and keep the next action in ordinary page content. For reduced motion, prefer a moon without `glow` over a rotating atom. To pause `el-dm-art-synthwave-starfield` use its boolean `paused` property. Remove a boolean attribute to turn it off.

The leaf root also exports an explicit `register()` function. For an app using the aggregate, install `@duskmoon-dev/art-elements@2.7.1` and call its root export `registerAllArts()` or import `@duskmoon-dev/art-elements/register` in the browser. Use the [art element catalog](references/css-art-catalog.md) for package names, tags, and supported attributes.

The element owns its Shadow DOM and bundles the corresponding CSS Art stylesheet. Apply documented size, variant, and per-art attributes to the host. Preserve the accessible behavior of interactive art such as Gemini Input and Circular Gallery. Hide only purely decorative hosts from assistive technology.

For plain HTML rendering use `duskmoon-dev-css-art`. For React use `duskmoon-art-components`. [Art Elements registration examples](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/packages/elements/art-elements)
