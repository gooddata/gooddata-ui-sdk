// (C) 2026 GoodData Corporation

import { useIntl } from "react-intl";

import { type WeekStart, isAllTimeDateFilterOption } from "@gooddata/sdk-model";
import { IntlWrapper } from "@gooddata/sdk-ui";
import { DateFilterHelpers } from "@gooddata/sdk-ui-filters";
import { ShortenedText, UiTooltip } from "@gooddata/sdk-ui-kit";

import { getPeriodTitleWithEmptyValues } from "../../models/empty_date_values_title.js";
import { type IAdditionalDateFilterLabel } from "../../selectors/additional_date_filter_selector.js";
import { type EmptyDateValuesFilterMode } from "../../store/filter_bar/filter_bar_types.js";
import { type IDateFilterOption } from "../filterBar/dateFilter/dateFilterOptionFactory.js";
import { getAdditionalDateFilterEntries } from "../filterBar/dateFilter/FilterButton/AdditionalDateFilters.js";

const tooltipAlignPoints = [{ align: "bc tc" }];

export interface IMeasureDateFilterTitleProps {
    filter: IDateFilterOption;
    attributeTitle?: string;
    dateFormat: string;
    /** the metric's additional date filters, shown after the period like on the filter bar's button */
    additionalDateFilterLabels?: IAdditionalDateFilterLabel[];
    /** the metric's empty date values mode, worded like the filter bar's button (SelectedPresetName) */
    emptyDateValuesFilterMode?: EmptyDateValuesFilterMode;
    /** the first day of a week; whole weeks are worded by their days */
    weekStart?: WeekStart;
}

interface ITitleProps extends IMeasureDateFilterTitleProps {
    /** "name: value" per additional date filter, in the AD locale */
    additionalFilterLines: string[];
    /** adds the empty date values mode to the period title; built outside, it needs the AD translations */
    withEmptyValues: (periodTitle: string, isAllTime: boolean) => string;
}

function Title({
    filter: { filterOption, excludeCurrentPeriod, period },
    attributeTitle,
    dateFormat,
    additionalFilterLines,
    withEmptyValues,
    weekStart,
}: ITitleProps) {
    const sdkIntl = useIntl();
    const periodTitle = withEmptyValues(
        // a period (a DATE_RANGE parameter) shows its title, worded like any period's, as on the filter bar
        period?.title ??
            DateFilterHelpers.getDateFilterTitleUsingTranslator(
                DateFilterHelpers.applyExcludeCurrentPeriod(filterOption, excludeCurrentPeriod),
                sdkIntl,
                "full",
                dateFormat,
                weekStart,
            ),
        !period && isAllTimeDateFilterOption(filterOption),
    );
    const lines = [
        attributeTitle ? `${attributeTitle}: ${periodTitle}` : periodTitle,
        ...additionalFilterLines,
    ];
    // the button stays one line; the tooltip lists each filter on its own line
    const text = lines.join(", ");

    if (additionalFilterLines.length === 0) {
        return (
            <ShortenedText className="shortened-text" tooltipAlignPoints={tooltipAlignPoints}>
                {text}
            </ShortenedText>
        );
    }

    // the shortened text already carries the full text for assistive technologies
    return (
        <UiTooltip
            anchor={
                <ShortenedText className="shortened-text" displayTooltip={false}>
                    {text}
                </ShortenedText>
            }
            content={
                <div className="s-metric-date-filter-tooltip">
                    {lines.map((line) => (
                        <div key={line}>{line}</div>
                    ))}
                </div>
            }
            triggerBy={["hover", "focus"]}
            arrowPlacement="left"
            optimalPlacement
            component="span"
            accessibilityHidden
        />
    );
}

/**
 * Metric date filter button label, formatted by the same SDK helper as the insight date filter button,
 * followed by the metric's additional date filters the way that button lists them. The helper reads
 * SDK translations, so it renders inside the SDK intl context; the additional filters' names and
 * selections are AD translations, so they are resolved outside it.
 */
export function MeasureDateFilterTitle(props: IMeasureDateFilterTitleProps) {
    const intl = useIntl();
    const additionalFilterLines = getAdditionalDateFilterEntries(
        props.additionalDateFilterLabels ?? [],
        false,
        intl,
    ).map(({ name, value }) => `${name}: ${value}`);
    const withEmptyValues = (periodTitle: string, isAllTime: boolean) =>
        getPeriodTitleWithEmptyValues(periodTitle, isAllTime, props.emptyDateValuesFilterMode, intl);
    return (
        <IntlWrapper locale={intl.locale}>
            <Title
                {...props}
                additionalFilterLines={additionalFilterLines}
                withEmptyValues={withEmptyValues}
            />
        </IntlWrapper>
    );
}
