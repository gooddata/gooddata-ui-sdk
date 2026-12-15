// (C) 2022-2026 GoodData Corporation

import { useRef } from "react";

import { useIntl } from "react-intl";

import { type DateFilterGranularity } from "@gooddata/sdk-model";
import { IntlWrapper } from "@gooddata/sdk-ui";
import { type DateFilterOption, type IUiRelativeDateFilterForm } from "@gooddata/sdk-ui-filters";
import {
    RelativeDateFilterForm,
    createGranularityTabsKeyboardHandler,
} from "@gooddata/sdk-ui-filters/internal";

export interface IRelativeDateRangeProps {
    granularities: DateFilterGranularity[];
    selectedFilter: DateFilterOption;
    onChange: (filter: DateFilterOption) => void;
}

export function RelativeDateRange({ granularities, selectedFilter, onChange }: IRelativeDateRangeProps) {
    const intl = useIntl();
    const granularityTabsRef = useRef<HTMLDivElement>(null);
    // Arrow keys, Home and End move the focus between the granularity tabs, as in the dashboard date filter.
    const handleKeyDown = createGranularityTabsKeyboardHandler({ tabGranularityRef: granularityTabsRef });
    return (
        <div className="subsection-wrap">
            <div className="subsection" onKeyDown={handleKeyDown}>
                <IntlWrapper locale={intl.locale}>
                    <RelativeDateFilterForm
                        availableGranularities={granularities}
                        selectedFilterOption={selectedFilter as IUiRelativeDateFilterForm}
                        onSelectedFilterOptionChange={onChange}
                        isMobile={false}
                        shouldOverlaySelectMenu
                        ref={granularityTabsRef}
                    />
                </IntlWrapper>
            </div>
        </div>
    );
}
