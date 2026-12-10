# Skills for released Duskmoon Web packages

These skills cover the npm, Hex and crates.io packages in [Duskmoon Web 2.6.0](https://github.com/duskmoon-dev/duskmoon-web/releases/tag/v2.6.0). Pin Duskmoon packages used together to the same Web version. Copy a skill's entire directory, including its `references/`, into the consuming project.

| Skill | Covers |
| --- | --- |
| [duskmoon-dev-core](duskmoon-dev-core/SKILL.md) | Tailwind v4, themes, grouped Settings and static Data Grid markup |
| [duskmoon-dev-css-art](duskmoon-dev-css-art/SKILL.md) | CSS Art styles, markup and custom properties |
| [duskmoon-elements](duskmoon-elements/SKILL.md) | Element registration, events, slots, grouped Settings and Pro Data Grid |
| [duskmoon-art-elements](duskmoon-art-elements/SKILL.md) | CSS Art as custom elements |
| [duskmoon-components](duskmoon-components/SKILL.md) | Native React and Next.js components, including Data Grid controls and loading states |
| [duskmoon-art-components](duskmoon-art-components/SKILL.md) | React wrappers for CSS Art |
| [duskmoon-phoenix](duskmoon-phoenix/SKILL.md) | Native HEEx forms and Settings, LiveView hooks and optional React or Elements integrations |
| [duskmoon-code-engine](duskmoon-code-engine/SKILL.md) | TypeScript editor and Elements adapter |
| [duskmoon-data-grid-core](duskmoon-data-grid-core/SKILL.md) | Headless row models, numeric and timestamp filters, server paging and browser virtualization |
| [duskmoon-visualization](duskmoon-visualization/SKILL.md) | React charts, offline maps and portable chart layout |
| [duskmoon-yew](duskmoon-yew/SKILL.md) | Yew Settings and Data Grid, Core CSS, Trunk and the Rust editor Worker |

For an interactive Data Grid, start with the Elements, React, Phoenix or Yew skill for your app. Use the headless engine when your app supplies its own renderer. [2.6.0 Data Grid guide](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.6.0/docs/data-grid.md)
