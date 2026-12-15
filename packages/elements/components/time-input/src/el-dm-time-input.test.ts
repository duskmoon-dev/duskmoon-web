import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { type ElDmTimeInput, register } from './index';

register();

describe('ElDmTimeInput', () => {
  let el: ElDmTimeInput;
  let input: HTMLInputElement;

  beforeEach(() => {
    el = document.createElement('el-dm-time-input') as ElDmTimeInput;
    el.value = '09:30';
    document.body.appendChild(el);
    input = el.shadowRoot.querySelector('input')!;
  });

  afterEach(() => el.remove());

  test('preserves the edited time and focus when presentation changes', async () => {
    input.focus();
    input.value = '10:30';
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    expect(el.value).toBe('10:30');
    expect(el.getAttribute('value')).toBe('10:30');
    el.color = 'secondary';
    await Promise.resolve();
    expect(el.shadowRoot.querySelector('.time-input-secondary input')).toBe(input);
    expect(input.value).toBe('10:30');
    expect(el.shadowRoot.activeElement).toBe(input);
  });

  test('synchronizes input, change and clearing exactly once after reconnect', async () => {
    const events: string[] = [];
    for (const name of ['dm-input', 'dm-change']) {
      el.addEventListener(name, (event) => {
        const { value } = (event as CustomEvent).detail;
        expect(el.value).toBe(value);
        events.push(`${name}:${value}`);
      });
    }
    el.remove();
    document.body.appendChild(el);
    const control = el.shadowRoot.querySelector('input')!;
    control.value = '15:20';
    control.dispatchEvent(new Event('change'));
    expect(el.value).toBe('15:20');
    control.value = '';
    control.dispatchEvent(new Event('input'));
    control.dispatchEvent(new Event('change'));
    await Promise.resolve();
    expect(el.getAttribute('value')).toBe('');
    expect(events).toEqual(['dm-change:15:20', 'dm-input:', 'dm-change:']);
  });

  test('updates the live control from attributes and properties without reporting edits', async () => {
    const events: Event[] = [];
    el.addEventListener('dm-input', (event) => events.push(event));
    el.addEventListener('dm-change', (event) => events.push(event));
    el.setAttribute('value', '17:45');
    el.disabled = true;
    await Promise.resolve();
    expect(input.value).toBe('17:45');
    expect(input.disabled).toBe(true);
    el.removeAttribute('value');
    el.disabled = false;
    await Promise.resolve();
    expect(input.value).toBe('');
    expect(input.disabled).toBe(false);
    expect(events).toEqual([]);
  });
});
