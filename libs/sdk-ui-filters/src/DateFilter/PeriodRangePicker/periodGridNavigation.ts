// (C) 2026 GoodData Corporation

import {
    addDays,
    addMonths,
    addYears,
    format,
    startOfDay,
    startOfMonth,
    startOfQuarter,
    startOfYear,
} from "date-fns";

export type PeriodGridType = "date" | "month" | "quarter" | "year";

export const YEARS_PER_PAGE = 15;
export const YEAR_COLUMNS = 5;

/**
 * The keys that move the active cell of a period grid.
 */
export type PeriodGridKey =
    | "ArrowLeft"
    | "ArrowRight"
    | "ArrowUp"
    | "ArrowDown"
    | "PageUp"
    | "PageDown"
    | "Home"
    | "End";

const PERIOD_GRID_KEYS: ReadonlySet<string> = new Set<PeriodGridKey>([
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
    "PageUp",
    "PageDown",
    "Home",
    "End",
]);

export function isPeriodGridKey(key: string): key is PeriodGridKey {
    return PERIOD_GRID_KEYS.has(key);
}

/**
 * Returns the first year of the fixed 15-year page that contains `year`. Pages are laid out so that
 * the current year sits in the middle of its page.
 */
export function getYearPageStart(year: number, currentYear: number): number {
    const anchorYear = currentYear - Math.floor(YEARS_PER_PAGE / 2);
    return anchorYear + YEARS_PER_PAGE * Math.floor((year - anchorYear) / YEARS_PER_PAGE);
}

/**
 * The first day of the period that contains `date`.
 */
export function toPeriodStart(type: PeriodGridType, date: Date): Date {
    switch (type) {
        case "date":
            return startOfDay(date);
        case "month":
            return startOfMonth(date);
        case "quarter":
            return startOfQuarter(date);
        case "year":
            return startOfYear(date);
    }
}

export function isSamePeriod(type: PeriodGridType, date: Date, other: Date | null | undefined): boolean {
    return !!other && toPeriodStart(type, date).getTime() === toPeriodStart(type, other).getTime();
}

/**
 * The id of the cell of the period that contains `date`, unique within one picker.
 */
export function getPeriodCellId(idPrefix: string, type: PeriodGridType, date: Date): string {
    return `${idPrefix}-${format(toPeriodStart(type, date), "yyyy-MM-dd")}`;
}

/**
 * The period a grid opens on: the field's own, else the other field's, else the current one.
 */
export function getInitialActiveDate(own: Date | null, other: Date | null, now: Date): Date {
    return own ?? other ?? now;
}

interface IMoveOptions {
    /** The first day of the week, 0 for Sunday. */
    weekStartDay: number;
    currentYear: number;
}

/**
 * Moves the active period of a grid by one key press. Left and right step by one period, up and down by
 * a row, Page Up and Page Down by a year (a page of years in the year grid), and Home and End go to the
 * start or end of the row.
 */
export function moveActiveDate(
    type: PeriodGridType,
    date: Date,
    key: PeriodGridKey,
    { weekStartDay, currentYear }: IMoveOptions,
): Date {
    const start = toPeriodStart(type, date);
    switch (type) {
        case "date": {
            const dayInRow = (start.getDay() - weekStartDay + 7) % 7;
            return moveBy(key, start, {
                step: (n) => addDays(start, n),
                row: 7,
                page: (n) => addYears(start, n),
                rowStart: () => addDays(start, -dayInRow),
                rowEnd: () => addDays(start, 6 - dayInRow),
            });
        }
        case "month": {
            const monthInRow = start.getMonth() % 3;
            return moveBy(key, start, {
                step: (n) => addMonths(start, n),
                row: 3,
                page: (n) => addYears(start, n),
                rowStart: () => addMonths(start, -monthInRow),
                rowEnd: () => addMonths(start, 2 - monthInRow),
            });
        }
        case "quarter": {
            const quarter = Math.floor(start.getMonth() / 3);
            return moveBy(key, start, {
                step: (n) => addMonths(start, 3 * n),
                row: 4,
                page: (n) => addYears(start, n),
                rowStart: () => addMonths(start, -3 * quarter),
                rowEnd: () => addMonths(start, 3 * (3 - quarter)),
            });
        }
        case "year": {
            const pageStart = getYearPageStart(start.getFullYear(), currentYear);
            const yearInRow = (start.getFullYear() - pageStart) % YEAR_COLUMNS;
            return moveBy(key, start, {
                step: (n) => addYears(start, n),
                row: YEAR_COLUMNS,
                page: (n) => addYears(start, YEARS_PER_PAGE * n),
                rowStart: () => addYears(start, -yearInRow),
                rowEnd: () => addYears(start, YEAR_COLUMNS - 1 - yearInRow),
            });
        }
    }
}

function moveBy(
    key: PeriodGridKey,
    start: Date,
    moves: {
        step: (count: number) => Date;
        row: number;
        page: (count: number) => Date;
        rowStart: () => Date;
        rowEnd: () => Date;
    },
): Date {
    switch (key) {
        case "ArrowLeft":
            return moves.step(-1);
        case "ArrowRight":
            return moves.step(1);
        case "ArrowUp":
            return moves.step(-moves.row);
        case "ArrowDown":
            return moves.step(moves.row);
        case "PageUp":
            return moves.page(-1);
        case "PageDown":
            return moves.page(1);
        case "Home":
            return moves.rowStart();
        case "End":
            return moves.rowEnd();
        default:
            return start;
    }
}

/**
 * The first day of the panel a page shows on the left: its month in the day grid, its year in the month
 * and quarter grids, and its 15-year page in the year grid.
 */
function getPanelStart(type: PeriodGridType, date: Date, currentYear: number): Date {
    switch (type) {
        case "date":
            return startOfMonth(date);
        case "month":
        case "quarter":
            return startOfYear(date);
        case "year":
            return new Date(getYearPageStart(date.getFullYear(), currentYear), 0, 1);
    }
}

function addPanels(type: PeriodGridType, date: Date, count: number): Date {
    switch (type) {
        case "date":
            return addMonths(date, count);
        case "month":
        case "quarter":
            return addYears(date, count);
        case "year":
            return addYears(date, YEARS_PER_PAGE * count);
    }
}

/**
 * Whether the period of `date` is in the panels shown for the page `page`: the page's panel and the one
 * after it, or the one 15-year page in the year grid.
 */
export function isDateShown(type: PeriodGridType, date: Date, page: Date, currentYear: number): boolean {
    const firstPanel = getPanelStart(type, page, currentYear);
    const panelCount = type === "year" ? 1 : 2;
    const afterLastPanel = addPanels(type, firstPanel, panelCount);
    return date >= firstPanel && date < afterLastPanel;
}

/**
 * The page that shows `date`: `page` itself when it does, else the page with `date` in the nearest outer
 * panel, the left one before the page and the right one after it.
 */
export function getPageShowing(type: PeriodGridType, date: Date, page: Date, currentYear: number): Date {
    if (isDateShown(type, date, page, currentYear)) {
        return page;
    }
    const datePanel = getPanelStart(type, date, currentYear);
    if (type === "year" || date < getPanelStart(type, page, currentYear)) {
        return datePanel;
    }
    return addPanels(type, datePanel, -1);
}
