/**
 * @duskmoon-dev/el-settings
 *
 * DuskMoon grouped settings UI custom elements
 */

import {
  ElDmSettingsList,
  ElDmSettingsSection,
  ElDmSettingsTile,
  ElDmSettingsLinkTile,
  ElDmSettingsSwitchTile,
  type SettingsHeadingLevel,
  type SettingsSwitchChangeDetail,
} from './el-dm-settings.js';

export {
  ElDmSettingsList,
  ElDmSettingsSection,
  ElDmSettingsTile,
  ElDmSettingsLinkTile,
  ElDmSettingsSwitchTile,
};
export type { SettingsHeadingLevel, SettingsSwitchChangeDetail };

/**
 * Register all DuskMoon settings custom elements.
 */
export function register(): void {
  if (!customElements.get('el-dm-settings-list')) {
    customElements.define('el-dm-settings-list', ElDmSettingsList);
  }
  if (!customElements.get('el-dm-settings-section')) {
    customElements.define('el-dm-settings-section', ElDmSettingsSection);
  }
  if (!customElements.get('el-dm-settings-tile')) {
    customElements.define('el-dm-settings-tile', ElDmSettingsTile);
  }
  if (!customElements.get('el-dm-settings-link-tile')) {
    customElements.define('el-dm-settings-link-tile', ElDmSettingsLinkTile);
  }
  if (!customElements.get('el-dm-settings-switch-tile')) {
    customElements.define('el-dm-settings-switch-tile', ElDmSettingsSwitchTile);
  }
}
