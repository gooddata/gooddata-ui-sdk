// (C) 2025-2026 GoodData Corporation

import { useMemo } from "react";

import { useIntl } from "react-intl";
import { useSelector } from "react-redux";

import { type IChatKdaDefinition } from "@gooddata/sdk-backend-spi";
import {
    type CatalogItem,
    type DateAttributeGranularity,
    type IAttribute,
    type IDashboardAttributeFilter,
    type IFilter,
    type IMeasure,
    areObjRefsEqual,
    filterObjRef,
    isAttributeFilter,
    isCatalogAttribute,
    isCatalogFact,
    isCatalogMeasure,
    isSimpleMeasure,
    objRefToString,
    serializeObjRef,
} from "@gooddata/sdk-model";
import { type IDrillEvent } from "@gooddata/sdk-ui";
import {
    type IDashboardKeyDriverCombinationItem,
    type IKdaDefinition,
    type KdaPeriodType,
    formatKeyDriverAnalysisDateRange,
} from "@gooddata/sdk-ui-dashboard";
import { attributeFilterToDashboardAttributeFilter } from "@gooddata/sdk-ui-dashboard/internal";

import { catalogItemsSelector } from "../../../store/chatWindow/chatWindowSelectors.js";

export function useKdaDefinition(content: IChatKdaDefinition, format?: string, locale?: string) {
    const intl = useIntl();

    const measure = content.measure;
    const catalogItems = useSelector(catalogItemsSelector);

    const def: IKdaDefinition = useMemo(() => {
        return createKdaDefinition(
            catalogItems,
            measure,
            content.dateAttribute,
            content.filters.map(getDashboardAttributeFilter).filter(Boolean) as IDashboardAttributeFilter[],
            "previous_period",
            content.referencePeriod,
            content.analyzedPeriod,
            locale ?? intl.locale,
            getFormatByGranularity(content.dateGranularity) ?? format,
        );
    }, [
        catalogItems,
        measure,
        content.dateAttribute,
        content.filters,
        content.referencePeriod,
        content.analyzedPeriod,
        content.dateGranularity,
        locale,
        intl.locale,
        format,
    ]);

    return def;
}

export function useKdaInfo(catalogItems: CatalogItem[], def: IKdaDefinition, splitter: string) {
    const intl = useIntl();
    const title = getMeasureIdentifier(catalogItems, def.metric);
    const range = formatKeyDriverAnalysisDateRange(def?.range, splitter, intl.locale);

    return {
        title,
        range,
    };
}

export function createKdaDefinition(
    catalogItems: CatalogItem[],
    measure: IMeasure,
    dateAttribute: IAttribute,
    filters: IDashboardAttributeFilter[],
    type: KdaPeriodType,
    referencePeriod: string,
    analyzedPeriod: string,
    locale: string,
    format = "dd/MM/yyyy",
): IKdaDefinition {
    return {
        metric: {
            ...measure,
            measure: {
                ...measure.measure,
                title: getTitle(catalogItems, measure),
            },
        },
        metrics: [],
        dateAttribute: dateAttribute.attribute.displayForm,
        filters,
        type,
        range: [
            {
                date: referencePeriod,
                value: undefined,
                format: {
                    locale: locale,
                    pattern: format,
                },
            },
            {
                date: analyzedPeriod,
                value: undefined,
                format: {
                    locale: locale,
                    pattern: format,
                },
            },
        ],
    };
}

export function createKdaDefinitionFromDrill(
    catalogItems: CatalogItem[],
    locale: string,
    data: IDashboardKeyDriverCombinationItem,
    event: IDrillEvent,
    filters?: IDashboardAttributeFilter[],
): IKdaDefinition | undefined {
    const from = data.range[0];
    const to = data.range[1];

    const measure = event.dataView.definition.measures.find((m) => {
        return data.measure.measureHeaderItem.localIdentifier === m.measure.localIdentifier;
    });
    const attr = from.descriptor.attributeHeader;

    if (!measure) {
        return;
    }

    if (!from.header.attributeHeaderItem.normalizedValue || !to.header.attributeHeaderItem.normalizedValue) {
        return;
    }

    return createKdaDefinition(
        catalogItems,
        measure,
        {
            attribute: {
                localIdentifier: attr.localIdentifier,
                displayForm: attr.formOf,
                alias: attr.name,
            },
        },
        filters ?? [],
        data.type === "year-to-year" ? "same_period_previous_year" : "previous_period",
        from.header.attributeHeaderItem.normalizedValue,
        to.header.attributeHeaderItem.normalizedValue,
        attr.format?.locale ?? locale,
        attr.format?.pattern,
    );
}

