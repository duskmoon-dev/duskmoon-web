---
name: duskmoon-art-elements
description: Embed Duskmoon CSS Art as custom elements, choose leaf or aggregate registration, and configure element attributes, sizes, and accessible content.
---

# Duskmoon Art Elements

Install only the art packages your page uses and import their registration entries in the browser bundle.

```sh
npm install --save-exact @duskmoon-dev/el-art-atom@2.6.0 @duskmoon-dev/el-art-moon@2.6.0
```

```js
import "@duskmoon-dev/el-art-atom/register";
import "@duskmoon-dev/el-art-moon/register";
```

```html
<el-dm-art-atom size="lg" aria-hidden="true"></el-dm-art-atom>
<el-dm-art-moon variant="crescent" glow aria-hidden="true"></el-dm-art-moon>
```

The leaf root also exports an explicit `register()` function. For an app using the aggregate, install `@duskmoon-dev/art-elements@2.6.0` and call its root export `registerAllArts()` or import `@duskmoon-dev/art-elements/register` in the browser. Use the [art element catalog](references/css-art-catalog.md) for package names, tags, and supported attributes.

The element owns its Shadow DOM and bundles the corresponding CSS Art stylesheet. Apply documented size, variant, and per-art attributes to the host. Preserve the accessible behavior of interactive art such as Gemini Input and Circular Gallery. Hide only purely decorative hosts from assistive technology.

For plain HTML rendering use `duskmoon-dev-css-art`. For React use `duskmoon-art-components`. [Art Elements registration examples](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.6.0/packages/elements/art-elements)
