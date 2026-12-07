export const actionAnchor = (label: string, gridId = 'core-orders') => gridId + '-' + label.toLowerCase().replaceAll(' ', '-');

interface IconButton {
  label: string;
  description: string;
  glyph: string;
  classes: string;
  attributes?: string;
  toggleHint?: boolean;
}

export function iconButton({ label, description, glyph, classes, attributes = '', toggleHint = false }: IconButton, gridId = 'core-orders') {
  const anchor = actionAnchor(label, gridId);
  const hint = anchor + '-hint';
  return `<button type="button" class="${classes}" aria-label="${label}" interestfor="${hint}" aria-describedby="${hint}" style="anchor-name: --${anchor}"${toggleHint ? ` popovertarget="${hint}"` : ''}${attributes ? ' ' + attributes : ''}>${glyph}</button>
    <span id="${hint}" role="tooltip" popover="hint" class="tooltip tooltip-rich tooltip-top" style="position-anchor: --${anchor}">
      <span class="tooltip-rich-title">${label}</span>
      <span class="tooltip-rich-description">${description}</span>
    </span>`;
}
