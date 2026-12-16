// (C) 2026 GoodData Corporation

import { UiModalDialog } from "../UiModalDialog/UiModalDialog.js";

import {
    type IUiFiscalCalendarDialogCardProps,
    UiFiscalCalendarDialogCard,
} from "./UiFiscalCalendarDialogCard.js";

// 540px wide including padding.
const DIALOG_WIDTH = 540;

/**
 * @internal
 */
export interface IUiFiscalCalendarDialogProps extends IUiFiscalCalendarDialogCardProps {
    /** Whether the dialog is shown. */
    isOpen: boolean;
}

/**
 * Modal dialog that creates, edits or shows a fiscal calendar defined by a mapping table.
 *
 * @internal
 */
export function UiFiscalCalendarDialog({ isOpen, ...cardProps }: IUiFiscalCalendarDialogProps) {
    return (
        <UiModalDialog isOpen={isOpen} onClose={cardProps.onClose} width={DIALOG_WIDTH}>
            <UiFiscalCalendarDialogCard {...cardProps} />
        </UiModalDialog>
    );
}
