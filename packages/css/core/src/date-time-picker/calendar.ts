import { iconSvg } from "@duskmoon-dev/icons";
import { icon as chevronLeft } from "@duskmoon-dev/icons/ui/chevron-left";
import { icon as chevronRight } from "@duskmoon-dev/icons/ui/chevron-right";
import dayjs, { type Dayjs } from 'dayjs';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);

interface CalendarOptions {
  month: string;
  today: string;
  selectedDate: string;
  rangeStart?: string;
  rangeEnd?: string;
  minDate?: string;
  maxDate?: string;
  disabledDate?: (date: string) => boolean;
  onMonthChange: (month: string) => void;
  onSelect: (date: string) => void;
  onLayoutChange: () => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FIRST_DATE = '0001-01-01';
const LAST_DATE = '9999-12-31';
const DATE_FORMAT = 'YYYY-MM-DD';
const MONTH_FORMAT = 'YYYY-MM';
const YEAR_COLUMNS = 3;
const YEARS_PER_PAGE = 12;

let nextYearGridId = 0;

function civilDate(date: string): Dayjs {
  // UTC arithmetic keeps each calendar day stable across host time zones and DST.
  return dayjs.utc(`${date}T00:00:00Z`).locale('en');
}

export function shiftMonth(month: string, delta: number): string {
  return civilDate(`${month}-01`).add(delta, 'month').format(MONTH_FORMAT);
}

function keyboardDate(date: Dayjs, event: KeyboardEvent): Dayjs | undefined {
  switch (event.key) {
    case 'ArrowLeft':
      return date.subtract(1, 'day');
    case 'ArrowRight':
      return date.add(1, 'day');
    case 'ArrowUp':
      return date.subtract(7, 'day');
    case 'ArrowDown':
      return date.add(7, 'day');
    case 'Home':
      return date.subtract(date.day(), 'day');
    case 'End':
      return date.add(6 - date.day(), 'day');
    case 'PageUp':
      return date.subtract(1, event.shiftKey ? 'year' : 'month');
    case 'PageDown':
      return date.add(1, event.shiftKey ? 'year' : 'month');
  }
}

function keyboardYear(year: number, first: number, key: string): number | undefined {
  switch (key) {
    case 'ArrowLeft':
      return year - 1;
    case 'ArrowRight':
      return year + 1;
    case 'ArrowUp':
      return year - YEAR_COLUMNS;
    case 'ArrowDown':
      return year + YEAR_COLUMNS;
    case 'Home':
      return first;
    case 'End':
      return first + YEARS_PER_PAGE - 1;
    case 'PageUp':
      return year - YEARS_PER_PAGE;
    case 'PageDown':
      return year + YEARS_PER_PAGE;
  }
}

export function renderCalendar(container: HTMLElement, options: CalendarOptions): void {
  const { month, today, selectedDate, rangeStart, rangeEnd } = options;
  const minDate = options.minDate || FIRST_DATE;
  const maxDate = options.maxDate || LAST_DATE;
  const range = rangeStart !== undefined || rangeEnd !== undefined;
  const visibleMonth = civilDate(`${month}-01`);
  const firstDay = visibleMonth.subtract(visibleMonth.day(), 'day');
  const monthTitle = visibleMonth.format('MMMM YYYY');
  const withinBounds = (value: string) => value >= minDate && value <= maxDate;
  const disabledDate = (value: string) =>
    !withinBounds(value) || Boolean(options.disabledDate?.(value));
  const days = Array.from({ length: 42 }, (_, index) => {
    const day = firstDay.add(index, 'day');
    const value = day.format(DATE_FORMAT);
    return {
      value,
      day,
      inMonth: value.startsWith(month),
      disabled: day.year() < 1 || day.year() > 9999 || disabledDate(value),
    };
  });
  const activeDay = [
    days.find(({ value, inMonth }) => inMonth && value === selectedDate),
    days.find(({ value, inMonth }) => inMonth && value === today),
    days.find(({ inMonth, disabled }) => inMonth && !disabled),
    days.find(({ disabled }) => !disabled),
  ].find((day) => day && !day.disabled)?.value;

  const renderDay = ({ day, value, inMonth, disabled }: (typeof days)[number]) => {
    const start = value === rangeStart;
    const end = value === rangeEnd;
    const interior = Boolean(rangeStart && rangeEnd && rangeStart < value && value < rangeEnd);
    const selected = start || end || value === selectedDate;
    const classes = [
      'datepicker-day',
      !inMonth && 'datepicker-day-other-month',
      value === today && 'datepicker-day-today',
      selected && 'datepicker-day-selected',
      start && !end && 'datepicker-day-range-start',
      end && !start && 'datepicker-day-range-end',
      interior && 'datepicker-day-in-range',
    ]
      .filter(Boolean)
      .join(' ');
    const suffix = start && end ? ', start and end' : start ? ', start' : end ? ', end' : '';

    return `
      <div role="gridcell" aria-selected="${selected || interior}" style="display:grid">
        <button type="button" class="${classes}" data-date="${value}"
          tabindex="${value === activeDay ? 0 : -1}"
          aria-label="${day.format('dddd, MMMM D, YYYY')}${suffix}"
          ${value === today ? 'aria-current="date"' : ''}
          ${disabled ? 'disabled' : ''}>${day.date()}</button>
      </div>
    `;
  };

  if (!container.firstElementChild) {
    const yearsId = `dm-datetime-years-${++nextYearGridId}`;
    container.innerHTML = `
      <div class="datepicker-header">
        <button type="button" class="datepicker-nav-btn" data-calendar-step="-1">${iconSvg(chevronLeft, {size: 16})}</button>
        <button type="button" class="datepicker-title dm-datetime-calendar-title"
          aria-expanded="false" aria-controls="${yearsId}">
          <span aria-live="polite" aria-atomic="true"></span>
        </button>
        <button type="button" class="datepicker-nav-btn" data-calendar-step="1">${iconSvg(chevronRight, {size: 16})}</button>
      </div>
      <div class="datepicker-calendar">
        <div class="datepicker-weekdays" aria-hidden="true">
          ${WEEKDAYS.map((label) => `<span class="datepicker-weekday">${label}</span>`).join('')}
        </div>
        <div class="datepicker-days" role="grid"></div>
      </div>
      <div id="${yearsId}" class="datepicker-years dm-datetime-years" role="grid"
        aria-label="Choose a year" hidden></div>
    `;
  }

  const heading = container.querySelector<HTMLButtonElement>('.dm-datetime-calendar-title')!;
  const title = heading.querySelector('span')!;
  const calendar = container.querySelector<HTMLElement>('.datepicker-calendar')!;
  const yearsGrid = container.querySelector<HTMLElement>('.dm-datetime-years')!;
  const navigation = container.querySelectorAll<HTMLButtonElement>('[data-calendar-step]');
  const grid = container.querySelector<HTMLElement>('.datepicker-days')!;
  const minMonth = minDate.slice(0, 7);
  const maxMonth = maxDate.slice(0, 7);
  const minYear = Number(minDate.slice(0, 4));
  const maxYear = Number(maxDate.slice(0, 4));
  const visibleYear = visibleMonth.year();
  let yearPage: number | null = null;
  let yearCursor = visibleYear;
  grid.setAttribute('aria-label', monthTitle);
  grid.setAttribute('aria-multiselectable', String(range));
  grid.innerHTML = Array.from(
    { length: 6 },
    (_, row) => `
    <div role="row" style="display:contents">
      ${days
        .slice(row * 7, row * 7 + 7)
        .map(renderDay)
        .join('')}
    </div>
  `,
  ).join('');

  function focusDay(date: string) {
    const target = container.querySelector<HTMLButtonElement>(
      `button[data-date="${date}"]:not(:disabled)`,
    );
    if (!target) return;
    const previous = container.querySelector<HTMLButtonElement>('button[data-date][tabindex="0"]');
    if (previous) previous.tabIndex = -1;
    target.tabIndex = 0;
    target.focus({ preventScroll: true });
  }

  function updateNavigation() {
    for (const button of navigation) {
      const previous = button.dataset.calendarStep === '-1';
      const unit = yearPage === null ? 'month' : 'years';
      button.setAttribute('aria-label', `${previous ? 'Previous' : 'Next'} ${unit}`);
      button.disabled =
        yearPage === null
          ? previous
            ? month <= minMonth
            : month >= maxMonth
          : previous
            ? yearPage <= minYear
            : yearPage + YEARS_PER_PAGE > maxYear;
    }
  }

  function showDays(restoreFocus = false) {
    yearPage = null;
    heading.setAttribute('aria-expanded', 'false');
    heading.setAttribute('aria-label', `${monthTitle}, choose year`);
    if (title.textContent !== monthTitle) title.textContent = monthTitle;
    if (restoreFocus) heading.focus({ preventScroll: true });
    calendar.hidden = false;
    yearsGrid.hidden = true;
    updateNavigation();
    if (restoreFocus) options.onLayoutChange();
  }

  function showYears(year: number, moveFocus: boolean) {
    yearCursor = Math.max(minYear, Math.min(maxYear, year));
    const first = Math.floor((yearCursor - 1) / YEARS_PER_PAGE) * YEARS_PER_PAGE + 1;
    const last = Math.min(9999, first + YEARS_PER_PAGE - 1);
    const pageChanged = first !== yearPage;
    if (pageChanged) {
      yearPage = first;
      const cells = Array.from({ length: last - first + 1 }, (_, index) => {
        const value = first + index;
        const selected = value === visibleYear;
        return `<div role="gridcell" aria-selected="${selected}">
          <button type="button" class="datepicker-year${selected ? ' selected' : ''}"
            data-year="${value}" tabindex="-1" ${value < minYear || value > maxYear ? 'disabled' : ''}>${value}</button>
        </div>`;
      });
      yearsGrid.innerHTML = Array.from(
        { length: Math.ceil(cells.length / YEAR_COLUMNS) },
        (_, row) =>
          `<div role="row">${cells.slice(row * YEAR_COLUMNS, (row + 1) * YEAR_COLUMNS).join('')}</div>`,
      ).join('');
    }

    heading.setAttribute('aria-expanded', 'true');
    heading.setAttribute('aria-label', `Return to ${monthTitle} calendar`);
    const pageTitle = `${first}–${last}`;
    if (title.textContent !== pageTitle) title.textContent = pageTitle;
    calendar.hidden = true;
    yearsGrid.hidden = false;
    const previous = yearsGrid.querySelector<HTMLButtonElement>('[tabindex="0"]');
    if (previous) previous.tabIndex = -1;
    const current = yearsGrid.querySelector<HTMLButtonElement>(`[data-year="${yearCursor}"]`)!;
    current.tabIndex = 0;
    if (moveFocus) current.focus({ preventScroll: true });
    updateNavigation();
    if (pageChanged) options.onLayoutChange();
  }

  showDays();
  heading.disabled = minYear > maxYear;
  heading.onclick = () => {
    if (yearPage === null) showYears(visibleYear, true);
    else showDays(true);
  };

  for (const button of navigation) {
    const step = Number(button.dataset.calendarStep);
    button.onclick = () => {
      if (yearPage !== null) {
        showYears(yearCursor + step * YEARS_PER_PAGE, false);
        if (button.disabled) {
          yearsGrid
            .querySelector<HTMLButtonElement>('[tabindex="0"]')
            ?.focus({ preventScroll: true });
        }
        return;
      }
      options.onMonthChange(shiftMonth(month, step));
      container
        .querySelector<HTMLButtonElement>(
          `button[data-calendar-step="${step}"]:not(:disabled), button[data-date][tabindex="0"]`,
        )
        ?.focus({ preventScroll: true });
    };
  }

  yearsGrid.onclick = (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-year]');
    if (!button || button.disabled) return;
    const target = `${button.dataset.year!.padStart(4, '0')}-${month.slice(5)}`;
    const next = target < minMonth ? minMonth : target > maxMonth ? maxMonth : target;
    showDays(true);
    if (next !== month) options.onMonthChange(next);
  };

