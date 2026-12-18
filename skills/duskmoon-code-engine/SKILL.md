---
name: duskmoon-code-engine
description: Install and integrate the published Duskmoon TypeScript editor or its Custom Element adapter, including editor lifecycle, language loading, themes, and TypeScript imports.
---

# Duskmoon Code Engine

Install `@duskmoon-dev/code-engine@2.7.1` for a framework-independent TypeScript editor. It ships ESM, declarations, and vendored CodeMirror and Lezer. When using the Elements adapter or the Phoenix integration, pin those packages to the same Web version. Use `duskmoon-yew` for the Rust `code-engine` crate and its Tree-sitter assets.

## Direct editor integration

Choose Code Engine for source editing. For Markdown with Write and Preview modes use `@duskmoon-dev/el-markdown-input@2.7.1`. For static content use a code block or a Markdown renderer. Keep the language selector, validation message and save action outside the text-editing surface.

```ts
import { EditorState } from "@duskmoon-dev/code-engine/state";
import { EditorView } from "@duskmoon-dev/code-engine/view";
import { basicSetup } from "@duskmoon-dev/code-engine/setup";
import { javascript } from "@duskmoon-dev/code-engine/lang/javascript";
import { duskMoon } from "@duskmoon-dev/code-engine/theme/duskmoon";

export function mountEditor(parent: HTMLElement, dark = false) {
  const view = new EditorView({
    state: EditorState.create({
      doc: "const answer = 42;",
      extensions: [
        basicSetup, javascript(), duskMoon({ dark }),
        EditorView.contentAttributes.of({ "aria-label": "JavaScript source" }),
      ],
    }),
    parent,
  });
  return () => view.destroy();
}
```

Mount in the browser when a real element is available and destroy the view on teardown. Name the editing surface in the app's language. If several editors share a screen, include the file or field name. Use the exported `language`, `commands`, `lang/*`, `theme/*`, and `keymaps/*` entries as needed. For reconfiguration, preserve view and extension identity across language or theme changes. The `theme/duskmoon` theme uses host CSS variables.

## Element integration

Install `@duskmoon-dev/el-code-engine@2.7.1`. Its dependencies include the matching editor engine.

```js
import "@duskmoon-dev/el-code-engine/register";
```

```html
<el-dm-code-engine language="elixir" theme="duskmoon" show-topbar
                   title="orders.ex" role="group" aria-label="Elixir source"></el-dm-code-engine>
```

The host label names the group. In 2.7.1 it does not reach the inner textbox. Use the direct integration above when you need a named editing surface.

Read and write the element's live `value` property. `input` reports edits and `change` reports the current value on blur. Read `event.detail.value` in either handler. Use `readonly`, `wrap`, and the optional `topbar` or `bottombar` slots as supported. Use a route-level import to load the adapter. Its language modules load on demand and reuse the same exact-version engine.

Use public subpaths in both Bundler and NodeNext TypeScript projects. When deploying under a subpath, exercise a language switch in the deployed app so lazy chunks resolve from the app's actual base URL. [Editor API and language packs](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/packages/engines/code-engine)
