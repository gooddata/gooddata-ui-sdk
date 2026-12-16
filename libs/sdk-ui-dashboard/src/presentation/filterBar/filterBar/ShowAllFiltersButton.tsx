// (C) 2021-2026 GoodData Corporation

import { type Ref } from "react";

import { FormattedMessage } from "react-intl";

interface IShowAllFiltersButtonProps {
    isVisible: boolean;
    isFilterBarExpanded: boolean;
    onToggle: (isExpanded: boolean) => void;
    ariaControls?: string;
    buttonRef?: Ref<HTMLButtonElement>;
}

export function ShowAllFiltersButton({
    isVisible,
    isFilterBarExpanded,
    onToggle,
    ariaControls,
    buttonRef,
}: IShowAllFiltersButtonProps) {
    if (!isVisible) {
        return null;
    }

    const icon = isFilterBarExpanded ? "gd-icon-chevron-up" : "gd-icon-chevron-down";

    return (
        <div className="show-all">
            <button
                // A screen reader does not always announce a new name of the focused button.
                // It announces a new button that gets the focus. The key replaces the button on each toggle.
                key={isFilterBarExpanded ? "showLess" : "showAll"}
                ref={buttonRef}
                className="button-filter-bar-show-all"
                type="button"
                // Safari leaves a button without an explicit tabindex out of the Tab order by default.
                tabIndex={0}
                aria-expanded={isFilterBarExpanded}
                aria-controls={ariaControls}
                onClick={() => onToggle(!isFilterBarExpanded)}
            >
                <span className="gd-button-text gd-label">
                    {isFilterBarExpanded ? (
                        <FormattedMessage id="filterBar.showLess" />
                    ) : (
                        <FormattedMessage id="filterBar.showAll" />
                    )}
                    <i className={`gd-button-icon gd-icon ${icon}`} aria-hidden="true" />
                </span>
            </button>
        </div>
    );
}
