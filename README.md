# Duskmoon Web

Duskmoon Web delivers Core/Tailwind, CSS Art, Custom Elements, and native React, Phoenix, and Yew components. Each package is independently installable. The public Web packages publish together at the version in [VERSION](VERSION).

[Browse the documentation, playgrounds, and starter projects](https://duskmoon-dev.github.io/duskmoon-web/).

| Use | Packages | Versions |
| --- | --- | --- |
| Tailwind and CSS | `@duskmoon-dev/core`, optional `@duskmoon-dev/css-art` | [![@duskmoon-dev/core version on npm](https://img.shields.io/npm/v/@duskmoon-dev/core/rc?label=%40duskmoon-dev%2Fcore)](https://registry.npmjs.org/%40duskmoon-dev%2Fcore/rc) [![@duskmoon-dev/css-art version on npm](https://img.shields.io/npm/v/@duskmoon-dev/css-art/rc?label=%40duskmoon-dev%2Fcss-art)](https://registry.npmjs.org/%40duskmoon-dev%2Fcss-art/rc) |
| Custom Elements | `@duskmoon-dev/elements`, `@duskmoon-dev/art-elements`, or individual `@duskmoon-dev/el-*` packages | [![@duskmoon-dev/elements version on npm](https://img.shields.io/npm/v/@duskmoon-dev/elements/rc?label=%40duskmoon-dev%2Felements)](https://registry.npmjs.org/%40duskmoon-dev%2Felements/rc) [![@duskmoon-dev/el-base version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-base/rc?label=%40duskmoon-dev%2Fel-base)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-base/rc) [![@duskmoon-dev/art-elements version on npm](https://img.shields.io/npm/v/@duskmoon-dev/art-elements/rc?label=%40duskmoon-dev%2Fart-elements)](https://registry.npmjs.org/%40duskmoon-dev%2Fart-elements/rc) |
| Standalone TypeScript editor | [`@duskmoon-dev/code-engine`](packages/engines/code-engine), with optional [`@duskmoon-dev/el-code-engine`](packages/elements/components/code-engine) adapter | [![@duskmoon-dev/code-engine version on npm](https://img.shields.io/npm/v/@duskmoon-dev/code-engine/rc?label=%40duskmoon-dev%2Fcode-engine)](https://registry.npmjs.org/%40duskmoon-dev%2Fcode-engine/rc) [![@duskmoon-dev/el-code-engine version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-code-engine/rc?label=%40duskmoon-dev%2Fel-code-engine)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-code-engine/rc) |
| Native React | `@duskmoon-dev/components`, optional `@duskmoon-dev/art-components` | [![@duskmoon-dev/components version on npm](https://img.shields.io/npm/v/@duskmoon-dev/components/rc?label=%40duskmoon-dev%2Fcomponents)](https://registry.npmjs.org/%40duskmoon-dev%2Fcomponents/rc) [![@duskmoon-dev/art-components version on npm](https://img.shields.io/npm/v/@duskmoon-dev/art-components/rc?label=%40duskmoon-dev%2Fart-components)](https://registry.npmjs.org/%40duskmoon-dev%2Fart-components/rc) |
| Phoenix LiveView | `duskmoon_phoenix` on Hex and npm | [![duskmoon_phoenix version on Hex](https://img.shields.io/hexpm/v/duskmoon_phoenix?label=duskmoon_phoenix+%28Hex%29)](https://hex.pm/packages/duskmoon_phoenix) [![duskmoon_phoenix version on npm](https://img.shields.io/npm/v/duskmoon_phoenix/rc?label=duskmoon_phoenix+%28npm%29)](https://registry.npmjs.org/duskmoon_phoenix/rc) |
| Yew | `yew-duskmoon` and `code-engine` on crates.io, styled with Core CSS | [![yew-duskmoon version on crates.io](https://img.shields.io/crates/v/yew-duskmoon?label=yew-duskmoon)](https://crates.io/crates/yew-duskmoon) [![code-engine version on crates.io](https://img.shields.io/crates/v/code-engine?label=code-engine)](https://crates.io/crates/code-engine) |
| Hologram | Core/Tailwind styles and native Hologram templates | — |

npm badges follow the `rc` dist-tag and link to that release in the npm registry.

<details>
<summary>Individual custom elements</summary>

[![@duskmoon-dev/el-accordion version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-accordion/rc?label=%40duskmoon-dev%2Fel-accordion)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-accordion/rc)
[![@duskmoon-dev/el-alert version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-alert/rc?label=%40duskmoon-dev%2Fel-alert)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-alert/rc)
[![@duskmoon-dev/el-autocomplete version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-autocomplete/rc?label=%40duskmoon-dev%2Fel-autocomplete)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-autocomplete/rc)
[![@duskmoon-dev/el-badge version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-badge/rc?label=%40duskmoon-dev%2Fel-badge)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-badge/rc)
[![@duskmoon-dev/el-bottom-navigation version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-bottom-navigation/rc?label=%40duskmoon-dev%2Fel-bottom-navigation)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-bottom-navigation/rc)
[![@duskmoon-dev/el-bottom-sheet version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-bottom-sheet/rc?label=%40duskmoon-dev%2Fel-bottom-sheet)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-bottom-sheet/rc)
[![@duskmoon-dev/el-breadcrumbs version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-breadcrumbs/rc?label=%40duskmoon-dev%2Fel-breadcrumbs)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-breadcrumbs/rc)
[![@duskmoon-dev/el-button version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-button/rc?label=%40duskmoon-dev%2Fel-button)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-button/rc)
[![@duskmoon-dev/el-card version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-card/rc?label=%40duskmoon-dev%2Fel-card)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-card/rc)
[![@duskmoon-dev/el-carousel version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-carousel/rc?label=%40duskmoon-dev%2Fel-carousel)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-carousel/rc)
[![@duskmoon-dev/el-cascader version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-cascader/rc?label=%40duskmoon-dev%2Fel-cascader)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-cascader/rc)
[![@duskmoon-dev/el-chart version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-chart/rc?label=%40duskmoon-dev%2Fel-chart)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-chart/rc)
[![@duskmoon-dev/el-chat version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-chat/rc?label=%40duskmoon-dev%2Fel-chat)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-chat/rc)
[![@duskmoon-dev/el-chip version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-chip/rc?label=%40duskmoon-dev%2Fel-chip)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-chip/rc)
[![@duskmoon-dev/el-circle-menu version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-circle-menu/rc?label=%40duskmoon-dev%2Fel-circle-menu)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-circle-menu/rc)
[![@duskmoon-dev/el-code-block version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-code-block/rc?label=%40duskmoon-dev%2Fel-code-block)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-code-block/rc)
[![@duskmoon-dev/el-code-engine version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-code-engine/rc?label=%40duskmoon-dev%2Fel-code-engine)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-code-engine/rc)
[![@duskmoon-dev/el-console-page version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-console-page/rc?label=%40duskmoon-dev%2Fel-console-page)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-console-page/rc)
[![@duskmoon-dev/el-countdown version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-countdown/rc?label=%40duskmoon-dev%2Fel-countdown)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-countdown/rc)
[![@duskmoon-dev/el-datepicker version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-datepicker/rc?label=%40duskmoon-dev%2Fel-datepicker)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-datepicker/rc)
[![@duskmoon-dev/el-datetime version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-datetime/rc?label=%40duskmoon-dev%2Fel-datetime)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-datetime/rc)
[![@duskmoon-dev/el-dialog version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-dialog/rc?label=%40duskmoon-dev%2Fel-dialog)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-dialog/rc)
[![@duskmoon-dev/el-diff version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-diff/rc?label=%40duskmoon-dev%2Fel-diff)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-diff/rc)
[![@duskmoon-dev/el-drawer version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-drawer/rc?label=%40duskmoon-dev%2Fel-drawer)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-drawer/rc)
[![@duskmoon-dev/el-dropdown version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-dropdown/rc?label=%40duskmoon-dev%2Fel-dropdown)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-dropdown/rc)
[![@duskmoon-dev/el-fab version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-fab/rc?label=%40duskmoon-dev%2Fel-fab)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-fab/rc)
[![@duskmoon-dev/el-file-input version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-file-input/rc?label=%40duskmoon-dev%2Fel-file-input)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-file-input/rc)
[![@duskmoon-dev/el-file-upload version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-file-upload/rc?label=%40duskmoon-dev%2Fel-file-upload)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-file-upload/rc)
[![@duskmoon-dev/el-filter-group version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-filter-group/rc?label=%40duskmoon-dev%2Fel-filter-group)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-filter-group/rc)
[![@duskmoon-dev/el-footer version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-footer/rc?label=%40duskmoon-dev%2Fel-footer)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-footer/rc)
[![@duskmoon-dev/el-form version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-form/rc?label=%40duskmoon-dev%2Fel-form)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-form/rc)
[![@duskmoon-dev/el-form-group version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-form-group/rc?label=%40duskmoon-dev%2Fel-form-group)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-form-group/rc)
[![@duskmoon-dev/el-hero version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-hero/rc?label=%40duskmoon-dev%2Fel-hero)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-hero/rc)
[![@duskmoon-dev/el-home-page version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-home-page/rc?label=%40duskmoon-dev%2Fel-home-page)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-home-page/rc)
[![@duskmoon-dev/el-indicator version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-indicator/rc?label=%40duskmoon-dev%2Fel-indicator)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-indicator/rc)
[![@duskmoon-dev/el-input version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-input/rc?label=%40duskmoon-dev%2Fel-input)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-input/rc)
[![@duskmoon-dev/el-join version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-join/rc?label=%40duskmoon-dev%2Fel-join)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-join/rc)
[![@duskmoon-dev/el-kbd version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-kbd/rc?label=%40duskmoon-dev%2Fel-kbd)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-kbd/rc)
[![@duskmoon-dev/el-link version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-link/rc?label=%40duskmoon-dev%2Fel-link)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-link/rc)
[![@duskmoon-dev/el-loading version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-loading/rc?label=%40duskmoon-dev%2Fel-loading)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-loading/rc)
[![@duskmoon-dev/el-markdown version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-markdown/rc?label=%40duskmoon-dev%2Fel-markdown)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-markdown/rc)
[![@duskmoon-dev/el-markdown-input version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-markdown-input/rc?label=%40duskmoon-dev%2Fel-markdown-input)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-markdown-input/rc)
[![@duskmoon-dev/el-mask version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-mask/rc?label=%40duskmoon-dev%2Fel-mask)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-mask/rc)
[![@duskmoon-dev/el-megamenu version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-megamenu/rc?label=%40duskmoon-dev%2Fel-megamenu)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-megamenu/rc)
[![@duskmoon-dev/el-menu version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-menu/rc?label=%40duskmoon-dev%2Fel-menu)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-menu/rc)
[![@duskmoon-dev/el-navbar version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-navbar/rc?label=%40duskmoon-dev%2Fel-navbar)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-navbar/rc)
[![@duskmoon-dev/el-navigation version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-navigation/rc?label=%40duskmoon-dev%2Fel-navigation)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-navigation/rc)
[![@duskmoon-dev/el-nested-menu version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-nested-menu/rc?label=%40duskmoon-dev%2Fel-nested-menu)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-nested-menu/rc)
[![@duskmoon-dev/el-otp-input version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-otp-input/rc?label=%40duskmoon-dev%2Fel-otp-input)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-otp-input/rc)
[![@duskmoon-dev/el-pagination version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-pagination/rc?label=%40duskmoon-dev%2Fel-pagination)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-pagination/rc)
[![@duskmoon-dev/el-popover version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-popover/rc?label=%40duskmoon-dev%2Fel-popover)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-popover/rc)
[![@duskmoon-dev/el-pro-data-grid version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-pro-data-grid/rc?label=%40duskmoon-dev%2Fel-pro-data-grid)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-pro-data-grid/rc)
[![@duskmoon-dev/el-progress version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-progress/rc?label=%40duskmoon-dev%2Fel-progress)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-progress/rc)
[![@duskmoon-dev/el-radial-progress version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-radial-progress/rc?label=%40duskmoon-dev%2Fel-radial-progress)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-radial-progress/rc)
[![@duskmoon-dev/el-range version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-range/rc?label=%40duskmoon-dev%2Fel-range)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-range/rc)
[![@duskmoon-dev/el-segment-control version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-segment-control/rc?label=%40duskmoon-dev%2Fel-segment-control)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-segment-control/rc)
[![@duskmoon-dev/el-select version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-select/rc?label=%40duskmoon-dev%2Fel-select)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-select/rc)
[![@duskmoon-dev/el-sidebar-layout version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-sidebar-layout/rc?label=%40duskmoon-dev%2Fel-sidebar-layout)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-sidebar-layout/rc)
[![@duskmoon-dev/el-sign-page version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-sign-page/rc?label=%40duskmoon-dev%2Fel-sign-page)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-sign-page/rc)
[![@duskmoon-dev/el-slider version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-slider/rc?label=%40duskmoon-dev%2Fel-slider)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-slider/rc)
[![@duskmoon-dev/el-stack version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-stack/rc?label=%40duskmoon-dev%2Fel-stack)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-stack/rc)
[![@duskmoon-dev/el-stat version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-stat/rc?label=%40duskmoon-dev%2Fel-stat)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-stat/rc)
[![@duskmoon-dev/el-stepper version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-stepper/rc?label=%40duskmoon-dev%2Fel-stepper)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-stepper/rc)
[![@duskmoon-dev/el-swap version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-swap/rc?label=%40duskmoon-dev%2Fel-swap)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-swap/rc)
[![@duskmoon-dev/el-switch version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-switch/rc?label=%40duskmoon-dev%2Fel-switch)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-switch/rc)
[![@duskmoon-dev/el-table version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-table/rc?label=%40duskmoon-dev%2Fel-table)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-table/rc)
[![@duskmoon-dev/el-tabs version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-tabs/rc?label=%40duskmoon-dev%2Fel-tabs)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-tabs/rc)
[![@duskmoon-dev/el-theme-controller version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-theme-controller/rc?label=%40duskmoon-dev%2Fel-theme-controller)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-theme-controller/rc)
[![@duskmoon-dev/el-time-input version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-time-input/rc?label=%40duskmoon-dev%2Fel-time-input)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-time-input/rc)
[![@duskmoon-dev/el-toggle-switch version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-toggle-switch/rc?label=%40duskmoon-dev%2Fel-toggle-switch)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-toggle-switch/rc)
[![@duskmoon-dev/el-tooltip version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-tooltip/rc?label=%40duskmoon-dev%2Fel-tooltip)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-tooltip/rc)
[![@duskmoon-dev/el-validator version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-validator/rc?label=%40duskmoon-dev%2Fel-validator)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-validator/rc)

</details>

<details>
<summary>Individual CSS art elements</summary>

[![@duskmoon-dev/el-art-atom version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-atom/rc?label=%40duskmoon-dev%2Fel-art-atom)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-atom/rc)
[![@duskmoon-dev/el-art-cat-stargazer version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-cat-stargazer/rc?label=%40duskmoon-dev%2Fel-art-cat-stargazer)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-cat-stargazer/rc)
[![@duskmoon-dev/el-art-circular-gallery version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-circular-gallery/rc?label=%40duskmoon-dev%2Fel-art-circular-gallery)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-circular-gallery/rc)
[![@duskmoon-dev/el-art-color-spin version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-color-spin/rc?label=%40duskmoon-dev%2Fel-art-color-spin)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-color-spin/rc)
[![@duskmoon-dev/el-art-csswitch version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-csswitch/rc?label=%40duskmoon-dev%2Fel-art-csswitch)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-csswitch/rc)
[![@duskmoon-dev/el-art-eclipse version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-eclipse/rc?label=%40duskmoon-dev%2Fel-art-eclipse)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-eclipse/rc)
[![@duskmoon-dev/el-art-flower-animation version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-flower-animation/rc?label=%40duskmoon-dev%2Fel-art-flower-animation)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-flower-animation/rc)
[![@duskmoon-dev/el-art-gemini-input version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-gemini-input/rc?label=%40duskmoon-dev%2Fel-art-gemini-input)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-gemini-input/rc)
[![@duskmoon-dev/el-art-moon version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-moon/rc?label=%40duskmoon-dev%2Fel-art-moon)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-moon/rc)
[![@duskmoon-dev/el-art-mountain version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-mountain/rc?label=%40duskmoon-dev%2Fel-art-mountain)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-mountain/rc)
[![@duskmoon-dev/el-art-plasma-ball version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-plasma-ball/rc?label=%40duskmoon-dev%2Fel-art-plasma-ball)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-plasma-ball/rc)
[![@duskmoon-dev/el-art-snow version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-snow/rc?label=%40duskmoon-dev%2Fel-art-snow)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-snow/rc)
[![@duskmoon-dev/el-art-snowball-preloader version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-snowball-preloader/rc?label=%40duskmoon-dev%2Fel-art-snowball-preloader)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-snowball-preloader/rc)
[![@duskmoon-dev/el-art-sun version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-sun/rc?label=%40duskmoon-dev%2Fel-art-sun)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-sun/rc)
[![@duskmoon-dev/el-art-synthwave-starfield version on npm](https://img.shields.io/npm/v/@duskmoon-dev/el-art-synthwave-starfield/rc?label=%40duskmoon-dev%2Fel-art-synthwave-starfield)](https://registry.npmjs.org/%40duskmoon-dev%2Fel-art-synthwave-starfield/rc)

</details>

The Phoenix library defaults to native HEEx and lightweight hooks. LiveView can mount the native React Form and Chat through explicit feature imports. The React packages use Core styling and React peers. The Elements registrations are standalone. The Hologram compiler and runtime are released through [Duskmoon Bundler](https://github.com/duskmoon-dev/duskmoon-bundler).

## Development

```sh
bun install --frozen-lockfile
bun run build:packages
bun run test:packages
bun run verify:react-boundary
```

`packages/` contains the JS libraries. `apps/` contains the JS demos, docs sites, and starters. The `phoenix/` Mix workspace contains the Phoenix library and Storybook, which includes Hologram examples.
The `yew/` Cargo workspace contains both Rust crates and the separate private Trunk demo.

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
- [React Form and Chat bridge contracts](docs/bridge.md)
- [Verification and reproduction](docs/verification.md)
- [Storybook production measurements](docs/performance.md)
