// (C) 2026 GoodData Corporation

import { type Ref } from "react";

import { UiIconButton, UiTooltip } from "@gooddata/sdk-ui-kit";

export interface IAutomationAddFilterButtonProps {
    label: string;
    isDisabled: boolean;
    isOpen: boolean;
    dropdownId: string;
    buttonRef: Ref<HTMLButtonElement>;
    onClick?: () => void;
}

export function AutomationAddFilterButton({
    label,
    isDisabled,
    isOpen,
    dropdownId,
    buttonRef,
    onClick,
}: IAutomationAddFilterButtonProps) {
    return (
        <UiTooltip
            arrowPlacement="left"
            triggerBy={["hover", "focus"]}
            content={label}
            anchor={
                <UiIconButton
                    icon="plus"
                    label={label}
                    onClick={onClick}
                    variant="tertiary"
                    isDisabled={isDisabled}
                    ref={buttonRef}
                    accessibilityConfig={{
                        ariaLabel: label,
                        ariaControls: isOpen ? dropdownId : undefined,
                        ariaExpanded: isOpen,
                        ariaHaspopup: "dialog",
                    }}
                />
            }
        />
    );
}
