// (C) 2021-2026 GoodData Corporation

import { type Dispatch, type MutableRefObject, type SetStateAction, useEffect, useRef } from "react";

import { isCoveredByModal } from "../../isCoveredByModal.js";
import { type IsFocusInTabList, useIsFocusInTabList } from "../../Tabs/tabListFocus.js";
import { type FormState } from "../FormContext.js";

/**
 * Moves the focus to the form's initial field once it is there.
 *
 * @remarks
 * A read-only form (a locked or inherited metric) takes the focus too: its fields stay focusable,
 * and a dialog that opens with this form must move the focus into itself, so a keyboard and screen
 * reader user learns it opened and can read the fields from there.
 */
export function useRealFocus<T>(state: FormState<T>, setState: Dispatch<SetStateAction<FormState<T>>>): void {
    const { initialFocus, elements } = state;
    const { field, focused } = initialFocus;
    const element = (field && elements[field]) ?? null;
    const ref = useRef(-1);
    const isFocusInTabList = useIsFocusInTabList();

    useEffect(() => {
        if (field && !focused) {
            tryFocus(field, element, setState, ref, isFocusInTabList);
        }
        // oxlint-disable-next-line react-hooks/exhaustive-deps
        return () => window.clearTimeout(ref.current);
    }, [element, field, focused, setState, isFocusInTabList]);
}

function tryFocus<T>(
    field: keyof Partial<T>,
    element: MutableRefObject<HTMLElement | null> | null,
    setState: Dispatch<SetStateAction<FormState<T>>>,
    ref: MutableRefObject<number>,
    isFocusInTabList: IsFocusInTabList,
) {
    window.clearTimeout(ref.current);

    if (element && focus(field, element, setState, isFocusInTabList)) {
        return;
    }

    ref.current = window.setTimeout(() => tryFocus(field, element, setState, ref, isFocusInTabList), 20);
}

function focus<T>(
    _field: keyof Partial<T>,
    element: MutableRefObject<HTMLElement | null>,
    setState: Dispatch<SetStateAction<FormState<T>>>,
    isFocusInTabList: IsFocusInTabList,
) {
    // A dialog opened over the form with it (e.g. the unsaved changes confirmation when the editor is
    // closed from its minimized chip) owns the focus; the form takes it once the dialog is gone.
    // Some fields (the expression editor, the title and ID fields) register a focus handle instead
    // of a node; that handle only asks the field to focus itself, and the field waits for the
    // dialog the same way (useAutofocus, useFocus).
    if (isCoveredByModal(element.current)) {
        return false;
    }
    if (element.current) {
        // The form appeared because the user selected its tab in the tab list (an arrow key or a
        // click); the focus stays on the tab there, so the user can keep moving between the tabs.
        if (!isFocusInTabList()) {
            element.current.focus();
        }
        setState((state) => {
            return {
                ...state,
                initialFocus: {
                    ...state.initialFocus,
                    focused: true,
                },
            };
        });
        return true;
    }
    return false;
}