  container.onkeydown = (event) => {
    if (yearPage === null) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      showDays(true);
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-year]');
    if (!button) return;
    const next = keyboardYear(Number(button.dataset.year), yearPage, event.key);
    if (next === undefined) return;
    event.preventDefault();
    showYears(next, true);
  };

  grid.onclick = (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-date]');
    const date = button?.dataset.date;
    if (!date || button.disabled) return;
    options.onSelect(date);
    focusDay(date);
  };

  grid.onkeydown = (key) => {
    if (key.altKey || key.ctrlKey || key.metaKey) return;
    const button = (key.target as HTMLElement).closest<HTMLButtonElement>('button[data-date]');
    const date = button?.dataset.date;
    if (!date) return;
    const target = keyboardDate(civilDate(date), key);
    if (!target) return;

    key.preventDefault();
    let next = target.format(DATE_FORMAT);
    if (target.year() < 1 || next < minDate) next = minDate;
    if (target.year() > 9999 || next > maxDate) next = maxDate;
    const step = target.isBefore(civilDate(date)) ? -1 : 1;
    for (let offset = 0; offset < 366 && disabledDate(next) && withinBounds(next); offset++) {
      next = civilDate(next).add(step, 'day').format(DATE_FORMAT);
    }
    if (disabledDate(next)) return;
    const nextMonth = next.slice(0, 7);
    if (nextMonth !== month) options.onMonthChange(nextMonth);
    focusDay(next);
  };
}
