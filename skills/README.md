# Design and build with Duskmoon Web

These skills guide AI assistants working in applications that consume [Duskmoon Web 2.7.1](https://github.com/duskmoon-dev/duskmoon-web/releases/tag/v2.7.1). Copy each selected directory with its `references/` intact. Each skill works independently. Keep the application's installed version in mind when using the examples. Pin Duskmoon Web packages used together to the same release.

## Start from the request

- **“Design an order queue for phones and desktops.”** Start with [duskmoon-design](duskmoon-design/SKILL.md). Decide what needs comparing, how to narrow the results and which action belongs to a row. Add the skill for the app's renderer when implementing the screen.
- **“Add a notification preference to this LiveView.”** Start with [duskmoon-phoenix](duskmoon-phoenix/SKILL.md). A native settings switch and a form can handle this without a second renderer.
- **“Use the same Back icon in React and Yew, including RTL.”** Start with [duskmoon-icons](duskmoon-icons/SKILL.md). Choose a semantic navigation role and pass the reading direction.

## Choose the rendering layer

| Skill | When to use it |
| --- | --- |
| [duskmoon-design](duskmoon-design/SKILL.md) | Turn a brief, wireframe or screenshot into a Duskmoon layout, component choices, theme roles and interaction states |
| [duskmoon-dev-core](duskmoon-dev-core/SKILL.md) | Style native HTML with Core, Tailwind v4, page layouts, settings, forms and static grids |
| [duskmoon-components](duskmoon-components/SKILL.md) | Build native React or Next.js interfaces with composed workflows and controlled components |
| [duskmoon-elements](duskmoon-elements/SKILL.md) | Register browser custom elements and connect attributes, properties, slots, events and CSS parts |
| [duskmoon-phoenix](duskmoon-phoenix/SKILL.md) | Render native HEEx, attach LiveView hooks or opt into specific React and Elements features |
| [duskmoon-yew](duskmoon-yew/SKILL.md) | Build Yew views with Core CSS, Trunk, grid controls, pickers and Rust editor assets |

## Add a capability

| Skill | When to use it |
| --- | --- |
| [duskmoon-icons](duskmoon-icons/SKILL.md) | Select and render original icons in TypeScript, React, HEEx or Yew, with labels, variants, RTL and artwork notices |
| [duskmoon-visualization](duskmoon-visualization/SKILL.md) | Choose and render React charts, offline maps or headless chart geometry |
| [duskmoon-data-grid-core](duskmoon-data-grid-core/SKILL.md) | Supply a custom renderer for the headless query, selection, paging and virtualization engine |
| [duskmoon-code-engine](duskmoon-code-engine/SKILL.md) | Mount the TypeScript editor or its Elements adapter and manage its lifecycle |
| [duskmoon-dev-css-art](duskmoon-dev-css-art/SKILL.md) | Compose CSS Art using HTML and public custom properties |
| [duskmoon-art-components](duskmoon-art-components/SKILL.md) | Use typed React wrappers for CSS Art |
| [duskmoon-art-elements](duskmoon-art-elements/SKILL.md) | Embed CSS Art in custom elements |

For a ready-made interactive grid, use the app's renderer skill first. The [Data Grid guide](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/docs/data-grid.md) compares the packaged renderers and the headless model.