export function getDashboardAttributeFilter(f: IFilter) {
    if (isAttributeFilter(f)) {
        const ref = filterObjRef(f);
        const id = serializeObjRef(ref);
        return attributeFilterToDashboardAttributeFilter(f, `local_${id}`, undefined);
    }
    return null;
}

function getFormatByGranularity(granularity: DateAttributeGranularity) {
    switch (granularity) {
        case "GDC.time.date":
            return "dd/MM/yyyy";
        case "GDC.time.day_in_month":
            return "d";
        case "GDC.time.day_in_week":
            return "ccc";
        case "GDC.time.day_in_year":
            return "D";
        case "GDC.time.hour":
            return "M/d/y, h a";
        case "GDC.time.hour_in_day":
            return "h a";
        case "GDC.time.minute":
            return "M/d/y, h:mm a";
        case "GDC.time.minute_in_hour":
            return "m";
        case "GDC.time.minute_in_day":
            return "h:mm a";
        case "GDC.time.second":
            return "M/d/y, h:mm:ss a";
        case "GDC.time.second_in_minute":
            return "s";
        case "GDC.time.second_in_day":
            return "h:mm:ss a";
        case "GDC.time.month":
            return "MMM y";
        case "GDC.time.month_in_year":
            return "LLL";
        case "GDC.time.quarter":
            return "QQQ y";
        case "GDC.time.quarter_in_year":
            return "qqq";
        case "GDC.time.week_us":
            return "w/Y";
        case "GDC.time.week_in_year":
            return "w";
        case "GDC.time.year":
            return "y";
        default:
            return undefined;
    }
}

function getMeasureIdentifier(catalogItems: CatalogItem[], metric: IMeasure) {
    const objRef = isSimpleMeasure(metric) ? metric.measure.definition.measureDefinition.item : undefined;

    const operator = isSimpleMeasure(metric)
        ? metric.measure.definition.measureDefinition.aggregation
        : undefined;

    function getOperatorTitle(title: string) {
        return operator ? `${operator.toUpperCase()}({${title}})` : `{${title}}`;
    }

    return catalogItems
        .map((i) => {
            if (objRef && isCatalogMeasure(i) && areObjRefsEqual(i.measure.ref, objRef)) {
                return getOperatorTitle(`metric/${objRefToString(objRef)}`);
            }
            if (objRef && isCatalogFact(i) && areObjRefsEqual(i.fact.ref, objRef)) {
                return getOperatorTitle(`fact/${objRefToString(objRef)}`);
            }
            if (objRef && isCatalogAttribute(i) && areObjRefsEqual(i.attribute.ref, objRef)) {
                return getOperatorTitle(`attribute/${objRefToString(objRef)}`);
            }
            return undefined;
        })
        .find((title) => title !== undefined) as string | undefined;
}

function getTitle(catalogItems: CatalogItem[], metric: IMeasure) {
    const objRef = isSimpleMeasure(metric) ? metric.measure.definition.measureDefinition.item : undefined;

    return catalogItems
        .map((i) => {
            if (objRef && isCatalogMeasure(i) && areObjRefsEqual(i.measure.ref, objRef)) {
                return metric.measure.alias ?? i.measure.title ?? metric.measure.localIdentifier;
            }
            if (objRef && isCatalogFact(i) && areObjRefsEqual(i.fact.ref, objRef)) {
                return metric.measure.alias ?? i.fact.title ?? metric.measure.localIdentifier;
            }
            if (objRef && isCatalogAttribute(i) && areObjRefsEqual(i.attribute.ref, objRef)) {
                return metric.measure.alias ?? i.attribute.title ?? metric.measure.localIdentifier;
            }
            return undefined;
        })
        .find((title) => title !== undefined) as string | undefined;
}
