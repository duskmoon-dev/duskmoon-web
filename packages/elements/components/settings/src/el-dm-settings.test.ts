import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import {
  ElDmSettingsLinkTile,
  ElDmSettingsList,
  ElDmSettingsSection,
  ElDmSettingsSwitchTile,
  ElDmSettingsTile,
  register,
} from './index';
import { sanitizeHref } from './el-dm-settings';

register();

describe('@duskmoon-dev/el-settings', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  test('registers all settings custom elements and initializes boolean defaults to false', () => {
    expect(customElements.get('el-dm-settings-list')).toBe(ElDmSettingsList);
    expect(customElements.get('el-dm-settings-section')).toBe(ElDmSettingsSection);
    expect(customElements.get('el-dm-settings-tile')).toBe(ElDmSettingsTile);
    expect(customElements.get('el-dm-settings-link-tile')).toBe(ElDmSettingsLinkTile);
    expect(customElements.get('el-dm-settings-switch-tile')).toBe(ElDmSettingsSwitchTile);

    const untouchedSwitch = document.createElement(
      'el-dm-settings-switch-tile',
    ) as ElDmSettingsSwitchTile;
    expect(untouchedSwitch.checked).toBe(false);
    expect(untouchedSwitch.disabled).toBe(false);

    const untouchedTile = document.createElement('el-dm-settings-tile') as ElDmSettingsTile;
    expect(untouchedTile.stacked).toBe(false);
    expect(untouchedTile.description).toBe('');

    const untouchedLink = document.createElement(
      'el-dm-settings-link-tile',
    ) as ElDmSettingsLinkTile;
    expect(untouchedLink.href).toBe('#');
    expect(untouchedLink.href.startsWith('/')).toBe(false);
    expect(untouchedLink.target).toBe('');
    expect(untouchedLink.rel).toBe('');
    expect(untouchedLink.value).toBe('');
    expect(untouchedLink.description).toBe('');
    untouchedLink.setAttribute('href', '/language');
    expect(untouchedLink.href).toBe('/language');
    untouchedLink.removeAttribute('href');
    expect(untouchedLink.href).toBe('#');

    const untouchedSection = document.createElement(
      'el-dm-settings-section',
    ) as ElDmSettingsSection;
    expect(untouchedSection.description).toBe('');
    expect(untouchedSection.headingLevel).toBe(2);
    untouchedSection.setAttribute('heading-level', '4');
    expect(untouchedSection.headingLevel).toBe(4);
    untouchedSection.removeAttribute('heading-level');
    expect(untouchedSection.headingLevel).toBe(2);

    expect(untouchedSwitch.name).toBe('');
    expect(untouchedSwitch.value).toBe('on');
    expect(untouchedSwitch.description).toBe('');
    untouchedSwitch.setAttribute('value', 'custom');
    expect(untouchedSwitch.value).toBe('custom');
    untouchedSwitch.removeAttribute('value');
    expect(untouchedSwitch.value).toBe('on');

    const elements = [
      document.createElement('el-dm-settings-list'),
      document.createElement('el-dm-settings-section'),
      document.createElement('el-dm-settings-tile'),
      document.createElement('el-dm-settings-link-tile'),
      document.createElement('el-dm-settings-switch-tile'),
    ];
    for (const el of elements) {
      expect(el.title).toBe('');
      expect(el.title.trim()).toBe('');
      el.setAttribute('title', 'Temporary');
      expect(el.title).toBe('Temporary');
      el.removeAttribute('title');
      expect(el.title).toBe('');
      expect(el.title.trim()).toBe('');
    }
  });

  test('uses associated external label for accessible name when row has no title', () => {
    const label = document.createElement('label');
    label.textContent = 'External alerts';
    const originalAttachInternals = HTMLElement.prototype.attachInternals;
    HTMLElement.prototype.attachInternals = function attachInternalsMock() {
      return {
        setFormValue: () => {},
        form: null,
        labels: [label],
      } as unknown as ElementInternals;
    };

    try {
      const tile = document.createElement('el-dm-settings-switch-tile') as ElDmSettingsSwitchTile;
      container.appendChild(tile);
      const button = tile.shadowRoot?.querySelector('[role="switch"]') as HTMLButtonElement;
      expect(button.hasAttribute('aria-labelledby')).toBe(false);
      expect(button.getAttribute('aria-label')).toBe('External alerts');

      tile.title = 'Row title';
      tile.setAttribute('title', 'Row title');
      // Force sync via connected update
      container.appendChild(tile);
      expect(button.getAttribute('aria-labelledby')).toBe('tile-title');
      expect(button.hasAttribute('aria-label')).toBe(false);
    } finally {
      HTMLElement.prototype.attachInternals = originalAttachInternals;
    }
  });

  test('forwards host-targeted activation without double-toggling shadow button clicks', async () => {
    container.innerHTML = `
      <el-dm-settings-switch-tile id="notify" title="Notify" name="notify"></el-dm-settings-switch-tile>
    `;
    const tile = container.querySelector('#notify') as ElDmSettingsSwitchTile;
    const button = tile.shadowRoot?.querySelector('[role="switch"]') as HTMLButtonElement;
    const inputs: boolean[] = [];
    tile.addEventListener('input', (event) => {
      inputs.push((event as CustomEvent).detail.checked);
    });

    // Direct host activation (as dispatched by <label for="notify">)
    tile.click();
    await Promise.resolve();
    expect(tile.checked).toBe(true);
    expect(inputs).toEqual([true]);

    // Shadow button click should toggle once, not twice
    button.click();
    await Promise.resolve();
    expect(tile.checked).toBe(false);
    expect(inputs).toEqual([true, false]);
  });

  test('renders grouped section with heading level, list surface, and description', () => {
    container.innerHTML = `
      <el-dm-settings-list>
        <el-dm-settings-section
          title="General"
          heading-level="3"
          description="Applies to all profiles."
        >
          <el-dm-settings-link-tile title="Language" value="English" href="/language"></el-dm-settings-link-tile>
          <el-dm-settings-tile title="Text size" stacked>
            <input slot="trailing" aria-label="Text size" type="range" />
          </el-dm-settings-tile>
        </el-dm-settings-section>
      </el-dm-settings-list>
    `;

    const list = container.querySelector('el-dm-settings-list') as ElDmSettingsList;
    expect(list.shadowRoot?.querySelector('.settings-list')).toBeTruthy();

    const section = container.querySelector('el-dm-settings-section') as ElDmSettingsSection;
    const sectionEl = section.shadowRoot?.querySelector('section.settings-section');
    expect(sectionEl?.getAttribute('aria-labelledby')).toBe('section-title');
    expect(sectionEl?.getAttribute('aria-describedby')).toBe('section-description');

    const heading = section.shadowRoot?.querySelector('h3.settings-section-title');
    expect(heading).toBeTruthy();
    expect(heading?.textContent?.trim()).toBe('General');

    const desc = section.shadowRoot?.querySelector('.settings-section-description') as HTMLElement;
    expect(desc.hidden).toBe(false);
    expect(desc.textContent?.trim()).toBe('Applies to all profiles.');

    const items = section.shadowRoot?.querySelector('.settings-section-items');
    expect(items?.getAttribute('role')).toBe('list');

    const linkTile = container.querySelector('el-dm-settings-link-tile') as ElDmSettingsLinkTile;
    expect(linkTile.getAttribute('role')).toBe('listitem');
    expect(linkTile.hasAttribute('data-settings-divider')).toBe(false);
    const anchor = linkTile.shadowRoot?.querySelector('a.settings-row') as HTMLAnchorElement;
    expect(anchor.getAttribute('href')).toBe('/language');
    expect(anchor.querySelector('.settings-row-chevron')).toBeTruthy();

    const staticTile = container.querySelector('el-dm-settings-tile') as ElDmSettingsTile;
    expect(staticTile.getAttribute('role')).toBe('listitem');
    expect(staticTile.hasAttribute('data-settings-divider')).toBe(true);
    const row = staticTile.shadowRoot?.querySelector('.settings-row');
    expect(row?.classList.contains('settings-row-stacked')).toBe(true);
  });

  test('preserves link tile anchor identity when updating value or title', async () => {
    container.innerHTML = `
      <el-dm-settings-link-tile title="Language" value="English" href="/language"></el-dm-settings-link-tile>
    `;
    const linkTile = container.querySelector('el-dm-settings-link-tile') as ElDmSettingsLinkTile;
    const initialAnchor = linkTile.shadowRoot?.querySelector('a.settings-row') as HTMLAnchorElement;

    linkTile.value = 'French';
    linkTile.title = 'Display language';
    await Promise.resolve();

    const updatedAnchor = linkTile.shadowRoot?.querySelector('a.settings-row') as HTMLAnchorElement;
    expect(updatedAnchor).toBe(initialAnchor);
    expect(linkTile.shadowRoot?.querySelector('slot[name="value"]')?.textContent).toBe('French');
    expect(linkTile.shadowRoot?.querySelector('slot[name="title"]')?.textContent).toBe(
      'Display language',
    );
  });

  test('validates parsed URL protocols and preserves relative destinations', () => {
    expect(sanitizeHref('javascript:alert(1)')).toBe('#');
    expect(sanitizeHref('java\tscript:alert(1)')).toBe('#');
    expect(sanitizeHref('java\nscript:alert(1)')).toBe('#');
    expect(sanitizeHref('\u0001javascript:alert(1)')).toBe('#');
    expect(sanitizeHref('  JaVa\r\nScRiPt:alert(1)')).toBe('#');
    expect(sanitizeHref('data:text/html,<script>alert(1)</script>')).toBe('#');
    expect(sanitizeHref('vbscript:msgbox(1)')).toBe('#');
    expect(sanitizeHref('file:///etc/passwd')).toBe('#');

    expect(sanitizeHref('/language')).toBe('/language');
    expect(sanitizeHref('#display-language')).toBe('#display-language');
    expect(sanitizeHref('./profile?tab=1')).toBe('./profile?tab=1');
    expect(sanitizeHref('@me:settings')).toBe('@me:settings');
    expect(sanitizeHref('https://example.com/settings')).toBe('https://example.com/settings');
    expect(sanitizeHref('mailto:support@example.com')).toBe('mailto:support@example.com');
    expect(sanitizeHref('tel:+15551234')).toBe('tel:+15551234');

    container.innerHTML = `
      <el-dm-settings-link-tile title="Unsafe" href="java&#x09;script:alert(1)"></el-dm-settings-link-tile>
    `;
    const linkTile = container.querySelector('el-dm-settings-link-tile') as ElDmSettingsLinkTile;
    const anchor = linkTile.shadowRoot?.querySelector('a.settings-row') as HTMLAnchorElement;
    expect(anchor.getAttribute('href')).toBe('#');
  });

  test('preserves input identity and emits one input/change event even to ancestor capture listeners', async () => {
    const captureInputs: unknown[] = [];
    const changeDetails: unknown[] = [];
    container.innerHTML = `
      <el-dm-settings-section title="Notifications">
        <el-dm-settings-switch-tile
          title="Email updates"
          description="Receive a weekly summary."
          name="email"
        ></el-dm-settings-switch-tile>
      </el-dm-settings-section>
    `;

    const tile = container.querySelector('el-dm-settings-switch-tile') as ElDmSettingsSwitchTile;
    container.addEventListener(
      'input',
      (event) => {
        captureInputs.push({
          detail: (event as CustomEvent).detail,
          checked: tile.checked,
        });
      },
      true,
    );
    tile.addEventListener('change', (event) => {
      changeDetails.push({
        detail: (event as CustomEvent).detail,
        checked: tile.checked,
      });
    });

    const control = tile.shadowRoot?.querySelector('[role="switch"]') as HTMLButtonElement;
    expect(control).toBeTruthy();
    expect(control.getAttribute('aria-labelledby')).toBe('tile-title');
    expect(control.getAttribute('aria-describedby')).toBe('tile-description');
    expect(control.getAttribute('aria-checked')).toBe('false');

    control.click();
    await Promise.resolve();

    expect(tile.checked).toBe(true);
    expect(control.getAttribute('aria-checked')).toBe('true');
    expect(tile.shadowRoot?.querySelector('[role="switch"]')).toBe(control);
    expect(captureInputs).toEqual([{ detail: { checked: true, name: 'email' }, checked: true }]);
    expect(changeDetails).toEqual([{ detail: { checked: true, name: 'email' }, checked: true }]);

    tile.disabled = true;
    await Promise.resolve();

    expect(tile.shadowRoot?.querySelector('[role="switch"]')).toBe(control);
    expect(control.disabled).toBe(true);
    control.click();
    await Promise.resolve();
    expect(tile.checked).toBe(true);
    expect(captureInputs).toHaveLength(1);
    expect(changeDetails).toHaveLength(1);
  });

  test('synchronizes ElementInternals form value and persisted state, including restore', () => {
    const setFormValue = mock((_value: unknown, _state?: unknown) => {});
    const originalAttachInternals = HTMLElement.prototype.attachInternals;
    HTMLElement.prototype.attachInternals = function attachInternalsMock() {
      return { setFormValue, form: null } as unknown as ElementInternals;
    };

    try {
      const tile = document.createElement('el-dm-settings-switch-tile') as ElDmSettingsSwitchTile;
      tile.setAttribute('title', 'Telemetry');
      tile.setAttribute('name', 'telemetry');
      tile.setAttribute('value', '');
      tile.setAttribute('checked', '');
      container.appendChild(tile);

      expect(ElDmSettingsSwitchTile.formAssociated).toBe(true);
      expect(setFormValue).toHaveBeenLastCalledWith('', 'checked');

      // Synchronous update without waiting for a microtask:
      tile.checked = false;
      expect(setFormValue).toHaveBeenLastCalledWith(null, 'unchecked');

      tile.checked = true;
      expect(setFormValue).toHaveBeenLastCalledWith('', 'checked');

      tile.value = 'enabled';
      expect(setFormValue).toHaveBeenLastCalledWith('enabled', 'checked');

      tile.disabled = true;
      expect(setFormValue).toHaveBeenLastCalledWith(null, 'checked');

      tile.disabled = false;
      expect(setFormValue).toHaveBeenLastCalledWith('enabled', 'checked');

      tile.checked = false;
      tile.formResetCallback();
      expect(tile.checked).toBe(true);
      expect(setFormValue).toHaveBeenLastCalledWith('enabled', 'checked');

      tile.checked = false;
      tile.formStateRestoreCallback('checked');
      expect(tile.checked).toBe(true);
      expect(setFormValue).toHaveBeenLastCalledWith('enabled', 'checked');

      tile.formStateRestoreCallback('unchecked');
      expect(tile.checked).toBe(false);
      expect(setFormValue).toHaveBeenLastCalledWith(null, 'unchecked');
    } finally {
      HTMLElement.prototype.attachInternals = originalAttachInternals;
    }
  });

  test('updates shadow accessible name when host aria-label changes and forwards focus()', () => {
    container.innerHTML = `
      <el-dm-settings-switch-tile aria-label="Alerts" name="alerts"></el-dm-settings-switch-tile>
    `;
    const tile = container.querySelector('el-dm-settings-switch-tile') as ElDmSettingsSwitchTile;
    const button = tile.shadowRoot?.querySelector('[role="switch"]') as HTMLButtonElement;
    expect(button.getAttribute('aria-label')).toBe('Alerts');

    tile.setAttribute('aria-label', 'SMS');
    expect(button.getAttribute('aria-label')).toBe('SMS');

    const focusSpy = mock(() => {});
    button.focus = focusSpy;
    tile.focus();
    expect(focusSpy).toHaveBeenCalledTimes(1);
    expect(tile.checked).toBe(false);
  });

  test('escapes HTML in attribute values', () => {
    container.innerHTML = `
      <el-dm-settings-section title="<script>alert(1)</script>">
        <el-dm-settings-tile title="<b>Bold</b>" description="<i>Italic</i>"></el-dm-settings-tile>
      </el-dm-settings-section>
    `;
    const section = container.querySelector('el-dm-settings-section') as ElDmSettingsSection;
    expect(section.shadowRoot?.querySelector('script')).toBeNull();
    expect(section.shadowRoot?.querySelector('h2')?.textContent?.trim()).toBe(
      '<script>alert(1)</script>',
    );

    const tile = container.querySelector('el-dm-settings-tile') as ElDmSettingsTile;
    expect(tile.shadowRoot?.querySelector('b')).toBeNull();
    expect(tile.shadowRoot?.querySelector('.settings-row-title')?.textContent?.trim()).toBe(
      '<b>Bold</b>',
    );
  });
});
