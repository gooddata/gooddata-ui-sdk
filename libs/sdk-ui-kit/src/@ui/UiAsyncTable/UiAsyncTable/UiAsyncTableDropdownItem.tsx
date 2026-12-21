// (C) 2025-2026 GoodData Corporation

import { ContentDivider } from "../../../Dialog/ContentDivider.js";
import { accessibilityConfigToAttributes } from "../../../typings/utilities.js";
import { e } from "../asyncTableBem.js";
import { type UiAsyncTableDropdownItemProps } from "../types.js";

export function UiAsyncTableDropdownItem({
    id,
    label,
    secondaryLabel,
    onClick,
    onMouseMove,
    ariaPosInSet,
    ariaSetSize,
    isSelected,
    isMultiSelect,
    isUnderlined,
    role = "menuitem",
    accessibilityConfig,
}: UiAsyncTableDropdownItemProps) {
    const isMenuItem = role === "menuitem";
    return (
        <div className={e("dropdown-item-container")}>
            <div
                id={id}
                className={e("dropdown-item", {
                    selected: isSelected ?? false,
                    "multi-select": isMultiSelect ?? false,
                })}
                onClick={onClick}
                onMouseMove={onMouseMove}
                role={isMenuItem ? "menuitem" : undefined}
                aria-posinset={isMenuItem ? ariaPosInSet : undefined}
                aria-setsize={isMenuItem ? ariaSetSize : undefined}
                aria-disabled={isMenuItem ? false : undefined}
                {...accessibilityConfigToAttributes(accessibilityConfig)}
            >
                {isMultiSelect ? (
                    <div className={e("dropdown-item-checkbox")} aria-hidden="true">
                        {/* A visual-only box, not <UiCheckbox>: an input inside role="option" is
                         * reported by axe as nested-interactive even with tabindex=-1 and aria-hidden.
                         * The option carries the state and the row's click handler owns selection. */}
                        <span className="gd-ui-kit-checkbox__control">
                            <span
                                className={`gd-ui-kit-checkbox__box${isSelected ? " gd-ui-kit-checkbox__box--checked" : ""}`}
                            />
                        </span>
                    </div>
                ) : null}
                <div className={e("dropdown-item-label-primary")}>{label}</div>
                {secondaryLabel ? (
                    <div className={e("dropdown-item-label-secondary")}>{secondaryLabel}</div>
                ) : null}
            </div>
            {isUnderlined ? <ContentDivider className={e("dropdown-item-divider")} /> : null}
        </div>
    );
}
