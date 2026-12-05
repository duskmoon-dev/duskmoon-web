# @duskmoon-dev/el-settings

DuskMoon grouped settings UI custom elements built on `@duskmoon-dev/core/components/settings`.

## Elements

- `el-dm-settings-list` — Vertical stack of settings sections
- `el-dm-settings-section` — Grouped settings section with accessible heading, surface container, inset separators, and optional description
- `el-dm-settings-tile` — Static or custom-control settings row
- `el-dm-settings-link-tile` — Navigation settings row with native `<a>`, optional current value, and decorative chevron
- `el-dm-settings-switch-tile` — Form-associated toggle switch settings row with row-labeled native switch control

## Installation

Install the element package alongside `@duskmoon-dev/core` for the theme tokens (`--color-*`) used by the settings surface and switch:

```bash
npm install @duskmoon-dev/el-settings @duskmoon-dev/core
```

## Usage

Import a Core theme (such as `sunshine` or `moonlight`) and register the elements, then activate the theme with `data-theme="sunshine"` on `<html>` or an enclosing container:

```js
import '@duskmoon-dev/core/themes/sunshine';
import '@duskmoon-dev/el-settings/register';
```

```html
<div data-theme="sunshine">
  <el-dm-settings-list>
    <el-dm-settings-section
      title="General"
      description="Device preferences can apply to more than one workspace."
    >
      <el-dm-settings-link-tile
        title="Language"
        value="English"
        href="#language"
      ></el-dm-settings-link-tile>
      <el-dm-settings-switch-tile
        title="Email updates"
        description="Receive a weekly summary."
        name="email_updates"
        checked
      ></el-dm-settings-switch-tile>
      <el-dm-settings-tile title="Release channel">
        <span slot="trailing">Stable</span>
      </el-dm-settings-tile>
    </el-dm-settings-section>
  </el-dm-settings-list>
</div>
```
