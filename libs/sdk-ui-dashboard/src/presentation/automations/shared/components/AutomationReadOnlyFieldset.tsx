// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

/**
 * Disables every form control of an automation dialog that the user may only view.
 *
 * @internal
 */
export function AutomationReadOnlyFieldset({
    isReadOnly,
    children,
}: {
    isReadOnly: boolean;
    children?: ReactNode;
}) {
    if (!isReadOnly) {
        return <>{children}</>;
    }
    return (
        <fieldset disabled className="gd-automation-dialog-read-only">
            {children}
        </fieldset>
    );
}
