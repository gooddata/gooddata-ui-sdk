// (C) 2026 GoodData Corporation

import {
    type IFilter,
    type IInsight,
    type ObjRef,
    absoluteDateFilterValues,
    absoluteGranularityDateFilterValues,
    areObjRefsEqual,
    filterObjRef,
    insightFilters,
    insightMeasures,
    isAbsoluteDateFilter,
    isAbsoluteGranularityDateFilter,
    isAllTimeDateFilter,
    isAttributeFilter,
    isIdentifierRef,
    isRelativeDateFilter,
    isSimpleMeasure,
    measureFilters,
    relativeDateFilterValues,
} from "@gooddata/sdk-model";

import { type IDateDatasetsMeta } from "../../models/date_datasets_meta.js";
import { type IDateDatasetsMetaItem } from "../../models/date_datasets_meta_item.js";
import { GRANULARITY, periodGranularityToGranularity } from "../../models/granularity.js";
import { type IMissingDateFilterItem } from "../../typings/report.js";

/**
 * Tells the granularity of a date attribute's label from its identifier alone. How labels are named is
 * a backend rule, so the caller supplies it.
 */
export type LabelGranularityResolver = (labelIdentifier: string) => string | undefined;

/**
 * Thrown by the open-report sagas when the insight's filters reference items the workspace no
 * longer has. The sagas' failure handler turns it into the "not found" open failure that names
 * the missing items.
 */
export class MissingInsightItemsError extends Error {
    public readonly missingItems: ReadonlyArray<IMissingDateFilterItem>;

    constructor(missingItems: ReadonlyArray<IMissingDateFilterItem>) {
        super(`Insight references missing items: ${missingItems.map((item) => item.identifier).join(", ")}`);
        this.name = "MissingInsightItemsError";
        this.missingItems = missingItems;
    }
}

export function isMissingInsightItemsError(error: unknown): error is MissingInsightItemsError {
    return error instanceof MissingInsightItemsError;
}

const refIdentifier = (ref: ObjRef | undefined): string | undefined =>
    isIdentifierRef(ref) ? ref.identifier : undefined;

/**
 * A date attribute, its default label and every other label of it share the date dataset's
 * identifier as a prefix (`estimated_delivery_date.minuteOfHour`), which is the one thing that
 * survives the granularity being disabled. The longest matching dataset wins, so a dataset whose
 * identifier is itself a prefix of another one cannot claim the other's labels.
 */
function findOwningDateDataset(
    displayFormIdentifier: string,
    dateDatasets: ReadonlyArray<IDateDatasetsMetaItem>,
): IDateDatasetsMetaItem | undefined {
    return dateDatasets
        .filter((dataset) => displayFormIdentifier.startsWith(`${dataset.identifier}.`))
        .sort((a, b) => b.identifier.length - a.identifier.length)[0];
}

/** The attribute ref of a date attribute equals its label ref, so one identifier compare covers both. */
function dateDatasetHasDisplayForm(dataset: IDateDatasetsMetaItem, displayFormIdentifier: string): boolean {
    return (dataset.attributes ?? []).some(
        (attribute) =>
            refIdentifier(attribute.ref) === displayFormIdentifier ||
            refIdentifier(attribute.dfRef) === displayFormIdentifier ||
            attribute.dfIdentifier === displayFormIdentifier ||
            (attribute.displayForms ?? []).some(
                (displayForm) =>
                    displayForm.id === displayFormIdentifier ||
                    refIdentifier(displayForm.ref) === displayFormIdentifier,
            ),
    );
}

/**
 * An additional date filter: an attribute filter on a date attribute's label that no longer exists.
 * Only identifier refs can be checked: the dataset identifier prefix of the label is the one thing
 * that ties a label to its date dataset once the attribute is gone, and a uri ref has no such
 * prefix, so it cannot be told apart from a regular attribute's label.
 */
function findMissingDateAttributeLabel(
    filter: IFilter,
    dateDatasets: ReadonlyArray<IDateDatasetsMetaItem>,
    resolveLabelGranularity: LabelGranularityResolver,
): IMissingDateFilterItem | undefined {
    const displayFormIdentifier = refIdentifier(filterObjRef(filter));
    if (!displayFormIdentifier) {
        return undefined;
    }
    const dataset = findOwningDateDataset(displayFormIdentifier, dateDatasets);
    if (!dataset || dateDatasetHasDisplayForm(dataset, displayFormIdentifier)) {
        return undefined;
    }
    const granularity = resolveLabelGranularity(displayFormIdentifier);
    return {
        datasetTitle: dataset.title,
        identifier: displayFormIdentifier,
        ...(granularity ? { granularity } : {}),
    };
}

interface IDayTime {
    hours: number;
    minutes: number;
    seconds?: number;
}

const DAY_TIME = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/;

/** The time after the day of a date filter edge, or undefined when it has none or one of another form. */
function parseDayTime(edge: string): IDayTime | undefined {
    const separator = edge.indexOf(" ");
    const match = separator < 0 ? null : DAY_TIME.exec(edge.slice(separator + 1));
    if (!match) {
        return undefined;
    }
    const [, hours, minutes, seconds] = match;
    return {
        hours: Number(hours),
        minutes: Number(minutes),
        ...(seconds === undefined ? {} : { seconds: Number(seconds) }),
    };
}

