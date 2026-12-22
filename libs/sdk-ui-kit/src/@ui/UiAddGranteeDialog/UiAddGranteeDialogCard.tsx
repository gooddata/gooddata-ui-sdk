// (C) 2026 GoodData Corporation

import { useIntl } from "react-intl";

import { commonDialogMessages, olpAddGranteeDialogMessages } from "../../locales.js";
import { bem } from "../@utils/bem.js";
import { UiButton } from "../UiButton/UiButton.js";
import { type IUiPickedGrantee, type UiGranteeAsyncPageLoader } from "../UiGranteeAsyncPicker/types.js";
import { UiGranteeAsyncPicker } from "../UiGranteeAsyncPicker/UiGranteeAsyncPicker.js";
import { UiIconButton } from "../UiIconButton/UiIconButton.js";
import { type IUiLabelsChecklistItem } from "../UiLabelsChecklist/UiLabelsChecklist.js";
import { UiDialogFooter } from "../UiModalDialog/UiDialogFooter.js";
import { UiDialogHeader } from "../UiModalDialog/UiDialogHeader.js";
import { type PermissionMenuLevel } from "../UiPermissionMenu/UiPermissionMenu.js";

import { useGranteeSelection } from "./useGranteeSelection.js";

const { b } = bem("gd-ui-kit-add-grantee-dialog");

/**
 * @internal
 */
export interface IUiAddGranteeDialogCardProps {
    /** Page loader passed straight through to the embedded `UiGranteeAsyncPicker`. */
    loadPage: UiGranteeAsyncPageLoader;
    /**
     * Levels each picked grantee's menu renders disabled — the caller cannot grant a
     * level they do not hold themselves. Passed through to the picker.
     */
    disabledLevels?: ReadonlyArray<PermissionMenuLevel>;
    /** Tooltip shown on those disabled levels. */
    disabledTooltip?: string;
    /**
     * Grantees currently picked. Single source of truth — the card derives all
     * row state from it and emits the next list via `onSelectedGranteesChange`.
     */
    selectedGrantees: ReadonlyArray<IUiPickedGrantee>;
    /**
     * Ids of grantees the picker does not offer, for example the ones that already have
     * access. Passed through to the picker.
     */
    hiddenGranteeIds?: ReadonlySet<string>;
    /**
     * Fires with the next list when the user picks a grantee, changes a row's
     * permission level, or removes a row. Consumers store the result in their
     * own state.
     */
    onSelectedGranteesChange: (next: IUiPickedGrantee[]) => void;
    /**
     * Permission level used when a grantee is added from the dropdown.
     * Defaults to `"VIEW"`. Consumers that need a different default (e.g.
     * "SHARE" for owners) override here.
     */
    initialPermissionLevel?: PermissionMenuLevel;
    /**
     * Labels the picked grantees can be scoped to. Adds a Label access drill-in to each
     * row's permission menu, so the scope is picked in the same step as the grant rather
     * than after it — unless the only labels are primary ones. Omit for objects without labels.
     */
    labels?: ReadonlyArray<IUiLabelsChecklistItem>;

    /** Fires when the user clicks the header back-arrow button. */
    onBack: () => void;
    /** Fires when the user clicks the header X close button. */
    onClose: () => void;
    /** Fires when the user clicks Cancel in the footer. */
    onCancel: () => void;
    /**
     * Fires when the user clicks the primary Share button in the footer. The
     * button is disabled while no grantee has been picked.
     */
    onShare: () => void;

    /** Test id forwarded to the root element. */
    dataTestId?: string;
}

/**
 * Add-grantee dialog card — header ("Add users or groups", which also names the
 * search input) + grantee picker (search input with sectioned Groups/Users
 * dropdown and picked-rows list) + footer with Cancel and Add. Renders inline as a plain card. For modal behavior (portal,
 * backdrop, focus trap, dismiss), use `UiAddGranteeDialog` which wraps this
 * in `UiModalDialog`.
 *
 * The card owns the visual composition (picker layout) but no policy. The
 * caller controls the picked list via `selectedGrantees` / `onSelectedGranteesChange`,
 * and may override the initial permission level via `initialPermissionLevel`.
 *
 * @internal
 */
export function UiAddGranteeDialogCard({
    loadPage,
    disabledLevels,
    disabledTooltip,
    selectedGrantees,
    hiddenGranteeIds,
    onSelectedGranteesChange,
    initialPermissionLevel = "VIEW",
    labels,
    onBack,
    onClose,
    onCancel,
    onShare,
    dataTestId,
}: IUiAddGranteeDialogCardProps) {
    const intl = useIntl();
    // The title doubles as the accessible name of the picker's search input, which has
    // no visible label of its own.
    const dialogTitle = intl.formatMessage(olpAddGranteeDialogMessages.title);
    const backButton = (
        <UiIconButton
            icon="navigateLeft"
            variant="secondary"
            size="small"
            onClick={onBack}
            accessibilityConfig={{ ariaLabel: intl.formatMessage(olpAddGranteeDialogMessages.back) }}
        />
    );

    const { add, changePermission, changeLabels, remove } = useGranteeSelection({
        selectedGrantees,
        onSelectedGranteesChange,
        initialPermissionLevel,
    });

    return (
        <div className={b()} data-testid={dataTestId}>
            <UiDialogHeader title={dialogTitle} onClose={onClose} leading={backButton} />

            <UiGranteeAsyncPicker
                accessibilityConfig={{ ariaLabel: dialogTitle }}
                loadPage={loadPage}
                disabledLevels={disabledLevels}
                disabledTooltip={disabledTooltip}
                selectedGrantees={selectedGrantees}
                hiddenGranteeIds={hiddenGranteeIds}
                onAdd={add}
                onPermissionChange={changePermission}
                labels={labels}
                onLabelsChange={changeLabels}
                onRemove={remove}
            />

            <UiDialogFooter divider>
                <UiButton
                    label={intl.formatMessage(commonDialogMessages.cancel)}
                    variant="secondary"
                    size="medium"
                    onClick={onCancel}
                />
                <UiButton
                    label={intl.formatMessage(olpAddGranteeDialogMessages.add)}
                    variant="primary"
                    size="medium"
                    onClick={onShare}
                    isDisabled={selectedGrantees.length === 0}
                />
            </UiDialogFooter>
        </div>
    );
}
