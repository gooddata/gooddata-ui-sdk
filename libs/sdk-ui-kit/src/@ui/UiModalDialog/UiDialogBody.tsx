// (C) 2026 GoodData Corporation

import { type ReactNode, useLayoutEffect } from "react";

import { bem } from "../@utils/bem.js";

import { useUiDialogContext } from "./UiModalDialog.js";

const { b } = bem("gd-ui-kit-dialog-body");

/**
 * @internal
 */
export interface IUiDialogBodyProps {
    /** Description content — typically a sentence or two of body text. */
    children: ReactNode;
    /**
     * Whether the body describes the dialog through its `aria-describedby`. Defaults to `true`.
     * Turn it off when the body holds a form or other content that would be read out as one long description.
     */
    isDescription?: boolean;
}

/**
 * Dialog description body — slot for cards whose meaning lives in a single
 * block of text (confirm dialogs). Carries the dialog's `descriptionId` so
 * the modal landmark's `aria-describedby` resolves to this element.
 *
 * @internal
 */
export function UiDialogBody({ children, isDescription = true }: IUiDialogBodyProps) {
    const dialogContext = useUiDialogContext();
    const registerBody = dialogContext?.registerBody;
    // useLayoutEffect commits synchronously before paint, so the modal's
    // `aria-describedby` is wired up before the focus manager moves focus
    // and the screen reader announces the dialog. Cleanup restores the
    // counter when the body unmounts (modal stays open, content switched).
    useLayoutEffect(() => {
        return isDescription ? registerBody?.() : undefined;
    }, [registerBody, isDescription]);
    return (
        <div className={b()} id={isDescription ? dialogContext?.descriptionId : undefined}>
            {children}
        </div>
    );
}
