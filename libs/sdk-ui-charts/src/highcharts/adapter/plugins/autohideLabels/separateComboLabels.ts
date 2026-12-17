// (C) 2026 GoodData Corporation

import { type IRectBySize, isIntersecting } from "../../../chartTypes/_chartCreators/helpers.js";
import { convertToChartType, isAreaChart, isLineChart } from "../../../chartTypes/_util/common.js";

/**
 * Parts of the Highcharts label, point, series and chart internals used to place the labels.
 */
export interface IComboLabel {
    alignAttr?: { x: number; y: number };
    width: number;
    height: number;
    padding?: number;
    box?: unknown;
    visibility?: string;
    parentGroup?: { translateX?: number; translateY?: number; opacity?: number };
    attr: (attributes: { y?: number; opacity?: number }) => unknown;
    css: (styles: { pointerEvents: string }) => unknown;
}

export interface IComboPoint {
    plotY?: number;
    dataLabel?: IComboLabel;
}

export interface IComboSeries {
    type?: string;
    visible?: boolean;
    points?: IComboPoint[];
}

export interface IComboAxis {
    stacking?: { stacks?: Record<string, Record<string, { label?: IComboLabel }>> };
}

export interface IComboChart {
    series?: IComboSeries[];
    yAxis?: IComboAxis[];
    plotTop: number;
    plotHeight: number;
}

interface IMovedLabel {
    alignAttr: { x: number; y: number };
    y: number;
}

interface ILabelledPoint {
    point: IComboPoint;
    label: IComboLabel;
}

interface IBoxEntry {
    box: IRectBySize;
    fixed: boolean;
    hidden?: boolean;
}

interface IPlacedLabel extends ILabelledPoint, IBoxEntry {}

const movedLabels = new WeakMap<IComboLabel, IMovedLabel>();
const hiddenLabels = new WeakSet<IComboLabel>();

export function isLineOrAreaSeries(series: IComboSeries): boolean {
    const type = convertToChartType(series.type ?? "") ?? undefined;
    return isLineChart(type) || isAreaChart(type);
}

function getVisibleSeries(chart: IComboChart): IComboSeries[] {
    return (chart.series ?? []).filter((series) => series.visible);
}

// the text box Highcharts compares in hideOverlappingLabels
export function getLabelBox(label: IComboLabel): IRectBySize | undefined {
    const { alignAttr, parentGroup } = label;
    if (!alignAttr || !parentGroup || label.visibility === "hidden" || parentGroup.opacity === 0) {
        return undefined;
    }
    const padding = label.box ? 0 : (label.padding ?? 0);
    return {
        x: alignAttr.x + (parentGroup.translateX ?? 0) + padding,
        y: alignAttr.y + (parentGroup.translateY ?? 0) + padding,
        width: label.width - 2 * padding,
        height: label.height - 2 * padding,
    };
}

function getLabelBoxes(labels: IComboLabel[]): IRectBySize[] {
    return labels.flatMap((label) => {
        const box = getLabelBox(label);
        return box ? [box] : [];
    });
}

function getLabelledPoints(series: IComboSeries[]): ILabelledPoint[] {
    return series
        .flatMap((item) => item.points ?? [])
        .flatMap((point) => (point.dataLabel ? [{ point, label: point.dataLabel }] : []));
}

function getStackTotalLabels(chart: IComboChart): IComboLabel[] {
    return (chart.yAxis ?? [])
        .flatMap((axis) => Object.values(axis.stacking?.stacks ?? {}))
        .flatMap((stack) => Object.values(stack))
        .flatMap((item) => (item.label ? [item.label] : []));
}

function hideLabel(label: IComboLabel): void {
    hiddenLabels.add(label);
    label.attr({ opacity: 0 });
    label.css({ pointerEvents: "none" });
}

function restoreLabel(label: IComboLabel): void {
    if (hiddenLabels.delete(label)) {
        label.attr({ opacity: 1 });
        label.css({ pointerEvents: "auto" });
    }
    const moved = movedLabels.get(label);
    if (!moved) {
        return;
    }
    movedLabels.delete(label);
    // Highcharts replaces alignAttr when it aligns the label again
    if (label.alignAttr === moved.alignAttr) {
        label.alignAttr.y = moved.y;
        label.attr({ y: moved.y });
    }
}

function moveLabel(label: IComboLabel, offset: number): void {
    const { alignAttr } = label;
    if (!alignAttr) {
        return;
    }
    movedLabels.set(label, { alignAttr, y: alignAttr.y });
    alignAttr.y += offset;
    label.attr({ y: alignAttr.y });
}

