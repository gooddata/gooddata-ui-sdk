// (C) 2025-2026 GoodData Corporation

import { type PropsWithChildren, createContext, useContext } from "react";

import type { IUiComboboxState } from "./types.js";

const StateContext = createContext<IUiComboboxState | null>(null);

type Props = PropsWithChildren<{
    state: IUiComboboxState;
}>;

export function UiComboboxContextProvider({ state, children }: Props) {
    return <StateContext.Provider value={state}>{children}</StateContext.Provider>;
}

/** @internal */
export function useComboboxState(): IUiComboboxState {
    const state = useContext(StateContext);
    if (!state) {
        throw new Error("`useComboboxState` must be used within `UiCombobox`");
    }
    return state;
}

/**
 * The input reports the combobox as expanded only while the popup shows the listbox.
 */
export function isListboxShown({
    isOpen,
    shouldRenderPopup,
}: Pick<IUiComboboxState, "isOpen" | "shouldRenderPopup">): boolean {
    return isOpen && shouldRenderPopup;
}
