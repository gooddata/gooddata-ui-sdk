// (C) 2026 GoodData Corporation

import { type Ref } from "react";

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
    return (
        <button
            ref={buttonRef}
            type="button"
            className={e("toggle")}
            aria-expanded={isExpanded}
            aria-controls={controlsId}
            aria-label={ariaLabel}
            disabled={isLoading}
            onClick={onToggle}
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
