// (C) 2026 GoodData Corporation

import { UiReturnFocusOnUnmount } from "@gooddata/sdk-ui-kit";

import { useDashboardSelector } from "../../model/react/DashboardStoreProvider.js";
import { selectInheritedCsvDelimiter } from "../../model/store/config/configSelectors.js";
import { useExportCsvDialogContext } from "../dashboardContexts/ExportCsvDialogContext.js";

import { ExportCsvDialog } from "./ExportCsvDialog.js";

/**
 * @internal
 */
export function ExportCsvDialogProvider() {
    const { closeDialog, dialogConfig, isOpen, returnFocusTo } = useExportCsvDialogContext();
    const inheritedDelimiter = useDashboardSelector(selectInheritedCsvDelimiter);

    return isOpen && dialogConfig ? (
        <UiReturnFocusOnUnmount returnFocusTo={returnFocusTo}>
            <ExportCsvDialog
                inheritedDelimiter={inheritedDelimiter}
                onCancel={closeDialog}
                onSubmit={(data) => {
                    closeDialog();
                    dialogConfig.onSubmit(data);
                }}
            />
        </UiReturnFocusOnUnmount>
    ) : null;
}
