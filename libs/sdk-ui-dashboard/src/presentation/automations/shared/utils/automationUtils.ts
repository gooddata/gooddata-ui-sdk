// (C) 2024-2026 GoodData Corporation

import { pick } from "lodash-es";

import {
    type IAutomationMetadataObject,
    type IAutomationMetadataObjectDefinition,
    type IAutomationRecipient,
    type IExportDefinitionMetadataObject,
    type IExportDefinitionMetadataObjectDefinition,
    type IUser,
    isExportDefinitionDashboardRequestPayload,
    isExportDefinitionVisualizationObjectRequestPayload,
} from "@gooddata/sdk-model";
import { _isEqual, _omit } from "@gooddata/util";

export const isDashboardAutomation = (
    automation: IAutomationMetadataObject | IAutomationMetadataObjectDefinition | undefined,
) => {
    if (!automation) {
        return false;
    }

    return (
        automation.exportDefinitions?.some((exportDefinition) => {
            return isExportDefinitionDashboardRequestPayload(exportDefinition.requestPayload);
        }) ?? false
    );
};

export const isVisualisationAutomation = (
    automation: IAutomationMetadataObject | IAutomationMetadataObjectDefinition | undefined,
) => {
    if (!automation) {
        return false;
    }

    return (
        automation.exportDefinitions?.some((exportDefinition) => {
            return isExportDefinitionVisualizationObjectRequestPayload(exportDefinition.requestPayload);
        }) ?? false
    );
};

export const isCsvVisualizationAutomation = (
    automation: IAutomationMetadataObject | IAutomationMetadataObjectDefinition | undefined,
) => {
    if (!automation) {
        return false;
    }

    return automation.exportDefinitions?.some(isCsvVisualizationExportDefinition) ?? false;
};

export const isCsvVisualizationExportDefinition = (
    exportDefinition: IExportDefinitionMetadataObject | IExportDefinitionMetadataObjectDefinition | undefined,
) => {
    if (!exportDefinition) {
        return false;
    }

    return (
        isExportDefinitionVisualizationObjectRequestPayload(exportDefinition.requestPayload) &&
        exportDefinition.requestPayload.format === "CSV"
    );
};

export const isXlsxVisualizationAutomation = (
    automation: IAutomationMetadataObject | IAutomationMetadataObjectDefinition | undefined,
) => {
    if (!automation) {
        return false;
    }

    return automation.exportDefinitions?.some(isXlsxVisualizationExportDefinition) ?? false;
};

export const isXlsxVisualizationExportDefinition = (
    exportDefinition: IExportDefinitionMetadataObject | IExportDefinitionMetadataObjectDefinition | undefined,
) => {
    if (!exportDefinition) {
        return false;
    }

    return (
        isExportDefinitionVisualizationObjectRequestPayload(exportDefinition.requestPayload) &&
        exportDefinition.requestPayload.format === "XLSX"
    );
};

type ExportDefinitionSubset = Pick<IExportDefinitionMetadataObjectDefinition, "requestPayload" | "title">;

const sortByFormat = (a: ExportDefinitionSubset, b: ExportDefinitionSubset) =>
    a.requestPayload.format.localeCompare(b.requestPayload.format);

export const areAutomationsEqual = (
    originalAutomation: IAutomationMetadataObjectDefinition,
    updatedAutomation: IAutomationMetadataObjectDefinition,
) => {
    const automationWithoutExportDefinitions = _omit(updatedAutomation, "exportDefinitions");
    const origAutomationWithoutExportDefinitions = _omit(originalAutomation, "exportDefinitions");

    // We only want to compare requestPayload and title of exportDefinitions, rest may be omitted as it is just arbitrary
    // metadata that is not relevant for the comparison and causes false positive results when comparing new and old def.
    // Sorting is done just to avoid false positive result of different order of export definitions.
    const automationExportDefinitions = updatedAutomation.exportDefinitions
        ?.map((exportDefinition) => pick(exportDefinition, ["requestPayload", "title"]))
        .sort(sortByFormat);
    const origAutomationExportDefinitions = originalAutomation.exportDefinitions
        ?.map((exportDefinition) => pick(exportDefinition, ["requestPayload", "title"]))
        .sort(sortByFormat);

    return (
        _isEqual(automationWithoutExportDefinitions, origAutomationWithoutExportDefinitions) &&
        _isEqual(automationExportDefinitions, origAutomationExportDefinitions)
    );
};

export const convertUserToAutomationRecipient = (user: IUser): IAutomationRecipient => {
    return {
        id: user.login,
        email: user.email,
        // a schedule's creator comes with a first and last name only
        name: user.fullName ?? ([user.firstName, user.lastName].filter(Boolean).join(" ") || undefined),
        type: "user",
    };
};

export const convertExternalRecipientToAutomationRecipient = (
    externalRecipient: string,
): IAutomationRecipient => {
    return {
        id: externalRecipient,
        email: externalRecipient,
        name: externalRecipient,
        type: "externalUser",
    };
};
