// (C) 2025-2026 GoodData Corporation

import { type CSSProperties, type ReactNode } from "react";

import { UiFloatingPanel } from "../UiFloatingPanel/UiFloatingPanel.js";

import { e } from "./comboboxBem.js";
import { isListboxShown, useComboboxState } from "./UiComboboxContext.js";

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
    emptyMessage?: string;
}

/** @internal */
export function UiComboboxPopup({ children, style, emptyMessage }: IUiComboboxPopupProps) {
    const state = useComboboxState();
    const { isOpen, setIsOpen, anchorRef, listboxId, availableOptions } = state;
    const listboxShown = isListboxShown(state);
    const showEmptyMessage = isOpen && emptyMessage != null && availableOptions.length === 0;

    return (
        <>
            {/* Keep the live region mounted before the message arrives. */}
            {emptyMessage == null ? null : (
                <span className="sr-only" aria-live="polite">
                    {showEmptyMessage ? emptyMessage : null}
                </span>
            )}
            {/* Keep aria-controls valid without mounting the options while the list is hidden. */}
            {listboxShown ? null : <ul id={listboxId} role="listbox" hidden />}
            <UiFloatingPanel
                anchor={anchorRef}
                isOpen={listboxShown || showEmptyMessage}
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
                    {listboxShown ? children : null}
                    {showEmptyMessage ? (
                        <div className={e("empty-message")} aria-hidden="true">
                            {emptyMessage}
                        </div>
                    ) : null}
                </div>
            </UiFloatingPanel>
        </>
    );
}
