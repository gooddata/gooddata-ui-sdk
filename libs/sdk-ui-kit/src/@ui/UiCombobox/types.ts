// (C) 2025-2026 GoodData Corporation

import type { KeyboardEvent, RefObject } from "react";

/** @internal */
export interface IUiComboboxOption {
    id: string;
    label: string;
    /**
     * Short text shown muted right after the label, for example a code.
     *
     * @remarks
     * The search matches it as it matches the label, and a typed text equal to it counts as an
     * exact match, so no creatable option is added then. It is part of the option's accessible
     * name: "Europe (Frankfurt), eu-central-1".
     */
    secondaryText?: string;
    /**
     * Heading of the group the option belongs to. Options of one group must be next to each other.
     *
     * @remarks
     * `UiComboboxList` lists the options of a group under its heading, also when a search leaves
     * only that group. Options without a group, such as the creatable option, are listed outside the
     * groups.
     */
    group?: string;
    disabled?: boolean;
    creatable?: boolean;
}

/**
 * Why the text of the combobox input changed. The names are those of the reasons of MUI's Autocomplete
 * `onInputChange`.
 *
 * @remarks
 * - `input`: the user typed the text.
 *
 * - `selectOption`: the user picked an option, and the text is its label.
 *
 * - `blur`: the input lost the focus, and the text went back to the label of the selected option.
 *
 * - `clear`: the user cleared the input with the clear button, or with Backspace or Delete on a shown
 *   option.
 *
 * - `reset`: Escape reset the text to the default value.
 *
 * @internal
 */
export type UiComboboxInputChangeReason = "input" | "selectOption" | "blur" | "clear" | "reset";

/** @internal */
export interface IUiComboboxParams {
    /**
     * The options to display in the combobox.
     */
    options: IUiComboboxOption[];
    /**
     * The selected value of the combobox. Use when controlled.
     */
    value?: string;
    /**
     * The default value of the combobox. Use when uncontrolled.
     */
    defaultValue?: string;
    /**
     * Called whenever the input value changes, with the reason of the change: on typing, on a pick, on
     * a blur that puts back the label of the selected option, on a clear and on an Escape reset. The
     * combobox is fully controlled when paired with `value`.
     *
     * @remarks
     * A parent that keeps something else than the label of a picked option, such as a code, takes typed
     * text when the reason is `input`, and a pick from `onSelectedOptionChange`.
     */
    onValueChange?: (value: string, reason: UiComboboxInputChangeReason) => void;
    /**
     * When enabled, the combobox will include a "creatable" option for the current input
     * if there are multiple matching options and none of them matches the input exactly.
     */
    creatable?: boolean;
    /**
     * Id of the selected option, when the selection is controlled. `null` means no option is selected.
     *
     * @remarks
     * The selected option is the option with this id in `options`; the list marks it as selected.
     * When undefined (default), the combobox tracks the option picked last.
     */
    selectedOptionId?: string | null;
    /**
     * Called when the user picks an option, with the option, and when the user clears the input or
     * resets it with Escape, with undefined.
     *
     * @remarks
     * A pick also calls `onValueChange` with the option's label and the reason `selectOption`, so a
     * parent that keeps something else than the label, such as a code, takes the value from here and
     * ignores that call.
     */
    onSelectedOptionChange?: (option: IUiComboboxOption | undefined) => void;
    /**
     * Keeps an option highlighted while the popup is open, so Enter picks it: the selected option
     * when it is listed, otherwise the first option.
     *
     * @remarks
     * An option highlighted with the arrow keys or the mouse wins until the user types, which moves
     * the highlight back. The arrow keys open a closed popup on the automatic highlight. While the
     * popup is open, Home and End highlight its first and last option. When false (default), nothing
     * is highlighted until the user moves the highlight, and Home and End move the caret.
     */
    autoHighlight?: boolean;
}

/** @internal */
export interface IUiComboboxState {
    inputValue: string;
    onInputChange: (value: string) => void;
    onInputKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
    onInputBlur: () => void;

    availableOptions: IUiComboboxOption[];
    activeIndex: number | null;
    setActiveIndex: (index: number | null) => void;
    activeOption: IUiComboboxOption | undefined;
    selectedOption: IUiComboboxOption | undefined;
    selectOption: (option: IUiComboboxOption, index?: number) => void;
    /** Empties the input, drops the selected option and closes the popup. */
    clear: () => void;

    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    /**
     * Drives popup visibility: the open popup shows its listbox only while it is true. Sync combobox
     * sets it to `availableOptions.length > 0`; async sources keep it `true` so status rows
     * (loading / error / no-match) can show.
     */
    shouldRenderPopup: boolean;
    /** Anchor for the popup — typically the input's outer wrapper, so the popup matches the visible field width. */
    anchorRef: RefObject<HTMLElement | null>;
    registerItemRef: (node: HTMLElement | null, index: number) => void;

    creatable: boolean;
    /**
     * Stable id of the `<ul role="listbox">`. The listbox sets it as its `id`; the input names it in
     * `aria-controls` only while the open popup shows the listbox, so that it never names an
     * element missing from the page.
     */
    listboxId: string;
}
