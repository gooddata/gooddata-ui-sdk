// (C) 2025-2026 GoodData Corporation

import { type ReactNode, useRef } from "react";

import { useIntl } from "react-intl";

import {
    type DateFilterGranularity,
    type WeekStart,
    isAbsoluteDateFilterForm,
    isAllTimeDateFilterOption,
    isEmptyValuesDateFilterOption,
    isRelativeDateFilterForm,
} from "@gooddata/sdk-model";
import { useId } from "@gooddata/sdk-ui-kit";
import { _isEmpty } from "@gooddata/util";

import { AbsoluteDateFilterForm } from "../AbsoluteDateFilterForm/AbsoluteDateFilterForm.js";
import {
    type AbsoluteFormOption,
    getInitialAbsoluteFormOption,
} from "../AbsoluteDateFilterForm/conversions.js";
import {
    createGranularityTabsKeyboardHandler,
    submitRelativeDateFilterForm,
} from "../accessibility/keyboardNavigation.js";
import { DateFilterFormWrapper } from "../DateFilterFormWrapper/DateFilterFormWrapper.js";
import { EmptyValuesHandlingToggle } from "../EmptyValuesHandlingToggle/EmptyValuesHandlingToggle.js";
import {
    type DateFilterOption,
    type IDateFilterOptionsByType,
    type IExtendedDateFilterErrors,
    type IUiAbsoluteDateFilterForm,
    type IUiRelativeDateFilterForm,
    isUiAbsoluteGranularityDateFilterForm,
} from "../interfaces/index.js";
import { RelativeDateFilterForm } from "../RelativeDateFilterForm/RelativeDateFilterForm.js";

import { DateFilterFormNavigationWrapper } from "./DateFilterFormNavigationWrapper.js";
import { type DateFilterRoute } from "./types.js";

function getAbsoluteSelectedFilterOption({
    selectedFilterOption,
    absoluteForm,
    granularityTabsShown,
}: {
    selectedFilterOption: DateFilterOption;
    absoluteForm: IUiAbsoluteDateFilterForm | undefined;
    granularityTabsShown: boolean;
}): AbsoluteFormOption | undefined {
    if (!absoluteForm) {
        return undefined;
    }
    if (
        isAbsoluteDateFilterForm(selectedFilterOption) ||
        isUiAbsoluteGranularityDateFilterForm(selectedFilterOption)
    ) {
        return selectedFilterOption;
    }
    return getInitialAbsoluteFormOption({ absoluteForm, granularityTabsShown });
}

export interface IDateFilterFormContentProps {
    filterOptions: IDateFilterOptionsByType;
    selectedFilterOption: DateFilterOption;
    onSelectedFilterOptionChange: (option: DateFilterOption) => void;

    dateFormat: string;
    weekStart: WeekStart;
    isTimeForAbsoluteRangeEnabled: boolean;
    isSecondsForAbsoluteRangeEnabled?: boolean;
    isAbsoluteDateFilterGranularityEnabled: boolean;
    availableGranularities: DateFilterGranularity[];
    absoluteAvailableGranularities: DateFilterGranularity[];

    isMobile: boolean;
    withoutApply?: boolean;
    enableEmptyDateValues?: boolean;
    customRangeHint?: ReactNode;
    shouldOverlayRelativeRangeMenu?: boolean;
    onPeriodRangeValidityChange?: (isValid: boolean) => void;

    activeForm: DateFilterRoute;
    onBackNavigation: () => void;

    submitForm: () => void;
    errors?: IExtendedDateFilterErrors;
}

/**
 * Component that renders the form content (absolute or relative) for date filter.
 * This component is purely presentational and doesn't manage any navigation state.
 *
 * @internal
 */
