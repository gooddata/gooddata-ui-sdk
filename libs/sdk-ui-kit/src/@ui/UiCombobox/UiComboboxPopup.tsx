// (C) 2025-2026 GoodData Corporation

import { type CSSProperties, type ReactNode } from "react";

import { UiFloatingPanel } from "../UiFloatingPanel/UiFloatingPanel.js";

import { e } from "./comboboxBem.js";
import { useComboboxState } from "./UiComboboxContext.js";

/** @internal */
export interface IUiComboboxPopupProps {
    children?: ReactNode;
    style?: CSSProperties;
    /**
     * Shown as a row in the open popup when no option is available. The children show only while the
     * combobox state's `shouldRenderPopup` is true, so that no empty listbox stays beside the message.
     *
     * @remarks
     * A screen reader announces it, as the focus stays in the input.
     * Without it, the open popup shows only while `shouldRenderPopup` is true.
     * `UiCombobox` sets that only while an option is available, so its popup hides when none is. An
     * async source such as `UiAutocomplete` keeps it true while open, so its popup stays to show its
     * loading, error and no-match rows.
     */
    emptyMessage?: ReactNode;
}

/** @internal */
export function UiComboboxPopup({ children, style, emptyMessage }: IUiComboboxPopupProps) {
    const { isOpen, setIsOpen, anchorRef, shouldRenderPopup, availableOptions } = useComboboxState();
    const showEmptyMessage = emptyMessage != null && availableOptions.length === 0;
    // The live region is in the page before the message comes, so that a screen reader announces it.
    const announcement =
        emptyMessage == null ? null : (
            <span className="sr-only" aria-live="polite">
                {isOpen && showEmptyMessage ? emptyMessage : null}
            </span>
        );

    if (!shouldRenderPopup && !showEmptyMessage) {
        return announcement;
    }

    return (
        <>
            {announcement}
            <UiFloatingPanel
                anchor={anchorRef}
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                placement="bottom-start"
                width="same-as-anchor"
                padding="listbox"
                closeOnOutsideClick
                accessibilityConfig={{ role: undefined }}
                style={style}
            >
                {/* Prevent input blur on listbox option mousedown so the click
                lands while the popup is still open. */}
                <div onMouseDown={(event) => event.preventDefault()}>
                    {shouldRenderPopup ? children : null}
                    {showEmptyMessage ? <div className={e("empty-message")}>{emptyMessage}</div> : null}
                </div>
            </UiFloatingPanel>
        </>
    );
}
