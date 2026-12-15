// (C) 2025-2026 GoodData Corporation

import { type KeyboardEvent, useCallback, useId, useMemo } from "react";

import { makeKeyboardNavigation } from "../@utils/keyboardNavigation.js";

import type { IUiComboboxOption, IUiComboboxParams, IUiComboboxState } from "./types.js";
import { useComboboxChrome } from "./useComboboxChrome.js";
import { useComboboxSelection } from "./useComboboxSelection.js";

// Omit handlers where we want default behavior to fall through —
// `makeKeyboardNavigation` preventDefaults every registered action.
const comboboxKeys = makeKeyboardNavigation<{
    onArrowDown: Array<{ code: string }>;
    onArrowUp: Array<{ code: string }>;
    onHome: Array<{ code: string }>;
    onEnd: Array<{ code: string }>;
    onEnter: Array<{ code: string[] }>;
    onEscape: Array<{ code: string }>;
}>({
    onArrowDown: [{ code: "ArrowDown" }],
    onArrowUp: [{ code: "ArrowUp" }],
    onHome: [{ code: "Home" }],
    onEnd: [{ code: "End" }],
    onEnter: [{ code: ["Enter", "NumpadEnter"] }],
    onEscape: [{ code: "Escape" }],
});

/** @internal */
export function useCombobox(params: IUiComboboxParams): IUiComboboxState {
    const {
        value,
        defaultValue = "",
        onValueChange,
        options,
        creatable = false,
        selectedOptionId,
        onSelectedOptionChange,
        autoHighlight = false,
    } = params;

    const listboxId = useId();

    const selection = useComboboxSelection({
        options,
        value,
        defaultValue,
        onValueChange,
        creatable,
        selectedOptionId,
        onSelectedOptionChange,
        setIsOpen: (open: boolean) => chrome.setIsOpen(open),
    });

    const chrome = useComboboxChrome(
        selection.availableOptions,
        autoHighlight ? autoHighlightId(selection.availableOptions, selection.selectedOption) : undefined,
    );
    const activeOption = chrome.activeOption;

    const onInputChange = useCallback(
        (next: string) => {
            selection.onInputChange(next);
            if (autoHighlight) {
                // A highlight the user set wins while listed, so drop it to let the
                // automatic one follow the new matches.
                chrome.setActiveIndex(null);
            }
        },
        [selection, chrome, autoHighlight],
    );

    const onInputKeyDown = useMemo(() => {
        // Leave Enter unhandled when there's no selectable target so creatable
        // flows like UiTags (add tag on unhandled Enter) can react to it.
        const onEnter =
            chrome.isOpen && activeOption
                ? activeOption.disabled
                    ? () => undefined
                    : () => selection.selectOption(activeOption)
                : undefined;

        // Leave Escape unhandled when idle so the enclosing modal can dismiss.
        const hasSomethingToClose = chrome.isOpen || selection.inputValue.length > 0;
        const onEscape = hasSomethingToClose
            ? (event: KeyboardEvent<HTMLInputElement>) => {
                  event.nativeEvent.stopPropagation();
                  if (chrome.isOpen) {
                      chrome.setIsOpen(false);
                      return;
                  }
                  selection.resetState();
              }
            : undefined;

        // With the automatic highlight, Home and End move it in the open list instead of moving the caret.
        const lastIndex = selection.availableOptions.length - 1;
        const canJump = autoHighlight && chrome.isOpen && lastIndex >= 0;

        const onKeys = comboboxKeys<KeyboardEvent<HTMLInputElement>>({
            onArrowDown: () => chrome.focusByDelta(1),
            onArrowUp: () => chrome.focusByDelta(-1),
            onHome: canJump ? () => chrome.focusIndex(0) : undefined,
            onEnd: canJump ? () => chrome.focusIndex(lastIndex) : undefined,
            onEnter,
            onEscape,
        });
        return (event: KeyboardEvent<HTMLInputElement>) => {
            // While an input method composes text (e.g. Japanese), the keys are its own; Safari reports
            // the key that ends the composition after it, with only the keyCode 229 left.
            if (event.nativeEvent.isComposing || event.keyCode === 229) {
                return;
            }
            onKeys(event);
        };
    }, [chrome, selection, activeOption, autoHighlight]);

    return useMemo(
        () =>
            ({
                availableOptions: selection.availableOptions,
                inputValue: selection.inputValue,
                isOpen: chrome.isOpen,
                setIsOpen: chrome.setIsOpen,
                onInputChange,
                onInputKeyDown,
                onInputBlur: selection.onInputBlur,
                activeIndex: chrome.activeIndex,
                setActiveIndex: chrome.setActiveIndex,
                activeOption,
                selectedOption: selection.selectedOption,
                selectOption: selection.selectOption,
                clear: selection.clear,
                anchorRef: chrome.anchorRef,
                registerItemRef: chrome.registerItemRef,
                shouldRenderPopup: selection.availableOptions.length > 0,
                creatable,
                listboxId,
            }) satisfies IUiComboboxState,
        [chrome, selection, onInputChange, onInputKeyDown, activeOption, creatable, listboxId],
    );
}

function autoHighlightId(
    options: IUiComboboxOption[],
    selectedOption: IUiComboboxOption | undefined,
): string | undefined {
    if (selectedOption && options.some((option) => option.id === selectedOption.id)) {
        return selectedOption.id;
    }
    return options[0]?.id;
}
