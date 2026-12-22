// (C) 2026 GoodData Corporation

import { useMemo } from "react";

import { useIntl } from "react-intl";

import { olpAddGranteeDialogMessages } from "../../locales.js";
import { type IAccessibilityConfigBase } from "../../typings/accessibility.js";
import { bem } from "../@utils/bem.js";
import { UiButton } from "../UiButton/UiButton.js";
import { UiGranteeRow } from "../UiGranteeRow/UiGranteeRow.js";
import { type IUiLabelsChecklistItem } from "../UiLabelsChecklist/UiLabelsChecklist.js";
import {
    type PermissionMenuLevel,
    UiPermissionMenu,
    permissionLevelMessage,
} from "../UiPermissionMenu/UiPermissionMenu.js";

import { GranteeSearchPopover } from "./GranteeSearchPopover.js";
import { type IUiGranteeAsyncOption, type IUiPickedGrantee, type UiGranteeAsyncPageLoader } from "./types.js";

const { b, e } = bem("gd-ui-kit-grantee-async-picker");

/**
 * @internal
 */
export interface IUiGranteeAsyncPickerProps {
    /**
     * Loads one page of users or of groups for the search popover. For each search the
     * popover loads the first page of the tab that is shown, the other tab when the user
     * opens it, and further pages of the active tab while the user scrolls.
     */
    loadPage: UiGranteeAsyncPageLoader;
    /**
     * Grantees already picked. Rendered below the search field as `UiGranteeRow`s
     * with a `UiPermissionMenu` trigger and a Remove action. Also hidden in the
     * popover so the user cannot pick the same grantee twice.
     */
    selectedGrantees?: ReadonlyArray<IUiPickedGrantee>;
    /**
     * Ids of grantees the popover does not offer, for example the ones that already have
     * access. Picked grantees are left out as well; they need not be listed here.
     */
    hiddenGranteeIds?: ReadonlySet<string>;
    /** Fires with the grantees the user checked in the popover and confirmed with Add. */
    onAdd: (options: IUiGranteeAsyncOption[]) => void;
    /** Fires when the user changes the permission level on a picked row. */
    onPermissionChange?: (grantee: IUiPickedGrantee, next: PermissionMenuLevel) => void;
    /**
     * Levels each picked grantee's menu renders disabled — the caller cannot grant a
     * level they do not hold themselves. See {@link UiPermissionMenu}.
     */
    disabledLevels?: ReadonlyArray<PermissionMenuLevel>;
    /** Tooltip shown on those disabled levels. */
    disabledTooltip?: string;
    /** Fires when the user picks Remove access in the row's permission menu. */
    onRemove?: (grantee: IUiPickedGrantee) => void;
    /**
     * Labels the picked grantees can be scoped to. Adds a Label access drill-in to each
     * row's permission menu, unless the only labels are primary ones, so a scope can be
     * narrowed before the grantee is granted anything. The row renders `grantee.labelIds`, which the consumer
     * owns. Requires `onLabelsChange`: without somewhere to put the pick, the drill-in
     * stays hidden rather than offering an Apply that discards it.
     */
    labels?: ReadonlyArray<IUiLabelsChecklistItem>;
    /**
     * Accessible name of the search field and its popover — the surrounding dialog's
     * title names them, so pass that title here. Defaults to the add-grantee dialog title.
     */
    accessibilityConfig?: Pick<IAccessibilityConfigBase, "ariaLabel">;
    /** Fires with the applied label scope of a picked row. Enables `labels`. */
    onLabelsChange?: (grantee: IUiPickedGrantee, selectedLabelIds: string[]) => void;
    /** Test id forwarded to the root element. */
    dataTestId?: string;
}

/**
 * Async grantee picker for the share/access-control domain. Renders a search field that
 * opens a popover with Groups and Users tabs (each paged and searched by the consumer's
 * loader, with checkboxes and an Add button), and a list of picked grantees below
 * (each as a `UiGranteeRow` with a `UiPermissionMenu` trigger). The permission menu
 * carries the Remove action; consumers wire it via `onRemove`.
 *
 * @internal
 */
export function UiGranteeAsyncPicker({
    loadPage,
    selectedGrantees = [],
    hiddenGranteeIds,
    onAdd,
    onPermissionChange,
    disabledLevels,
    disabledTooltip,
    onRemove,
    labels,
    onLabelsChange,
    accessibilityConfig,
    dataTestId,
}: IUiGranteeAsyncPickerProps) {
    const intl = useIntl();

    const hiddenIds = useMemo(
        () => new Set([...(hiddenGranteeIds ?? []), ...selectedGrantees.map((g) => g.id)]),
        [hiddenGranteeIds, selectedGrantees],
    );

    // `||`, not `??`: an empty custom label must not leave the field unnamed.
    const fieldLabel =
        accessibilityConfig?.ariaLabel || intl.formatMessage(olpAddGranteeDialogMessages.title);

    // A row with no scope of its own covers every label (see `labelIds`). The drill-in is
    // offered only when the pick has somewhere to go — otherwise Apply would silently
    // discard it.
    const scopeLabels = onLabelsChange ? labels : undefined;
    const allLabelIds = useMemo(() => (scopeLabels ?? []).map((l) => l.id), [scopeLabels]);

    return (
        <div className={b()} data-testid={dataTestId}>
            <div className={e("field")}>
                <GranteeSearchPopover
                    loadPage={loadPage}
                    hiddenIds={hiddenIds}
                    onAdd={onAdd}
                    ariaLabel={fieldLabel}
                />
            </div>

            {selectedGrantees.length === 0 ? (
                <div className={e("empty-state")}>
                    {intl.formatMessage(olpAddGranteeDialogMessages.emptyState)}
                </div>
            ) : null}

            {selectedGrantees.length > 0 ? (
                <ul className={e("picked-list")}>
                    {selectedGrantees.map((g) => {
                        const triggerLabel = intl.formatMessage(permissionLevelMessage(g.permissionLevel));
                        return (
                            <li key={g.id} className={e("picked-item")}>
                                <UiGranteeRow
                                    kind={g.kind}
                                    name={g.name}
                                    email={g.email}
                                    controls={
                                        <UiPermissionMenu
                                            selectedLevel={g.permissionLevel}
                                            onPermissionChange={(next) => onPermissionChange?.(g, next)}
                                            disabledLevels={disabledLevels}
                                            disabledTooltip={disabledTooltip}
                                            labels={scopeLabels}
                                            selectedLabelIds={g.labelIds ?? allLabelIds}
                                            onLabelsChange={(ids) => onLabelsChange?.(g, ids)}
                                            onRemoveAccess={onRemove ? () => onRemove(g) : undefined}
                                            // Nothing is granted yet, so the row drops the
                                            // candidate rather than revoking access.
                                            removeAccessLabel={intl.formatMessage(
                                                olpAddGranteeDialogMessages.remove,
                                            )}
                                            anchor={
                                                <UiButton
                                                    label={triggerLabel}
                                                    variant="dropdownInline"
                                                    size="small"
                                                    iconAfter="navigateDown"
                                                />
                                            }
                                        />
                                    }
                                />
                            </li>
                        );
                    })}
                </ul>
            ) : null}
        </div>
    );
}
