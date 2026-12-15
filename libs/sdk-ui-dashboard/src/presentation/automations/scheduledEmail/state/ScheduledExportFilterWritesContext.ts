// (C) 2026 GoodData Corporation

import { type Dispatch, type SetStateAction, createContext, useCallback, useContext, useRef } from "react";

import {
    type IAutomationMetadataObjectDefinition,
    type IExportDefinitionMetadataObject,
    type IExportDefinitionMetadataObjectDefinition,
} from "@gooddata/sdk-model";

import { getExportDefinitionAttachmentId } from "./attachments.js";

type ExportDefinition = IExportDefinitionMetadataObject | IExportDefinitionMetadataObjectDefinition;
type SetEditedAutomation = Dispatch<SetStateAction<IAutomationMetadataObjectDefinition>>;

export type HasDialogWrittenExportFilters = (exportDefinition: ExportDefinition) => boolean;

const ScheduledExportFilterWritesContext = createContext<HasDialogWrittenExportFilters | undefined>(
    undefined,
);
ScheduledExportFilterWritesContext.displayName = "ScheduledExportFilterWritesContext";

export const ScheduledExportFilterWritesContextProvider = ScheduledExportFilterWritesContext.Provider;

export function useHasDialogWrittenExportFilters(): HasDialogWrittenExportFilters | undefined {
    return useContext(ScheduledExportFilterWritesContext);
}

/**
 * Records which export definitions get their filters from the dialog: the definitions that a filter write
 * or a write through the public `setEditedAutomation` action replaces, and the definitions that an
 * attachment change adds. An option change of a stored definition does not count.
 */
export function useScheduledExportFilterWrites(setEditedAutomation: SetEditedAutomation): {
    hasDialogWrittenExportFilters: HasDialogWrittenExportFilters;
    setEditedAutomationWritingFilters: SetEditedAutomation;
    setEditedAutomationAddingExports: SetEditedAutomation;
} {
    const writtenKeys = useRef(new Set<string>());

    const hasDialogWrittenExportFilters = useCallback<HasDialogWrittenExportFilters>(
        (exportDefinition) => writtenKeys.current.has(getExportDefinitionKey(exportDefinition)),
        [],
    );

    // React can call an updater twice. The marking in it must stay idempotent.
    const setEditedAutomationWritingFilters = useCallback<SetEditedAutomation>(
        (action) =>
            setEditedAutomation((previous) => {
                const next = typeof action === "function" ? action(previous) : action;
                const previousDefinitions = new Set(previous.exportDefinitions ?? []);
                next.exportDefinitions
                    ?.filter((exportDefinition) => !previousDefinitions.has(exportDefinition))
                    .forEach((exportDefinition) =>
                        writtenKeys.current.add(getExportDefinitionKey(exportDefinition)),
                    );
                return next;
            }),
        [setEditedAutomation],
    );

    const setEditedAutomationAddingExports = useCallback<SetEditedAutomation>(
        (action) =>
            setEditedAutomation((previous) => {
                const next = typeof action === "function" ? action(previous) : action;
                const previousKeys = new Set((previous.exportDefinitions ?? []).map(getExportDefinitionKey));
                next.exportDefinitions
                    ?.map(getExportDefinitionKey)
                    .filter((key) => !previousKeys.has(key))
                    .forEach((key) => writtenKeys.current.add(key));
                return next;
            }),
        [setEditedAutomation],
    );

    return {
        hasDialogWrittenExportFilters,
        setEditedAutomationWritingFilters,
        setEditedAutomationAddingExports,
    };
}

export function getExportDefinitionKey(exportDefinition: ExportDefinition): string {
    return [
        getExportDefinitionAttachmentId(exportDefinition),
        exportDefinition.requestPayload.format,
        exportDefinition.id ?? "",
    ].join("\u0000");
}
