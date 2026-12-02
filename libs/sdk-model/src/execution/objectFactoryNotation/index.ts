// (C) 2019-2026 GoodData Corporation

import { dropRightWhile } from "lodash-es";
import stringifyObject from "stringify-object";

import { _compact } from "@gooddata/util";

import { type ObjRefInScope, isIdentifierRef, isUriRef } from "../../objRef/index.js";
import { type IAttribute, isAttribute } from "../attribute/index.js";
import {
    type IAttributeLocatorItem,
    type IAttributeSortItem,
    type IMeasureLocatorItem,
    type IMeasureSortItem,
    isAttributeAreaSort,
    isAttributeSort,
    isMeasureLocator,
    isMeasureSort,
} from "../base/sort.js";
import { type ITotal, isTotal } from "../base/totals.js";
import {
    type IAbsoluteDateFilter,
    type IAbsoluteGranularityDateFilter,
    type IFilter,
    type IMeasureValueFilter,
    type INegativeAttributeFilter,
    type IPositiveAttributeFilter,
    type IRankingFilter,
    type IRelativeDateFilter,
    isAbsoluteDateFilter,
    isAbsoluteGranularityDateFilter,
    isComparisonCondition,
    isMeasureValueFilter,
    isNegativeAttributeFilter,
    isPositiveAttributeFilter,
    isRangeCondition,
    isRankingFilter,
    isRelativeBoundedDateFilterBody,
    isRelativeDateFilter,
} from "../filter/index.js";
import {
    type IArithmeticMeasureDefinition,
    type IInlineMeasureDefinition,
    type IMeasure,
    type IMeasureDefinition,
    type IPoPMeasureDefinition,
    type IPreviousPeriodMeasureDefinition,
    isArithmeticMeasureDefinition,
    isInlineMeasureDefinition,
    isMeasure,
    isMeasureDefinition,
    isPoPMeasureDefinition,
    isPreviousPeriodMeasureDefinition,
} from "../measure/index.js";

const commonStringifySettings = {
    singleQuotes: false,
    inlineCharacterLimit: 50,
    indent: "    ",
};

const stringify = (input: any) => stringifyObject(input, commonStringifySettings);

const ARRAY_JOINER = ", ";

const stringifyObjRef = (ref: ObjRefInScope): string => {
    if (isUriRef(ref)) {
        return `uriRef("${ref.uri}")`;
    } else if (isIdentifierRef(ref)) {
        return ref.type ? `idRef("${ref.identifier}", "${ref.type}")` : `idRef("${ref.identifier}")`;
    } else {
        return `localIdRef("${ref.localIdentifier}")`;
    }
};

type Converter<T> = (input: T) => string;

// dot suffix handling e. g. ".localIdentifier(...)"
// is curried explicitly to allow easier composition in cases where more than one dot suffix is supported
const addStringBuilderSegment =
    (identifier: string, helperName = identifier) =>
    (objToConvert: any) =>
    (value: string) =>
        objToConvert[identifier]
            ? `${value}.${helperName}("${objToConvert[identifier].split("\n").join("\\n")}")`
            : value;

const addAggregation = addStringBuilderSegment("aggregation");
const addAlias = addStringBuilderSegment("alias");
const addFormat = addStringBuilderSegment("format");
const addLocalId = addStringBuilderSegment("localIdentifier", "localId");
const addTitle = addStringBuilderSegment("title");

const addFilters =
    ({ filters }: { filters?: IFilter[] }) =>
    (value: string) =>
        filters?.length
            ? `${value}.filters(${filters.map((f) => factoryNotationFor(f)).join(ARRAY_JOINER)})`
            : value;

const addRatio =
    ({ computeRatio }: { computeRatio?: boolean }) =>
    (value: string) =>
        computeRatio ? `${value}.ratio()` : value;

const getBuilder = <T>(defaultBuilder: string, builderSegmentHandlers: Array<Converter<T>>) => {
    const builder = builderSegmentHandlers.reduce((acc, fn) => fn(acc as unknown as T), defaultBuilder);
    return builder === defaultBuilder ? "undefined" : builder;
};

// converters for each supported object to Model notation string
const convertAttribute: Converter<IAttribute> = ({ attribute }) => {
    const builder = getBuilder("a => a", [addAlias(attribute), addLocalId(attribute)]);
    return `newAttribute(${stringifyObjRef(attribute.displayForm)}, ${builder})`;
};

