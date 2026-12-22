// (C) 2026 GoodData Corporation

import { useCallback } from "react";

import { type IUiGranteeAsyncOption, type IUiPickedGrantee } from "../UiGranteeAsyncPicker/types.js";
import { type PermissionMenuLevel } from "../UiPermissionMenu/UiPermissionMenu.js";

/**
 * @internal
 */
export interface IUseGranteeSelectionOptions {
    /** Current picked list — caller owns the state. */
    selectedGrantees: ReadonlyArray<IUiPickedGrantee>;
    /** Fires with the next list whenever the hook produces a change. */
    onSelectedGranteesChange: (next: IUiPickedGrantee[]) => void;
    /**
     * Permission level used when a grantee is added from the picker.
     * Defaults to `"VIEW"`.
     */
    initialPermissionLevel?: PermissionMenuLevel;
}

/**
 * @internal
 */
export interface IUseGranteeSelectionResult {
    /** Add grantees checked in the picker; ones already in the list are skipped. */
    add: (options: ReadonlyArray<IUiGranteeAsyncOption>) => void;
    /** Change a row's permission level. */
    changePermission: (grantee: IUiPickedGrantee, next: PermissionMenuLevel) => void;
    /** Change a row's label scope. */
    changeLabels: (grantee: IUiPickedGrantee, selectedLabelIds: string[]) => void;
    /** Remove a row. */
    remove: (grantee: IUiPickedGrantee) => void;
}

/**
 * Selection callbacks for the add-grantee dialog. Caller owns the list and
 * receives the next list via `onSelectedGranteesChange`.
 *
 * @internal
 */
export function useGranteeSelection({
    selectedGrantees,
    onSelectedGranteesChange,
    initialPermissionLevel = "VIEW",
}: IUseGranteeSelectionOptions): IUseGranteeSelectionResult {
    const add = useCallback(
        (options: ReadonlyArray<IUiGranteeAsyncOption>) => {
            // The picker already hides picked ids, but a quick double-click can land a
            // second Add before the parent re-renders — guard against duplicate rows here.
            const pickedIds = new Set(selectedGrantees.map((g) => g.id));
            const added = options.filter((option) => !pickedIds.has(option.id));
            if (added.length === 0) {
                return;
            }
            onSelectedGranteesChange([
                ...selectedGrantees,
                ...added.map((option) => ({ ...option, permissionLevel: initialPermissionLevel })),
            ]);
        },
        [selectedGrantees, onSelectedGranteesChange, initialPermissionLevel],
    );

    const changePermission = useCallback(
        (grantee: IUiPickedGrantee, next: PermissionMenuLevel) => {
            onSelectedGranteesChange(
                selectedGrantees.map((g) => (g.id === grantee.id ? { ...g, permissionLevel: next } : g)),
            );
        },
        [selectedGrantees, onSelectedGranteesChange],
    );

    const changeLabels = useCallback(
        (grantee: IUiPickedGrantee, selectedLabelIds: string[]) => {
            onSelectedGranteesChange(
                selectedGrantees.map((g) => (g.id === grantee.id ? { ...g, labelIds: selectedLabelIds } : g)),
            );
        },
        [selectedGrantees, onSelectedGranteesChange],
    );

    const remove = useCallback(
        (grantee: IUiPickedGrantee) => {
            onSelectedGranteesChange(selectedGrantees.filter((g) => g.id !== grantee.id));
        },
        [selectedGrantees, onSelectedGranteesChange],
    );

    return { add, changePermission, changeLabels, remove };
}
