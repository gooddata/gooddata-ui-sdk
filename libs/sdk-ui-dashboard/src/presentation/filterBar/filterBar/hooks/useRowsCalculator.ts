// (C) 2021-2026 GoodData Corporation

import { type MutableRefObject, useCallback } from "react";

import { type ContentRect } from "react-measure";

export type CalculatedRows = {
    expandedHeight: number;
    collapsedHeight: number;
    rows: number[];
};

export const CalculatedRowsDefault = { expandedHeight: 56, collapsedHeight: 56, rows: [] };

export function useRowsCalculator(
    element: MutableRefObject<Element | null>,
): (dimensions: ContentRect) => CalculatedRows {
    return useCallback(
        (dimensions) => {
            const current = element.current;
            //no data yet
            if (!current || !dimensions.bounds) {
                return CalculatedRowsDefault;
            }

            const determinedRows = determineRows(current);
            // No filter has a width while the filter bar is not displayed, so there is nothing to measure
            if (determinedRows[0].length === 0) {
                return CalculatedRowsDefault;
            }

            const { height } = dimensions.bounds;
            const rows = createRows(determinedRows);

            return { expandedHeight: height, collapsedHeight: rows[0], rows };
        },
        [element],
    );
}

/**
 * The items of the rows below the first one: the ones that the collapsed filter bar hides.
 */
export function getItemsOfHiddenRows(element: Element): HTMLElement[] {
    return determineRows(element).slice(1).flat();
}

function determineRows(element: Element): HTMLElement[][] {
    const children = Array.prototype.slice.call(element.childNodes);
    let last = Number.MIN_SAFE_INTEGER;

    return children.reduce(
        (rows, item) => {
            const hasWidth = Boolean(item.offsetWidth);
            //NOTE: If element has no width, it can not basically affect row break
            // so we can skip it here
            if (hasWidth) {
                const lastRow = rows[rows.length - 1];
                if (item.offsetLeft <= last) {
                    rows.push([item]);
                } else {
                    lastRow.push(item);
                }
                last = item.offsetLeft;
            }
            return rows;
        },
        [[]] as HTMLElement[][],
    );
}

function createRows(determinedRows: HTMLElement[][]) {
    return determinedRows.map((row) => {
        const itemsHeight = row.map((item) => item.offsetHeight ?? 0);
        return Math.max(...itemsHeight);
    });
}