/**
 * The time granularity a filter on days needs: the minute for times with minutes, the second for times
 * with seconds. The backend accepts whole days, from 0:00 to 23:59, without any time granularity, and
 * rejects a time on one edge only or edges of different precision whatever granularities the dataset
 * has, so none of these needs one.
 */
function requiredDayTimeGranularity(from: string, to: string): string | undefined {
    const fromTime = parseDayTime(from);
    const toTime = parseDayTime(to);
    if (!fromTime || !toTime) {
        return undefined;
    }
    const coversWholeDays =
        fromTime.hours === 0 &&
        fromTime.minutes === 0 &&
        (fromTime.seconds ?? 0) === 0 &&
        toTime.hours === 23 &&
        toTime.minutes === 59 &&
        (toTime.seconds ?? 59) === 59;
    const withSeconds = fromTime.seconds !== undefined;
    if (coversWholeDays || withSeconds !== (toTime.seconds !== undefined)) {
        return undefined;
    }
    return withSeconds ? GRANULARITY.SECOND : GRANULARITY.MINUTE;
}

/**
 * The granularity a date filter needs of its date dataset, as the dataset's attributes name it. All time
 * is no attribute of the dataset, so it can never go missing; it is stored as a relative date filter when
 * it carries empty values handling. A filter on days needs a time granularity only when its time does not
 * cover whole days.
 */
function requiredDateGranularity(filter: IFilter): string | undefined {
    if (isRelativeDateFilter(filter)) {
        return isAllTimeDateFilter(filter) ? undefined : relativeDateFilterValues(filter).granularity;
    }
    if (isAbsoluteDateFilter(filter)) {
        const { from, to } = absoluteDateFilterValues(filter);
        return requiredDayTimeGranularity(from, to);
    }
    return isAbsoluteGranularityDateFilter(filter)
        ? periodGranularityToGranularity(absoluteGranularityDateFilterValues(filter).granularity)
        : undefined;
}

/**
 * A relative date filter, a date filter on whole weeks, months, quarters or years, or a filter on days with
 * a time that does not cover whole days, whose granularity the date dataset no longer has. A meta
 * attribute's `dateType` IS the granularity the date filters are expressed in (`GDC.time.*`).
 */
function findMissingDateGranularity(
    filter: IFilter,
    dateDatasets: ReadonlyArray<IDateDatasetsMetaItem>,
): IMissingDateFilterItem | undefined {
    const granularity = requiredDateGranularity(filter);
    if (!granularity) {
        return undefined;
    }
    const datasetRef = filterObjRef(filter);
    if (!datasetRef) {
        return undefined;
    }
    const dataset = dateDatasets.find((candidate) => areObjRefsEqual(candidate.ref, datasetRef));
    if (!dataset || (dataset.attributes ?? []).some((attribute) => attribute.dateType === granularity)) {
        return undefined;
    }
    return { datasetTitle: dataset.title, identifier: dataset.identifier, granularity };
}

function findMissingItem(
    filter: IFilter,
    dateDatasets: ReadonlyArray<IDateDatasetsMetaItem>,
    resolveLabelGranularity: LabelGranularityResolver,
): IMissingDateFilterItem | undefined {
    return isAttributeFilter(filter)
        ? findMissingDateAttributeLabel(filter, dateDatasets, resolveLabelGranularity)
        : findMissingDateGranularity(filter, dateDatasets);
}

/** Two references to the same missing granularity of the same dataset are one item. */
const itemKey = (item: IMissingDateFilterItem): string =>
    `${item.datasetTitle}|${item.granularity ?? item.identifier}`;

/**
 * Collects the items the insight's date-related filters reference but the workspace no longer has,
 * because a granularity was disabled in the logical data model after the insight was saved:
 *
 * - an additional date filter (an attribute filter on a date attribute's label) whose attribute the
 *   date dataset no longer has; its granularity is told from the label identifier by `resolveLabelGranularity`,
 * - a relative date filter, or a date filter on whole weeks, months, quarters or years, whose granularity
 *   the date dataset no longer has,
 * - a filter on days with a time that does not cover whole days, whose minute or second the date dataset
 *   no longer has.
 *
 * Both the insight's own filters and every measure's filters are inspected. Regular attribute
 * filters, filters on days without a time or on whole days, and date datasets the meta does not list
 * are never reported. Each item is reported once, in the order it is first met.
 *
 * Pure over the insight and the date datasets meta: the meta lists every date dataset with the
 * attributes it currently has, which is exactly what those filters reference.
 */
export function findMissingDateFilterItems(
    insight: IInsight,
    dateDatasetsMeta: IDateDatasetsMeta | undefined,
    resolveLabelGranularity: LabelGranularityResolver,
): IMissingDateFilterItem[] {
    const dateDatasets = dateDatasetsMeta?.items ?? [];
    if (!dateDatasets.length) {
        return [];
    }

    const measureLevelFilters = insightMeasures(insight)
        .filter(isSimpleMeasure)
        .flatMap((measure) => measureFilters(measure) ?? []);
    const filters: IFilter[] = [...insightFilters(insight), ...measureLevelFilters];

    const missing = filters
        .map((filter) => findMissingItem(filter, dateDatasets, resolveLabelGranularity))
        .filter((item): item is IMissingDateFilterItem => item !== undefined);

    const unique = new Map(missing.map((item) => [itemKey(item), item] as const));
    return [...unique.values()];
}
