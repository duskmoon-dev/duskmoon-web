---
name: duskmoon-dev-css-art
description: Render Duskmoon CSS Art with stylesheets and HTML markup, including required children, size modifiers, public custom properties, and native interactive controls.
---

# Duskmoon CSS Art

Install `@duskmoon-dev/css-art@2.7.1`. Use the package root for the complete stylesheet or a public leaf export for an individual art piece.

```css
@import "@duskmoon-dev/css-art";
```

```css
@import "@duskmoon-dev/css-art/dist/art/moon.css";
```

Art rules are in `@layer css-art`. Preserve the documented root and child classes. Use the [art catalog and markup recipes](references/art.md) to choose a piece and copy its required DOM structure.

```html
<div class="art-moon art-moon-crescent art-moon-glow" aria-hidden="true"></div>
```

For an empty state, keep the explanation and next action visible without the art. Set public `--art-*` properties on the art root. Size the illustration to the available space and turn off the optional pulse when the user prefers reduced motion.

```css
.art-moon { --art-moon-size: min(6rem, 25vw); }
@media (prefers-reduced-motion: reduce) {
  .art-moon-glow { animation: none; }
}
```

Use `aria-hidden="true"` only for purely decorative art. Preserve image alternatives, accessible control names and input or link semantics in interactive art. For compact toolbar actions, use a labeled button with a small SVG icon.

For React wrappers use `duskmoon-art-components`. For self-contained custom elements use `duskmoon-art-elements`. [Live CSS Art gallery](https://duskmoon-dev.github.io/duskmoon-web/core/css-art/) · [2.7.1 CSS Art examples](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/apps/css-docs/src/content/docs/en/css-art)
