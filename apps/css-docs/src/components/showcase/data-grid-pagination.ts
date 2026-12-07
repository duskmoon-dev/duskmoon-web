export function initOrderPagination(
  grid: HTMLElement,
  totalRows: () => number,
  renderRows: (offset: number, size: number) => void,
) {
  const nav = grid.querySelector<HTMLElement>('nav.pagination')!;
  const buttons = Array.from(nav.querySelectorAll<HTMLButtonElement>('[data-grid-page]'));
  const previous = nav.querySelector<HTMLButtonElement>('[data-grid-previous]')!;
  const next = nav.querySelector<HTMLButtonElement>('[data-grid-next]')!;
  const jump = nav.querySelector<HTMLInputElement>('[data-grid-page-jump]')!;
  const sizeSelect = nav.querySelector<HTMLSelectElement>('[name="page-size"]')!;
  const range = grid.querySelector('[data-grid-page-range]')!;
  let page = Number(nav.querySelector<HTMLElement>('[aria-current="page"]')!.dataset.gridPage);

  function render(requestedPage = page) {
    const total = totalRows();
    const size = Number(sizeSelect.value);
    const count = Math.max(1, Math.ceil(total / size));
    page = Math.max(1, Math.min(requestedPage, count));
    const offset = (page - 1) * size;
    range.textContent = `${total ? offset + 1 : 0}–${Math.min(offset + size, total)} of ${total}`;
    while (buttons.length < count) {
      const number = String(buttons.length + 1);
      const button = nav.ownerDocument.createElement('button');
      button.type = 'button';
      button.className = 'pagination-item';
      button.dataset.gridPage = number;
      button.setAttribute('aria-label', `Page ${number}`);
      button.textContent = number;
      next.before(button);
      buttons.push(button);
    }
    for (const button of buttons) {
      const number = Number(button.dataset.gridPage);
      button.hidden = number > count;
      if (number === page) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
    previous.setAttribute('aria-disabled', String(page === 1));
    next.setAttribute('aria-disabled', String(page === count));
    jump.max = String(count);
    jump.value = String(page);
    renderRows(offset, size);
  }

  function goToPage(number: number) {
    if (Number.isInteger(number) && number >= 1 && number <= Number(jump.max) && number !== page) {
      page = number;
      render();
    } else {
      jump.value = String(page);
    }
  }

  nav.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (button === previous) goToPage(page - 1);
    else if (button === next) goToPage(page + 1);
    else if (button?.dataset.gridPage) goToPage(Number(button.dataset.gridPage));
  });
  jump.addEventListener('change', () => goToPage(jump.valueAsNumber));
  jump.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      goToPage(jump.valueAsNumber);
    }
  });
  sizeSelect.addEventListener('change', () => {
    page = 1;
    render();
  });
  return render;
}
