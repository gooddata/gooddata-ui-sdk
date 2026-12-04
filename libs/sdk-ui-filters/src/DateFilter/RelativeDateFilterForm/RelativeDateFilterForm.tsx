// (C) 2007-2026 GoodData Corporation

import { type KeyboardEvent, forwardRef, useRef } from "react";

import { type DateFilterGranularity } from "@gooddata/sdk-model";

import { DATE_FILTER_RELATIVE_GRANULARITY_TAB_ID } from "../accessibility/elementId.js";
import { GranularityTabs } from "../GranularityTabs.js";
import { type DateFilterOption, type IUiRelativeDateFilterForm } from "../interfaces/index.js";
import { RelativeRangePicker } from "../RelativeRangePicker/RelativeRangePicker.js";

/**
 * @internal
 */
export interface IRelativeDateFilterFormProps {
    relativeDateFilterId?: string;
    availableGranularities: DateFilterGranularity[];
    selectedFilterOption: IUiRelativeDateFilterForm;
    onSelectedFilterOptionChange: (dateFilterOption: DateFilterOption) => void;
    isMobile: boolean;
    /**
     * Render the from/to select menus in an overlay, so they are not clipped by the form's parent.
     */
    shouldOverlaySelectMenu?: boolean;
    onKeyDown?: (event: KeyboardEvent) => void;
}

/**
 * @internal
 */
export const RelativeDateFilterForm = forwardRef<HTMLDivElement, IRelativeDateFilterFormProps>(
    (
        {
            relativeDateFilterId,
            selectedFilterOption,
            availableGranularities,
            onSelectedFilterOptionChange,
            isMobile,
            shouldOverlaySelectMenu,
            onKeyDown,
        },
        ref,
    ) => {
        const selectedGranularity = selectedFilterOption.granularity ?? "GDC.time.date";

        // The offsets each tab had when the user left it, so going back to the tab shows them again.
        const leftTabOffsets = useRef<
            Partial<Record<DateFilterGranularity, Pick<IUiRelativeDateFilterForm, "from" | "to">>>
        >({});

        const handleGranularityChange = (granularity: DateFilterGranularity) => {
            if (granularity === selectedGranularity) {
                return;
            }
            const { from, to } = selectedFilterOption;
            leftTabOffsets.current[selectedGranularity] = { from, to };
            onSelectedFilterOptionChange({
                ...selectedFilterOption,
                from: undefined,
                to: undefined,
                ...leftTabOffsets.current[granularity],
                granularity,
            });
        };

        return (
            <>
                <div ref={ref}>
                    <GranularityTabs
                        availableGranularities={availableGranularities}
                        selectedGranularity={selectedGranularity}
                        onSelectedGranularityChange={handleGranularityChange}
                        accessibilityConfig={{
                            ariaControls: relativeDateFilterId,
                        }}
                        className="gd-relative-filter-form-granularity-tabs s-relative-filter-form-granularity-tabs"
                        selectedTabId={DATE_FILTER_RELATIVE_GRANULARITY_TAB_ID}
                    />
                </div>
                <div onKeyDown={onKeyDown}>
                    <RelativeRangePicker
                        selectedFilterOption={selectedFilterOption}
                        onSelectedFilterOptionChange={onSelectedFilterOptionChange}
                        // Do not reuse components across different tabs, caused problems with focus/blur handling.
                        key={selectedFilterOption.granularity}
                        isMobile={isMobile}
                        shouldOverlaySelectMenu={shouldOverlaySelectMenu}
                        accessibilityConfig={{
                            ariaLabelledBy: DATE_FILTER_RELATIVE_GRANULARITY_TAB_ID,
                            role: "tabpanel",
                        }}
                        id={relativeDateFilterId}
                    />
                </div>
            </>
        );
    },
);

RelativeDateFilterForm.displayName = "RelativeDateFilterForm";