const baseMeasureDotAdders = (measure: IMeasure["measure"]) => [
    addAlias(measure),
    addFormat(measure),
    addLocalId(measure),
    addTitle(measure),
];

const convertSimpleMeasure = (measure: IMeasure["measure"], definition: IMeasureDefinition) => {
    const builder = getBuilder("m => m", [
        ...baseMeasureDotAdders(measure),
        addAggregation(definition.measureDefinition),
        addFilters(definition.measureDefinition),
        addRatio(definition.measureDefinition),
    ]);
    return `newMeasure(${stringifyObjRef(definition.measureDefinition.item)}, ${builder})`;
};

const convertArithmeticMeasure = (measure: IMeasure["measure"], definition: IArithmeticMeasureDefinition) => {
    const builder = getBuilder("m => m", baseMeasureDotAdders(measure));
    return `newArithmeticMeasure(${stringify(definition.arithmeticMeasure.measureIdentifiers)}, "${
        definition.arithmeticMeasure.operator
    }", ${builder})`;
};

const convertPopMeasure = (measure: IMeasure["measure"], definition: IPoPMeasureDefinition) => {
    const builder = getBuilder("m => m", baseMeasureDotAdders(measure));
    return `newPopMeasure("${definition.popMeasureDefinition.measureIdentifier}", ${stringifyObjRef(
        definition.popMeasureDefinition.popAttribute,
    )}, ${builder})`;
};

const convertInlineMeasure = (measure: IMeasure["measure"], definition: IInlineMeasureDefinition) => {
    const builder = getBuilder("m => m", baseMeasureDotAdders(measure));
    return `newInlineMeasure(${stringify(definition.inlineDefinition.maql)}, ${builder})`;
};

const convertPreviousPeriodMeasure = (
    measure: IMeasure["measure"],
    definition: IPreviousPeriodMeasureDefinition,
) => {
    const builder = getBuilder("m => m", baseMeasureDotAdders(measure));
    const stringifiedDateDatasets = definition.previousPeriodMeasure.dateDataSets
        ?.map(
            (s) => `{
    dataSet: ${stringifyObjRef(s.dataSet)},
    periodsAgo: ${s.periodsAgo}
}`,
        )
        .join(ARRAY_JOINER);
    return `newPreviousPeriodMeasure("${definition.previousPeriodMeasure.measureIdentifier}", [${stringifiedDateDatasets}], ${builder})`;
};

const convertMeasure: Converter<IMeasure> = ({ measure }) => {
    const { definition } = measure;
    if (isMeasureDefinition(definition)) {
        return convertSimpleMeasure(measure, definition);
    } else if (isArithmeticMeasureDefinition(definition)) {
        return convertArithmeticMeasure(measure, definition);
    } else if (isPoPMeasureDefinition(definition)) {
        return convertPopMeasure(measure, definition);
    } else if (isPreviousPeriodMeasureDefinition(definition)) {
        return convertPreviousPeriodMeasure(measure, definition);
    } else if (isInlineMeasureDefinition(definition)) {
        return convertInlineMeasure(measure, definition);
    }
    throw new Error("Unknown measure type");
};

const convertAttributeAreaSortItem: Converter<IAttributeSortItem> = ({ attributeSortItem }) =>
    `newAttributeAreaSort("${attributeSortItem.attributeIdentifier}", "${attributeSortItem.direction}", "${attributeSortItem.aggregation}")`;

const convertAttributeSortItem: Converter<IAttributeSortItem> = ({ attributeSortItem }) =>
    `newAttributeSort("${attributeSortItem.attributeIdentifier}", "${attributeSortItem.direction}")`;

const convertMeasureSortItem: Converter<IMeasureSortItem> = ({ measureSortItem }) => {
    const locators = measureSortItem.locators || [];
    const measureLocator = locators.find((l) => isMeasureLocator(l)) as IMeasureLocatorItem;
    const attributeLocators = locators.filter((l) => !isMeasureLocator(l)) as IAttributeLocatorItem[];

    const params = _compact([
        `"${measureLocator.measureLocatorItem.measureIdentifier}"`,
        `"${measureSortItem.direction}"`,
        attributeLocators?.length > 0 && stringify(attributeLocators),
    ]);

    return `newMeasureSort(${params.join(ARRAY_JOINER)})`;
};