export function DateFilterFormContent({
    filterOptions,
    selectedFilterOption,
    onSelectedFilterOptionChange,
    dateFormat,
    weekStart,
    isTimeForAbsoluteRangeEnabled,
    isSecondsForAbsoluteRangeEnabled,
    isAbsoluteDateFilterGranularityEnabled,
    availableGranularities,
    absoluteAvailableGranularities,
    isMobile,
    withoutApply,
    enableEmptyDateValues,
    customRangeHint,
    shouldOverlayRelativeRangeMenu,
    onPeriodRangeValidityChange,
    activeForm,
    onBackNavigation,
    submitForm,
    errors,
}: IDateFilterFormContentProps) {
    const showStaticForm = activeForm === "absoluteForm" && filterOptions.absoluteForm;
    const showRelativeForm =
        activeForm === "relativeForm" && filterOptions.relativeForm && availableGranularities.length > 0;

    const absoluteSelectedFilterOption = getAbsoluteSelectedFilterOption({
        selectedFilterOption,
        absoluteForm: filterOptions.absoluteForm,
        granularityTabsShown: absoluteAvailableGranularities.length > 0,
    });

    const relativeSelectedFilterOption =
        filterOptions.relativeForm && isRelativeDateFilterForm(selectedFilterOption)
            ? selectedFilterOption
            : filterOptions.relativeForm;

    const intl = useIntl();
    const tabGranularityRef = useRef<HTMLDivElement>(null);
    const absoluteTabGranularityRef = useRef<HTMLDivElement>(null);
    const relativeDateFilterId = useId();
    const absoluteDateFilterId = useId();

    const shouldRenderEmptyValuesHandling =
        !!enableEmptyDateValues &&
        !isAllTimeDateFilterOption(selectedFilterOption) &&
        !isEmptyValuesDateFilterOption(selectedFilterOption) &&
        selectedFilterOption.emptyValueHandling !== "only";
    const effectiveEmptyValueHandling = selectedFilterOption.emptyValueHandling ?? "exclude";
    const emptyValueHandlingToggleChecked = effectiveEmptyValueHandling === "include";

    const handleRelativeDateFilterKeydown = createGranularityTabsKeyboardHandler({ tabGranularityRef });
    const handleAbsoluteDateFilterKeydown = createGranularityTabsKeyboardHandler({
        tabGranularityRef: absoluteTabGranularityRef,
    });

    return (
        <div className="gd-date-filter-form-content">
            {showStaticForm ? (
                <DateFilterFormNavigationWrapper
                    title={
                        filterOptions.absoluteForm?.name
                            ? filterOptions.absoluteForm.name
                            : intl.formatMessage({ id: "filters.staticPeriod" })
                    }
                    onBack={onBackNavigation}
                    backLabel={intl.formatMessage({ id: "menu.back" })}
                    isMobile={isMobile}
                >
                    <div onKeyDown={handleAbsoluteDateFilterKeydown}>
                        <DateFilterFormWrapper isMobile={isMobile}>
                            <AbsoluteDateFilterForm
                                dateFormat={dateFormat}
                                onSelectedFilterOptionChange={onSelectedFilterOptionChange}
                                selectedFilterOption={absoluteSelectedFilterOption!}
                                isMobile={isMobile}
                                isTimeEnabled={isTimeForAbsoluteRangeEnabled}
                                isSecondsEnabled={isSecondsForAbsoluteRangeEnabled}
                                isGranularityEnabled={isAbsoluteDateFilterGranularityEnabled}
                                availableGranularities={absoluteAvailableGranularities}
                                accessibilityConfig={{ id: absoluteDateFilterId }}
                                weekStart={weekStart}
                                submitForm={submitForm}
                                withoutApply={withoutApply}
                                customRangeHint={customRangeHint}
                                onPeriodRangeValidityChange={onPeriodRangeValidityChange}
                                granularityTabsRef={absoluteTabGranularityRef}
                            />
                            {shouldRenderEmptyValuesHandling ? (
                                <EmptyValuesHandlingToggle
                                    mode="include"
                                    className="gd-date-filter-empty-values-handling-toggle"
                                    checked={emptyValueHandlingToggleChecked}
                                    onChange={(checked: boolean) => {
                                        const emptyValueHandling = checked ? "include" : undefined;
                                        onSelectedFilterOptionChange({
                                            ...absoluteSelectedFilterOption!,
                                            emptyValueHandling,
                                        });
                                    }}
                                />
                            ) : null}
                        </DateFilterFormWrapper>
                    </div>
                </DateFilterFormNavigationWrapper>
            ) : null}

            {showRelativeForm ? (
                <DateFilterFormNavigationWrapper
                    title={
                        filterOptions.relativeForm?.name
                            ? filterOptions.relativeForm.name
                            : intl.formatMessage({ id: "filters.floatingRange" })
                    }
                    onBack={onBackNavigation}
                    backLabel={intl.formatMessage({ id: "menu.back" })}
                    isMobile={isMobile}
                >
                    <div onKeyDown={handleRelativeDateFilterKeydown}>
                        <DateFilterFormWrapper isMobile={isMobile}>
                            <RelativeDateFilterForm
                                onSelectedFilterOptionChange={onSelectedFilterOptionChange}
                                selectedFilterOption={
                                    relativeSelectedFilterOption as IUiRelativeDateFilterForm
                                }
                                availableGranularities={availableGranularities}
                                isMobile={isMobile}
                                shouldOverlaySelectMenu={shouldOverlayRelativeRangeMenu}
                                ref={tabGranularityRef}
                                relativeDateFilterId={relativeDateFilterId}
                                onKeyDown={(event) =>
                                    submitRelativeDateFilterForm(
                                        event,
                                        _isEmpty(errors),
                                        withoutApply ?? false,
                                        submitForm,
                                    )
                                }
                            />
                            {shouldRenderEmptyValuesHandling ? (
                                <EmptyValuesHandlingToggle
                                    mode="include"
                                    className="gd-date-filter-empty-values-handling-toggle"
                                    checked={emptyValueHandlingToggleChecked}
                                    onChange={(checked: boolean) => {
                                        const emptyValueHandling = checked ? "include" : undefined;
                                        onSelectedFilterOptionChange({
                                            ...relativeSelectedFilterOption!,
                                            emptyValueHandling,
                                        });
                                    }}
                                />
                            ) : null}
                        </DateFilterFormWrapper>
                    </div>
                </DateFilterFormNavigationWrapper>
            ) : null}
        </div>
    );
}