// entries are sorted by box.x; a label only meets the labels that share a part of its width
function getNeighbours(entries: IBoxEntry[], maxWidth: number, self: IBoxEntry): IBoxEntry[] {
    const { x, width } = self.box;
    let low = 0;
    let high = entries.length;
    while (low < high) {
        const middle = (low + high) >> 1;
        if (entries[middle].box.x < x - maxWidth) {
            low = middle + 1;
        } else {
            high = middle;
        }
    }

    const neighbours: IBoxEntry[] = [];
    for (let index = low; index < entries.length && entries[index].box.x < x + width; index++) {
        const entry = entries[index];
        if (entry !== self && !entry.hidden && entry.box.x + entry.box.width > x) {
            neighbours.push(entry);
        }
    }
    return neighbours;
}

// the top of the highest label above the limit that the box intersects, Infinity when there is none
function getTopOfBlocking(box: IRectBySize, others: IBoxEntry[], limit: number = Infinity): number {
    let top = Infinity;
    for (const other of others) {
        if (other.box.y < limit && other.box.y < top && isIntersecting(box, other.box)) {
            top = other.box.y;
        }
    }
    return top;
}

function getFreeBox(
    { label, point, box }: IPlacedLabel,
    overlapped: IBoxEntry[],
    neighbours: IBoxEntry[],
    plotBottom: number,
): IRectBySize | undefined {
    const pointY = (point.plotY ?? 0) + (label.parentGroup?.translateY ?? 0);
    // the label keeps the distance it has from its point, so it never covers the marker
    const distance = Math.max(pointY - (box.y + box.height), box.y - pointY, 0);
    const isFree = (candidate: IRectBySize): boolean =>
        candidate.y >= 0 &&
        candidate.y + candidate.height <= plotBottom &&
        (candidate.y + candidate.height <= pointY - distance || candidate.y >= pointY + distance) &&
        !neighbours.some((other) => isIntersecting(candidate, other.box));
    const boxAbove = { ...box, y: getTopOfBlocking(box, overlapped) - box.height };
    const boxBelowPoint = { ...box, y: pointY + distance };
    const boxNearPoint = [boxAbove, boxBelowPoint].find(isFree);
    if (boxNearPoint) {
        return boxNearPoint;
    }

    // no place next to the point is free, so the label steps up over the labels in its way
    let candidate = boxAbove;
    let blockingTop = getTopOfBlocking(candidate, neighbours);
    while (blockingTop !== Infinity && candidate.y >= 0) {
        // only labels above the last one count, so a rounding error cannot repeat a step
        const previousTop = blockingTop;
        candidate = { ...box, y: previousTop - box.height };
        blockingTop = getTopOfBlocking(candidate, neighbours, previousTop);
    }
    return isFree(candidate) ? candidate : undefined;
}

/**
 * Moves a line or area label that overlaps a column label or a stack total: above that label
 * when there is room, otherwise below its point, otherwise further up above the labels in its
 * way. A label with no free position stays in place, or is hidden when hideOverlapping is set.
 */
export function separateComboLabels(chart: IComboChart, hideOverlapping: boolean = false): void {
    const visibleSeries = getVisibleSeries(chart);
    const linePoints = getLabelledPoints(visibleSeries.filter(isLineOrAreaSeries));
    if (!linePoints.length) {
        return;
    }

    linePoints.forEach(({ label }) => restoreLabel(label));

    const columnPoints = getLabelledPoints(visibleSeries.filter((series) => !isLineOrAreaSeries(series)));
    const fixedLabels = getLabelBoxes([
        ...columnPoints.map(({ label }) => label),
        ...getStackTotalLabels(chart),
    ]).map((box): IBoxEntry => ({ box, fixed: true }));
    const lineLabels = linePoints.flatMap((labelled): IPlacedLabel[] => {
        const box = getLabelBox(labelled.label);
        return box ? [{ ...labelled, box, fixed: false }] : [];
    });
    if (!fixedLabels.length || !lineLabels.length) {
        return;
    }

    const entries = [...fixedLabels, ...lineLabels].sort((a, b) => a.box.x - b.box.x);
    const maxWidth = entries.reduce((max, entry) => Math.max(max, entry.box.width), 0);
    const plotBottom = chart.plotTop + chart.plotHeight;

    lineLabels.forEach((placed) => {
        const neighbours = getNeighbours(entries, maxWidth, placed);
        const overlapped = neighbours.filter((other) => other.fixed && isIntersecting(placed.box, other.box));
        if (!overlapped.length) {
            return;
        }

        const free = getFreeBox(placed, overlapped, neighbours, plotBottom);
        if (free) {
            moveLabel(placed.label, free.y - placed.box.y);
            placed.box = free;
        } else if (hideOverlapping) {
            hideLabel(placed.label);
            placed.hidden = true;
        }
    });
}