const convertAbsoluteDateFilter: Converter<IAbsoluteDateFilter> = ({
    absoluteDateFilter: { dataSet, from, to, localIdentifier, emptyValueHandling, granularity },
}) => {
    const requiredArgs = [from, to].map(stringify);

    if (granularity) {
        const options = {
            ...(localIdentifier ? { localIdentifier } : {}),
            ...(emptyValueHandling ? { emptyValueHandling } : {}),
            granularity,
        };
        return `newAbsoluteDateFilter(${[stringifyObjRef(dataSet), ...requiredArgs, stringify(options)].join(ARRAY_JOINER)})`;
    }

    // The factory takes these positionally, so a missing one still needs a placeholder whenever
    // a later one is present.
    const optionalArgs = dropRightWhile(
        [localIdentifier, emptyValueHandling],
        (arg) => arg === undefined || arg === null,
    ).map((arg) => (arg === undefined || arg === null ? "undefined" : stringify(arg)));

    return `newAbsoluteDateFilter(${[stringifyObjRef(dataSet), ...requiredArgs, ...optionalArgs].join(ARRAY_JOINER)})`;
};

const convertAbsoluteGranularityDateFilter: Converter<IAbsoluteGranularityDateFilter> = ({
    absoluteGranularityDateFilter: { dataSet, granularity, from, to, localIdentifier, emptyValueHandling },
}) => {
    // The factory takes the range positionally: a range without a start needs a placeholder for it, a range
    // without an end needs one only when the options follow.
    const options = {
        ...(localIdentifier ? { localIdentifier } : {}),
        ...(emptyValueHandling ? { emptyValueHandling } : {}),
    };
    const hasOptions = Object.keys(options).length > 0;
    const range = dropRightWhile([from, to], (edge) => !hasOptions && (edge === undefined || edge === null));
    const args = [
        stringifyObjRef(dataSet),
        stringify(granularity),
        ...range.map((edge) => (edge === undefined || edge === null ? "undefined" : stringify(edge))),
        ...(hasOptions ? [stringify(options)] : []),
    ];

    return `newAbsoluteGranularityDateFilter(${args.join(ARRAY_JOINER)})`;
};

const convertRelativeDateFilter: Converter<IRelativeDateFilter> = ({ relativeDateFilter }) => {
    const { dataSet, granularity, from, to, localIdentifier } = relativeDateFilter;
    const boundedFilter = isRelativeBoundedDateFilterBody(relativeDateFilter)
        ? relativeDateFilter.boundedFilter
        : undefined;

    const requiredArgs = [granularity, from, to].map(stringify);

    const optionalArgs = (() => {
        if (
            !(localIdentifier === null || localIdentifier === undefined) &&
            !(boundedFilter === null || boundedFilter === undefined)
        ) {
            return [stringify(localIdentifier), stringify(boundedFilter)];
        }

        if (!(localIdentifier === null || localIdentifier === undefined)) {
            return [stringify(localIdentifier)];
        }
        if (!(boundedFilter === null || boundedFilter === undefined)) {
            return ["undefined", stringify(boundedFilter)];
        }

        return [];
    })();

    return `newRelativeDateFilter(${[stringifyObjRef(dataSet), ...requiredArgs, ...optionalArgs].join(ARRAY_JOINER)})`;
};

const convertPositiveAttributeFilter: Converter<IPositiveAttributeFilter> = ({
    positiveAttributeFilter: { displayForm, in: inValues },
}) => {
    const restArgs = _compact([inValues]).map(stringify);
    return `newPositiveAttributeFilter(${[stringifyObjRef(displayForm), ...restArgs].join(ARRAY_JOINER)})`;
};

const convertNegativeAttributeFilter: Converter<INegativeAttributeFilter> = ({
    negativeAttributeFilter: { displayForm, notIn },
}) => {
    const restArgs = _compact([notIn]).map(stringify);
    return `newNegativeAttributeFilter(${[stringifyObjRef(displayForm), ...restArgs].join(ARRAY_JOINER)})`;
};

