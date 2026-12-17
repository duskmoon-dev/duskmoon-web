# Duskmoon Web

Duskmoon Web delivers Core/Tailwind, CSS Art, Custom Elements, and native React, Phoenix, and Yew components. Each package is independently installable. The public Web packages publish together at the version in [VERSION](VERSION).

[Browse the documentation, playgrounds, and starter projects](https://duskmoon-dev.github.io/duskmoon-web/).

| Use | Packages | Versions |
| --- | --- | --- |
| Tailwind and CSS | `@duskmoon-dev/core`, optional `@duskmoon-dev/css-art` | [![@duskmoon-dev/core version on npm](https://img.shields.io/npm/v/@duskmoon-dev/core/latest?label=%40duskmoon-dev%2Fcore)](https://registry.npmjs.org/%40duskmoon-dev%2Fcore/latest) [![@duskmoon-dev/css-art version on npm](https://img.shields.io/npm/v/@duskmoon-dev/css-art/latest?label=%40duskmoon-dev%2Fcss-art)](https://registry.npmjs.org/%40duskmoon-dev%2Fcss-art/latest) |
| Custom Elements | `@duskmoon-dev/elements`, `@duskmoon-dev/art-elements`, or individual `@duskmoon-dev/el-*` packages | [![@duskmoon-dev/elements version on npm](https://img.shields.io/npm/v/@duskmoon-dev/elements/latest?label=%40duskmoon-dev%2Felements)](https://registry.npmjs.org/%40duskmoon-dev%2Felements/latest) [![@duskmoon-dev/el-base version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-base/latest?label=%40duskmoon-dev%2Fel-base)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-base/latest) [![@duskmoon-dev/art-elements version on npm](https://img.shields.io/npm/v/@duskmoon-dev/art-elements/latest?label=%40duskmoon-dev%2Fart-elements)](https://registry.npmjs.org/%40duskmoon-dev%2Fart-elements/latest) |
| Headless Data Grid | [`@duskmoon-dev/data-grid-core`](packages/engines/data-grid-core) for filtering, sorting, pagination and selection | [![@duskmoon-dev/data-grid-core version on npm](https://img.shields.io/npm/v/@duskmoon-dev/data-grid-core/latest?label=%40duskmoon-dev%2Fdata-grid-core)](https://registry.npmjs.org/%40duskmoon-dev%2Fdata-grid-core/latest) |
| Charts and maps | [`@duskmoon-dev/visualization`](packages/react/visualization) for React charts and offline maps, [`@duskmoon-dev/visualization-core`](packages/engines/visualization-core) for chart layout | [![@duskmoon-dev/visualization version on npm](https://img.shields.io/npm/v/@duskmoon-dev/visualization/latest?label=%40duskmoon-dev%2Fvisualization)](https://registry.npmjs.org/%40duskmoon-dev%2Fvisualization/latest) [![@duskmoon-dev/visualization-core version on npm](https://img.shields.io/npm/v/@duskmoon-dev/visualization-core/latest?label=%40duskmoon-dev%2Fvisualization-core)](https://registry.npmjs.org/%40duskmoon-dev%2Fvisualization-core/latest) |
| Standalone TypeScript editor | [`@duskmoon-dev/code-engine`](packages/engines/code-engine), with optional [`@duskmoon-dev/el-code-engine`](packages/elements/components/code-engine) adapter | [![@duskmoon-dev/code-engine version on npm](https://img.shields.io/npm/v/@duskmoon-dev/code-engine/latest?label=%40duskmoon-dev%2Fcode-engine)](https://registry.npmjs.org/%40duskmoon-dev%2Fcode-engine/latest) [![@duskmoon-dev/el-code-engine version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-code-engine/latest?label=%40duskmoon-dev%2Fel-code-engine)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-code-engine/latest) |
| Standalone SVG icons | [`@duskmoon-dev/icons`](packages/engines/icons), [`duskmoon_icons`](phoenix/apps/duskmoon_icons) on Hex, [`duskmoon-icons`](yew/packages/icons) for Yew | [Web version](VERSION) · [Icon atlas](https://duskmoon-dev.github.io/design/icons/) |
| Native React | `@duskmoon-dev/components`, optional `@duskmoon-dev/art-components` | [![@duskmoon-dev/components version on npm](https://img.shields.io/npm/v/@duskmoon-dev/components/latest?label=%40duskmoon-dev%2Fcomponents)](https://registry.npmjs.org/%40duskmoon-dev%2Fcomponents/latest) [![@duskmoon-dev/art-components version on npm](https://img.shields.io/npm/v/@duskmoon-dev/art-components/latest?label=%40duskmoon-dev%2Fart-components)](https://registry.npmjs.org/%40duskmoon-dev%2Fart-components/latest) |
| Phoenix LiveView | `duskmoon_phoenix` on Hex and npm | [![duskmoon_phoenix version on Hex](https://img.shields.io/hexpm/v/duskmoon_phoenix?label=duskmoon_phoenix+%28Hex%29)](https://hex.pm/packages/duskmoon_phoenix) [![duskmoon_phoenix version on npm](https://img.shields.io/npm/v/duskmoon_phoenix/latest?label=duskmoon_phoenix+%28npm%29)](https://registry.npmjs.org/duskmoon_phoenix/latest) |
| Yew | `yew-duskmoon` and `code-engine` on crates.io, styled with Core CSS | [![yew-duskmoon version on crates.io](https://img.shields.io/crates/v/yew-duskmoon?label=yew-duskmoon)](https://crates.io/crates/yew-duskmoon) [![code-engine version on crates.io](https://img.shields.io/crates/v/code-engine?label=code-engine)](https://crates.io/crates/code-engine) |
| Hologram | Core/Tailwind styles and native Hologram templates | — |

Each npm badge shows the package’s `latest` version and links to its npm registry entry.

<details>
<summary>Individual custom elements</summary>

[![@duskmoon-dev/el-accordion version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-accordion/latest?label=%40duskmoon-dev%2Fel-accordion)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-accordion/latest)
[![@duskmoon-dev/el-alert version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-alert/latest?label=%40duskmoon-dev%2Fel-alert)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-alert/latest)
[![@duskmoon-dev/el-autocomplete version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-autocomplete/latest?label=%40duskmoon-dev%2Fel-autocomplete)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-autocomplete/latest)
[![@duskmoon-dev/el-badge version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-badge/latest?label=%40duskmoon-dev%2Fel-badge)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-badge/latest)
[![@duskmoon-dev/el-bottom-navigation version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-bottom-navigation/latest?label=%40duskmoon-dev%2Fel-bottom-navigation)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-bottom-navigation/latest)
[![@duskmoon-dev/el-bottom-sheet version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-bottom-sheet/latest?label=%40duskmoon-dev%2Fel-bottom-sheet)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-bottom-sheet/latest)
[![@duskmoon-dev/el-breadcrumbs version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-breadcrumbs/latest?label=%40duskmoon-dev%2Fel-breadcrumbs)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-breadcrumbs/latest)
[![@duskmoon-dev/el-button version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-button/latest?label=%40duskmoon-dev%2Fel-button)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-button/latest)
[![@duskmoon-dev/el-card version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-card/latest?label=%40duskmoon-dev%2Fel-card)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-card/latest)
[![@duskmoon-dev/el-carousel version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-carousel/latest?label=%40duskmoon-dev%2Fel-carousel)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-carousel/latest)
[![@duskmoon-dev/el-cascader version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-cascader/latest?label=%40duskmoon-dev%2Fel-cascader)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-cascader/latest)
[![@duskmoon-dev/el-chart version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-chart/latest?label=%40duskmoon-dev%2Fel-chart)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-chart/latest)
[![@duskmoon-dev/el-chat version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-chat/latest?label=%40duskmoon-dev%2Fel-chat)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-chat/latest)
[![@duskmoon-dev/el-chip version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-chip/latest?label=%40duskmoon-dev%2Fel-chip)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-chip/latest)
[![@duskmoon-dev/el-circle-menu version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-circle-menu/latest?label=%40duskmoon-dev%2Fel-circle-menu)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-circle-menu/latest)
[![@duskmoon-dev/el-code-block version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-code-block/latest?label=%40duskmoon-dev%2Fel-code-block)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-code-block/latest)
[![@duskmoon-dev/el-code-engine version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-code-engine/latest?label=%40duskmoon-dev%2Fel-code-engine)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-code-engine/latest)
[![@duskmoon-dev/el-console-page version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-console-page/latest?label=%40duskmoon-dev%2Fel-console-page)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-console-page/latest)
[![@duskmoon-dev/el-countdown version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-countdown/latest?label=%40duskmoon-dev%2Fel-countdown)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-countdown/latest)
[![@duskmoon-dev/el-date-time-picker version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-date-time-picker/latest?label=%40duskmoon-dev%2Fel-date-time-picker)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-date-time-picker/latest)
[![@duskmoon-dev/el-datepicker version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-datepicker/latest?label=%40duskmoon-dev%2Fel-datepicker)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-datepicker/latest)
[![@duskmoon-dev/el-datetime version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-datetime/latest?label=%40duskmoon-dev%2Fel-datetime)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-datetime/latest)
[![@duskmoon-dev/el-dialog version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-dialog/latest?label=%40duskmoon-dev%2Fel-dialog)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-dialog/latest)
[![@duskmoon-dev/el-diff version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-diff/latest?label=%40duskmoon-dev%2Fel-diff)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-diff/latest)
[![@duskmoon-dev/el-drawer version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-drawer/latest?label=%40duskmoon-dev%2Fel-drawer)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-drawer/latest)
[![@duskmoon-dev/el-dropdown version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-dropdown/latest?label=%40duskmoon-dev%2Fel-dropdown)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-dropdown/latest)
[![@duskmoon-dev/el-fab version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-fab/latest?label=%40duskmoon-dev%2Fel-fab)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-fab/latest)
[![@duskmoon-dev/el-file-input version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-file-input/latest?label=%40duskmoon-dev%2Fel-file-input)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-file-input/latest)
[![@duskmoon-dev/el-file-upload version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-file-upload/latest?label=%40duskmoon-dev%2Fel-file-upload)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-file-upload/latest)
[![@duskmoon-dev/el-filter-group version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-filter-group/latest?label=%40duskmoon-dev%2Fel-filter-group)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-filter-group/latest)
[![@duskmoon-dev/el-footer version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-footer/latest?label=%40duskmoon-dev%2Fel-footer)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-footer/latest)
[![@duskmoon-dev/el-form version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-form/latest?label=%40duskmoon-dev%2Fel-form)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-form/latest)
[![@duskmoon-dev/el-form-group version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-form-group/latest?label=%40duskmoon-dev%2Fel-form-group)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-form-group/latest)
[![@duskmoon-dev/el-hero version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-hero/latest?label=%40duskmoon-dev%2Fel-hero)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-hero/latest)
[![@duskmoon-dev/el-home-page version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-home-page/latest?label=%40duskmoon-dev%2Fel-home-page)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-home-page/latest)
[![@duskmoon-dev/el-indicator version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-indicator/latest?label=%40duskmoon-dev%2Fel-indicator)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-indicator/latest)
[![@duskmoon-dev/el-input version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-input/latest?label=%40duskmoon-dev%2Fel-input)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-input/latest)
[![@duskmoon-dev/el-join version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-join/latest?label=%40duskmoon-dev%2Fel-join)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-join/latest)
[![@duskmoon-dev/el-kbd version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-kbd/latest?label=%40duskmoon-dev%2Fel-kbd)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-kbd/latest)
[![@duskmoon-dev/el-link version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-link/latest?label=%40duskmoon-dev%2Fel-link)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-link/latest)
[![@duskmoon-dev/el-loading version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-loading/latest?label=%40duskmoon-dev%2Fel-loading)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-loading/latest)
[![@duskmoon-dev/el-markdown version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-markdown/latest?label=%40duskmoon-dev%2Fel-markdown)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-markdown/latest)
[![@duskmoon-dev/el-markdown-input version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-markdown-input/latest?label=%40duskmoon-dev%2Fel-markdown-input)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-markdown-input/latest)
[![@duskmoon-dev/el-mask version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-mask/latest?label=%40duskmoon-dev%2Fel-mask)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-mask/latest)
[![@duskmoon-dev/el-megamenu version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-megamenu/latest?label=%40duskmoon-dev%2Fel-megamenu)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-megamenu/latest)
[![@duskmoon-dev/el-menu version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-menu/latest?label=%40duskmoon-dev%2Fel-menu)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-menu/latest)
[![@duskmoon-dev/el-navbar version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-navbar/latest?label=%40duskmoon-dev%2Fel-navbar)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-navbar/latest)
[![@duskmoon-dev/el-navigation version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-navigation/latest?label=%40duskmoon-dev%2Fel-navigation)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-navigation/latest)
[![@duskmoon-dev/el-nested-menu version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-nested-menu/latest?label=%40duskmoon-dev%2Fel-nested-menu)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-nested-menu/latest)
[![@duskmoon-dev/el-otp-input version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-otp-input/latest?label=%40duskmoon-dev%2Fel-otp-input)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-otp-input/latest)
[![@duskmoon-dev/el-pagination version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-pagination/latest?label=%40duskmoon-dev%2Fel-pagination)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-pagination/latest)
[![@duskmoon-dev/el-popover version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-popover/latest?label=%40duskmoon-dev%2Fel-popover)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-popover/latest)
[![@duskmoon-dev/el-pro-data-grid version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-pro-data-grid/latest?label=%40duskmoon-dev%2Fel-pro-data-grid)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-pro-data-grid/latest)
[![@duskmoon-dev/el-progress version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-progress/latest?label=%40duskmoon-dev%2Fel-progress)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-progress/latest)
[![@duskmoon-dev/el-radial-progress version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-radial-progress/latest?label=%40duskmoon-dev%2Fel-radial-progress)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-radial-progress/latest)
[![@duskmoon-dev/el-range version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-range/latest?label=%40duskmoon-dev%2Fel-range)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-range/latest)
[![@duskmoon-dev/el-segment-control version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-segment-control/latest?label=%40duskmoon-dev%2Fel-segment-control)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-segment-control/latest)
[![@duskmoon-dev/el-select version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-select/latest?label=%40duskmoon-dev%2Fel-select)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-select/latest)
[![@duskmoon-dev/el-settings version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-settings/latest?label=%40duskmoon-dev%2Fel-settings)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-settings/latest)
[![@duskmoon-dev/el-sidebar-layout version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-sidebar-layout/latest?label=%40duskmoon-dev%2Fel-sidebar-layout)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-sidebar-layout/latest)
[![@duskmoon-dev/el-sign-page version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-sign-page/latest?label=%40duskmoon-dev%2Fel-sign-page)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-sign-page/latest)
[![@duskmoon-dev/el-slider version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-slider/latest?label=%40duskmoon-dev%2Fel-slider)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-slider/latest)
[![@duskmoon-dev/el-stack version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-stack/latest?label=%40duskmoon-dev%2Fel-stack)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-stack/latest)
[![@duskmoon-dev/el-stat version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-stat/latest?label=%40duskmoon-dev%2Fel-stat)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-stat/latest)
[![@duskmoon-dev/el-stepper version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-stepper/latest?label=%40duskmoon-dev%2Fel-stepper)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-stepper/latest)
[![@duskmoon-dev/el-swap version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-swap/latest?label=%40duskmoon-dev%2Fel-swap)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-swap/latest)
[![@duskmoon-dev/el-switch version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-switch/latest?label=%40duskmoon-dev%2Fel-switch)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-switch/latest)
[![@duskmoon-dev/el-table version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-table/latest?label=%40duskmoon-dev%2Fel-table)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-table/latest)
[![@duskmoon-dev/el-tabs version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-tabs/latest?label=%40duskmoon-dev%2Fel-tabs)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-tabs/latest)
[![@duskmoon-dev/el-theme-controller version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-theme-controller/latest?label=%40duskmoon-dev%2Fel-theme-controller)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-theme-controller/latest)
[![@duskmoon-dev/el-time-input version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-time-input/latest?label=%40duskmoon-dev%2Fel-time-input)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-time-input/latest)
[![@duskmoon-dev/el-toggle-switch version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-toggle-switch/latest?label=%40duskmoon-dev%2Fel-toggle-switch)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-toggle-switch/latest)
[![@duskmoon-dev/el-tooltip version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-tooltip/latest?label=%40duskmoon-dev%2Fel-tooltip)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-tooltip/latest)
[![@duskmoon-dev/el-validator version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-validator/latest?label=%40duskmoon-dev%2Fel-validator)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-validator/latest)

</details>

<details>
<summary>Individual CSS art elements</summary>

[![@duskmoon-dev/el-art-atom version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-atom/latest?label=%40duskmoon-dev%2Fel-art-atom)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-atom/latest)
[![@duskmoon-dev/el-art-cat-stargazer version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-cat-stargazer/latest?label=%40duskmoon-dev%2Fel-art-cat-stargazer)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-cat-stargazer/latest)
[![@duskmoon-dev/el-art-circular-gallery version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-circular-gallery/latest?label=%40duskmoon-dev%2Fel-art-circular-gallery)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-circular-gallery/latest)
[![@duskmoon-dev/el-art-color-spin version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-color-spin/latest?label=%40duskmoon-dev%2Fel-art-color-spin)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-color-spin/latest)
[![@duskmoon-dev/el-art-csswitch version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-csswitch/latest?label=%40duskmoon-dev%2Fel-art-csswitch)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-csswitch/latest)
[![@duskmoon-dev/el-art-eclipse version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-eclipse/latest?label=%40duskmoon-dev%2Fel-art-eclipse)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-eclipse/latest)
[![@duskmoon-dev/el-art-flower-animation version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-flower-animation/latest?label=%40duskmoon-dev%2Fel-art-flower-animation)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-flower-animation/latest)
[![@duskmoon-dev/el-art-gemini-input version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-gemini-input/latest?label=%40duskmoon-dev%2Fel-art-gemini-input)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-gemini-input/latest)
[![@duskmoon-dev/el-art-moon version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-moon/latest?label=%40duskmoon-dev%2Fel-art-moon)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-moon/latest)
[![@duskmoon-dev/el-art-mountain version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-mountain/latest?label=%40duskmoon-dev%2Fel-art-mountain)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-mountain/latest)
[![@duskmoon-dev/el-art-plasma-ball version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-plasma-ball/latest?label=%40duskmoon-dev%2Fel-art-plasma-ball)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-plasma-ball/latest)
[![@duskmoon-dev/el-art-snow version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-snow/latest?label=%40duskmoon-dev%2Fel-art-snow)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-snow/latest)
[![@duskmoon-dev/el-art-snowball-preloader version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-snowball-preloader/latest?label=%40duskmoon-dev%2Fel-art-snowball-preloader)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-snowball-preloader/latest)
[![@duskmoon-dev/el-art-sun version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-sun/latest?label=%40duskmoon-dev%2Fel-art-sun)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-sun/latest)
[![@duskmoon-dev/el-art-synthwave-starfield version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-synthwave-starfield/latest?label=%40duskmoon-dev%2Fel-art-synthwave-starfield)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-synthwave-starfield/latest)

</details>

The Phoenix library defaults to native HEEx and lightweight hooks. LiveView can mount React forms, chat, data grids and charts through explicit feature imports. The React packages use Core styling and React peers. The Elements registrations are standalone. The Hologram compiler and runtime are released through [Duskmoon Bundler](https://github.com/duskmoon-dev/duskmoon-bundler).

## Development

```sh
bun install --frozen-lockfile
bun run build:packages
bun run test:packages
bun run verify:react-boundary
```

`packages/` contains the JS libraries. `apps/` contains the JS demos, docs sites, and starters. The `phoenix/` Mix workspace contains the Phoenix library and Storybook, which includes Hologram examples.
The `yew/` Cargo workspace contains three Rust crates and the separate private Trunk demo.

The TypeScript editor uses vendored CodeMirror and Lezer and has zero runtime
dependencies. The Custom Element adapter and Phoenix component use this npm
engine. Yew uses the separate Rust/Tree-sitter implementation on crates.io.
Run the TypeScript editor demo with `bun run --filter @duskmoon-dev/code-engine-playground dev`.

- [Data grid entry points, table tokens and migration](docs/data-grid.md)
- [Workspace layout and JS checks](docs/js-workspace.md)
- [Skills for released packages](skills/README.md)
- [Repository development skills](.agents/skills/README.md)
- [Source history and migration](docs/migration.md)
- [Yew development and consumer setup](yew/README.md)
- [Public package inventory](docs/package-inventory.json)
- [Release and recovery](docs/release.md)
- [Phoenix consumer migration](phoenix/apps/duskmoon_phoenix/guides/migrating-to-duskmoon-web.md)
- [Phoenix renderers and retained integrations](phoenix/docs/component-audit.md)
- [Phoenix browser integrations and bridge contracts](docs/bridge.md)
- [Verification and reproduction](docs/verification.md)
- [Storybook production measurements](docs/performance.md)
