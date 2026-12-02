// (C) 2022-2026 GoodData Corporation

import { useIntl } from "react-intl";

import { type DateFilterGranularity, type WeekStart } from "@gooddata/sdk-model";
import { IntlWrapper } from "@gooddata/sdk-ui";
import {
    type DateFilterOption,
    type IUiAbsoluteDateFilterForm,
    type IUiAbsoluteGranularityDateFilterForm,
} from "@gooddata/sdk-ui-filters";
import { AbsoluteDateFilterForm } from "@gooddata/sdk-ui-filters/internal";

const NO_GRANULARITIES: DateFilterGranularity[] = [];

export interface IStaticDateRangeProps {
    /** days, or whole weeks, months, quarters or years */
    selectedFilter: IUiAbsoluteDateFilterForm | IUiAbsoluteGranularityDateFilterForm;
    onChange: (filter: DateFilterOption) => void;
    dateFormat: string;
    isTimeEnabled: boolean;
    isSecondsEnabled?: boolean;
    weekStart?: WeekStart;
    submitForm: () => void;
    /**
     * Offers the picker of whole weeks, months, quarters and years next to the days. Without it a selection
     * of whole periods is not shown and the day picker stays empty, until the user picks days.
     */
    isGranularityEnabled?: boolean;
    /** the granularities the picker offers a tab for, the day included */
    availableGranularities?: DateFilterGranularity[];
    /** reports whether the fields of the period picker form a range that can be applied */
    onPeriodRangeValidityChange?: (isValid: boolean) => void;
}

export function StaticDateRange({
    dateFormat,
    selectedFilter,
    onChange,
    isTimeEnabled,
    isSecondsEnabled,
    weekStart,
    submitForm,
    isGranularityEnabled = false,
    availableGranularities = NO_GRANULARITIES,
    onPeriodRangeValidityChange,
}: IStaticDateRangeProps) {
    const intl = useIntl();
    return (
        <div className="subsection-wrap">
            <div className="subsection">
                <IntlWrapper locale={intl.locale}>
                    <AbsoluteDateFilterForm
                        selectedFilterOption={selectedFilter}
                        onSelectedFilterOptionChange={onChange}
                        dateFormat={dateFormat}
                        isMobile={false}
                        isTimeEnabled={isTimeEnabled}
                        isSecondsEnabled={isSecondsEnabled}
                        weekStart={weekStart}
                        shouldOverlayDatePicker
                        submitForm={submitForm}
                        isGranularityEnabled={isGranularityEnabled}
                        availableGranularities={availableGranularities}
                        onPeriodRangeValidityChange={onPeriodRangeValidityChange}
                    />
                </IntlWrapper>
            </div>
        </div>
    );
}