const convertMeasureValueFilter: Converter<IMeasureValueFilter> = ({
    measureValueFilter: { measure, condition, dimensionality },
}) => {
    const ref = stringifyObjRef(measure);
    const hasDimensionality = dimensionality && dimensionality.length > 0;
    const dimensionalityArrayString = dimensionality?.map(stringifyObjRef).join(ARRAY_JOINER);
    const dimensionalityString = hasDimensionality
        ? `dimensionality: [${dimensionalityArrayString}]`
        : undefined;

    if (isComparisonCondition(condition)) {
        const hasTreatNullValueAs = condition.comparison.treatNullValuesAs !== undefined;
        const treatNullAsValueString = hasTreatNullValueAs
            ? `treatNullValuesAs: ${condition.comparison.treatNullValuesAs}`
            : undefined;
        const optionsParts = _compact([
            `operator: "${condition.comparison.operator}"`,
            `value: ${condition.comparison.value}`,
            treatNullAsValueString,
            dimensionalityString,
        ]);
        return `newMeasureValueFilterWithOptions(${ref}, { ${optionsParts.join(", ")} })`;
    } else if (isRangeCondition(condition)) {
        const hasTreatNullValueAs = condition.range.treatNullValuesAs !== undefined;
        const treatNullAsValueString = hasTreatNullValueAs
            ? `treatNullValuesAs: ${condition.range.treatNullValuesAs}`
            : undefined;
        const optionsParts = _compact([
            `operator: "${condition.range.operator}"`,
            `from: ${condition.range.from}`,
            `to: ${condition.range.to}`,
            treatNullAsValueString,
            dimensionalityString,
        ]);
        return `newMeasureValueFilterWithOptions(${ref}, { ${optionsParts.join(", ")} })`;
    }

    return hasDimensionality
        ? `{ measureValueFilter: { measure: ${ref}, dimensionality: [${dimensionalityArrayString}] } }`
        : `{ measureValueFilter: { measure: ${ref} }`;
};

const convertRankingFilter: Converter<IRankingFilter> = ({
    rankingFilter: { measure, attributes, value, operator },
}) => {
    const attributesString = attributes?.map(stringifyObjRef).join(ARRAY_JOINER);

    const args = [
        stringifyObjRef(measure),
        attributesString && `[${attributesString}]`,
        `"${operator}"`,
        `${value}`,
    ].filter((i) => typeof i === "string");

    return `newRankingFilter(${args.join(ARRAY_JOINER)})`;
};

const convertTotal: Converter<ITotal> = ({ attributeIdentifier, measureIdentifier, type, alias }) => {
    const args = _compact([type, measureIdentifier, attributeIdentifier, alias]).map(stringify);
    return `newTotal(${args.join(ARRAY_JOINER)})`;
};

const factoryNotationForCore = (
    obj: any,
    additionalConversion?: (data: any) => string | undefined,
): string | undefined => {
    if (isAttribute(obj)) {
        return convertAttribute(obj);
    } else if (isMeasure(obj)) {
        return convertMeasure(obj);
    } else if (isAttributeAreaSort(obj)) {
        return convertAttributeAreaSortItem(obj);
    } else if (isAttributeSort(obj)) {
        return convertAttributeSortItem(obj);
    } else if (isMeasureSort(obj)) {
        return convertMeasureSortItem(obj);
    } else if (isAbsoluteDateFilter(obj)) {
        return convertAbsoluteDateFilter(obj);
    } else if (isAbsoluteGranularityDateFilter(obj)) {
        return convertAbsoluteGranularityDateFilter(obj);
    } else if (isRelativeDateFilter(obj)) {
        return convertRelativeDateFilter(obj);
    } else if (isPositiveAttributeFilter(obj)) {
        return convertPositiveAttributeFilter(obj);
    } else if (isNegativeAttributeFilter(obj)) {
        return convertNegativeAttributeFilter(obj);
    } else if (isMeasureValueFilter(obj)) {
        return convertMeasureValueFilter(obj);
    } else if (isRankingFilter(obj)) {
        return convertRankingFilter(obj);
    } else if (isTotal(obj)) {
        return convertTotal(obj);
    }

    return additionalConversion?.(obj);
};

/**
 * Returns a code for generating the provided input using convenience factory methods where possible.
 * @param data - data to return the generating code for
 * @param additionalConversion - specify other conversion that will be tried before falling back to standard stringify. return undefined when you want to fall back to standard stringify.
 * @public
 */
export const factoryNotationFor = (
    data: any,
    additionalConversion?: (data: any) => string | undefined,
): string => {
    return (
        // try the custom conversion first, stringify-object does not call the transform on the whole input, only on sub-objects
        factoryNotationForCore(data, additionalConversion) ??
        stringifyObject(data, {
            ...commonStringifySettings,
            transform(obj: any, key, originalResult) {
                return factoryNotationForCore(obj[key], additionalConversion) ?? originalResult;
            },
        })
    );
};
