// (C) 2026 GoodData Corporation

import { type Ref } from "react";

import { useDisabledButton } from "../@utils/useDisabledButton.js";
import { UiIcon } from "../UiIcon/UiIcon.js";

import { e } from "./stackedDisclosureBem.js";

interface IExpandPillProps {
    isExpanded: boolean;
    label: string;
    ariaLabel?: string;
    controlsId: string;
    isLoading: boolean;
    onToggle: () => void;
    dataTestId?: string;
    buttonRef?: Ref<HTMLButtonElement>;
}

export function ExpandPill({
    isExpanded,
    label,
    ariaLabel,
    controlsId,
    isLoading,
    onToggle,
    dataTestId,
    buttonRef,
}: IExpandPillProps) {
    const disabledButtonProps = useDisabledButton({ isDisabled: isLoading, onClick: onToggle });

    return (
        <button
            ref={buttonRef}
            type="button"
            className={e("toggle", { isDisabled: isLoading })}
            tabIndex={0}
            aria-expanded={isExpanded}
            aria-controls={controlsId}
            aria-label={ariaLabel}
            {...disabledButtonProps}
            data-testid={dataTestId}
        >
            <span className={e("pill")}>
                <span className={e("pill-label")}>{label}</span>
                <span className={e("pill-icon")} aria-hidden="true">
                    <UiIcon
                        type="chevronDown"
                        size={16}
                        color="currentColor"
                        accessibilityConfig={{ ariaHidden: true }}
                    />
                </span>
            </span>
        </button>
    );
}
