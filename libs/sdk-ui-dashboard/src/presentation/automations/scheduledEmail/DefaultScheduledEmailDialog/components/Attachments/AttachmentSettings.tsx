// (C) 2025-2026 GoodData Corporation

import { type ReactElement, type Ref, useId, useMemo, useState } from "react";

import { FormattedMessage, useIntl } from "react-intl";

import {
    type IExportDefinitionVisualizationObjectSettings,
    getCsvDelimiterState,
    getCsvDelimiterValidationError,
    getCsvDelimiterValue,
} from "@gooddata/sdk-model";
import {
    Button,
    ContentDivider,
    CsvDelimiterPicker,
    Dropdown,
    DropdownButton,
    type IAlignPoint,
    type IUiMenuInteractiveItem,
    UiIcon,
    UiMenu,
    isEscapeKey,
} from "@gooddata/sdk-ui-kit";

import { AUTOMATION_ATTACHMENT_SETTINGS_DIALOG_TITLE_ID } from "../../../../../constants/automations.js";
import { type PdfPageSize } from "../../../utils/pdfPageSize.js";

const DROPDOWN_ALIGN_POINTS: IAlignPoint[] = [
    {
        align: "bc tc",
        offset: { x: 0, y: 0 },
    },
    {
        align: "tc bc",
        offset: { x: 0, y: 0 },
    },
];

const OVERLAY_POSITION_TYPE = "sameAsTarget";
const CLOSE_ON_PARENT_SCROLL = true;

const DEFAULT_PDF_PAGE_SIZE: PdfPageSize = "A4";
const DEFAULT_PDF_PAGE_ORIENTATION: PdfPageOrientation = "PORTRAIT";
const DEFAULT_PDF_ORIENTATION: PdfOrientation = "portrait";

type PdfPageOrientation = "PORTRAIT" | "LANDSCAPE";
type PdfOrientation = NonNullable<IExportDefinitionVisualizationObjectSettings["orientation"]>;

/**
 * A format with export settings.
 */
export type IAttachmentSettingsType = "XLSX" | "PDF_TABULAR" | "CSV" | "CSV_RAW";

export interface IAttachmentSettingsProps {
    type: IAttachmentSettingsType;
    settings: IExportDefinitionVisualizationObjectSettings;
    onSettingsChange: (settings: IExportDefinitionVisualizationObjectSettings) => void;
    inheritedCsvDelimiter?: string;
}

type PageSizeMenuData = { interactive: PdfPageSize };
type OrientationMenuData = { interactive: PdfPageOrientation };

const mapLegacyOrientationToPageOrientation = (
    orientation?: PdfOrientation,
): PdfPageOrientation | undefined => {
    if (orientation === "portrait") {
        return "PORTRAIT";
    }
    if (orientation === "landscape") {
        return "LANDSCAPE";
    }
    return undefined;
};

const mapPageOrientationToLegacyOrientation = (
    orientation?: PdfPageOrientation,
): PdfOrientation | undefined => {
    if (orientation === "LANDSCAPE") {
        return "landscape";
    }
    if (orientation === "PORTRAIT") {
        return "portrait";
    }
    return undefined;
};

/**
 * State of the settings form of one format: the edited values, whether they can be saved, and the
 * settings they make.
 */
export interface IAttachmentSettingsForm {
    type: IAttachmentSettingsType;
    mergeHeaders: boolean;
    setMergeHeaders: (value: boolean) => void;
    exportInfo: boolean;
    setExportInfo: (value: boolean) => void;
    pageSize: PdfPageSize;
    setPageSize: (value: PdfPageSize) => void;
    pageOrientation: PdfPageOrientation;
    setPageOrientation: (value: PdfPageOrientation) => void;
    csvDelimiterValue: ReturnType<typeof getCsvDelimiterState>;
    setCsvDelimiterValue: (value: ReturnType<typeof getCsvDelimiterState>) => void;
    csvValidationError: ReturnType<typeof getCsvDelimiterValidationError>;
    isSaveDisabled: boolean;
    getSettings: () => IExportDefinitionVisualizationObjectSettings;
    reset: () => void;
}

/**
 * The settings form state of one format, seeded from its current settings.
 */
export function useAttachmentSettingsForm(
    type: IAttachmentSettingsType,
    settings: IExportDefinitionVisualizationObjectSettings,
): IAttachmentSettingsForm {
    const isPdfTabular = type === "PDF_TABULAR";
    const isCsv = type === "CSV" || type === "CSV_RAW";
    const legacyOrientation = settings.orientation;
    const legacyPageOrientation = mapLegacyOrientationToPageOrientation(legacyOrientation);
    const resolvedDefaultPageSize = settings.pageSize ?? DEFAULT_PDF_PAGE_SIZE;
    const resolvedCsvState = getCsvDelimiterState(settings.delimiter);
    const [mergeHeaders, setMergeHeaders] = useState(settings.mergeHeaders ?? true);
    const [exportInfo, setExportInfo] = useState(settings.exportInfo ?? true);
    const [pageSize, setPageSize] = useState(resolvedDefaultPageSize);
    const [pageOrientation, setPageOrientation] = useState(
        legacyPageOrientation ?? DEFAULT_PDF_PAGE_ORIENTATION,
    );
    const [csvDelimiterValue, setCsvDelimiterValue] = useState(resolvedCsvState);

    const reset = () => {
        const nextCsvState = getCsvDelimiterState(settings.delimiter);
        setMergeHeaders(settings.mergeHeaders ?? true);
        setExportInfo(settings.exportInfo ?? true);
        setPageSize(resolvedDefaultPageSize);
        setPageOrientation(legacyPageOrientation ?? DEFAULT_PDF_PAGE_ORIENTATION);
        setCsvDelimiterValue(nextCsvState);
    };

    const isPdfSettingsDirty =
        pageSize !== resolvedDefaultPageSize ||
        (mapPageOrientationToLegacyOrientation(pageOrientation) ?? DEFAULT_PDF_ORIENTATION) !==
            (legacyOrientation ?? DEFAULT_PDF_ORIENTATION) ||
        exportInfo !== (settings.exportInfo ?? true);
    const isXlsxSettingsDirty =
        mergeHeaders !== (settings.mergeHeaders ?? true) || exportInfo !== (settings.exportInfo ?? true);
    const selectedDelimiter = getCsvDelimiterValue(
        csvDelimiterValue.selectedPreset,
        csvDelimiterValue.customDelimiter,
    );
    const csvValidationError =
        csvDelimiterValue.selectedPreset === "custom"
            ? getCsvDelimiterValidationError(csvDelimiterValue.customDelimiter)
            : undefined;
    const isCsvSettingsDirty = selectedDelimiter !== settings.delimiter;
    const isSettingsDirty = isPdfTabular
        ? isPdfSettingsDirty
        : isCsv
          ? isCsvSettingsDirty
          : isXlsxSettingsDirty;
    const isSaveDisabled =
        !isSettingsDirty ||
        (isCsv &&
            (csvDelimiterValue.selectedPreset === "custom"
                ? !csvDelimiterValue.customDelimiter || Boolean(csvValidationError)
                : false));

    const getSettings = (): IExportDefinitionVisualizationObjectSettings => {
        if (isPdfTabular) {
            return {
                pageSize,
                exportInfo,
                orientation:
                    mapPageOrientationToLegacyOrientation(pageOrientation) ?? DEFAULT_PDF_ORIENTATION,
            };
        }
        if (isCsv) {
            return { ...settings, delimiter: selectedDelimiter };
        }
        return { mergeHeaders, exportInfo };
    };

    return {
        type,
        mergeHeaders,
        setMergeHeaders,
        exportInfo,
        setExportInfo,
        pageSize,
        setPageSize,
        pageOrientation,
        setPageOrientation,
        csvDelimiterValue,
        setCsvDelimiterValue,
        csvValidationError,
        isSaveDisabled,
        getSettings,
        reset,
    };
}

/**
 * The title of the settings of one format.
 */
export function useAttachmentSettingsLabel(type: IAttachmentSettingsType): string {
    const intl = useIntl();
    if (type === "PDF_TABULAR") {
        return intl.formatMessage({ id: "dialogs.export.pdf.headline" });
    }
    if (type === "CSV" || type === "CSV_RAW") {
        return intl.formatMessage({
            id: "dialogs.schedule.management.attachments.csv.settings",
            defaultMessage: "CSV options",
        });
    }
    return intl.formatMessage({ id: "dialogs.schedule.management.attachments.xlsx.settings" });
}

/**
 * The fields of the settings form of one format.
 */
export function AttachmentSettingsFields({
    form,
    onEnterKeyPress,
    inheritedCsvDelimiter,
}: {
    form: IAttachmentSettingsForm;
    /**
     * Saves the form from the CSV delimiter input; undefined while it cannot be saved.
     */
    onEnterKeyPress?: () => void;
    /**
     * CSV delimiter shown next to the "Inherit" option of the CSV delimiter picker.
     */
    inheritedCsvDelimiter?: string;
}): ReactElement {
    const intl = useIntl();
    const {
        type,
        mergeHeaders,
        setMergeHeaders,
        exportInfo,
        setExportInfo,
        pageSize,
        setPageSize,
        pageOrientation,
        setPageOrientation,
        csvDelimiterValue,
        setCsvDelimiterValue,
        csvValidationError,
    } = form;
    const pageSizeDropdownButtonId = useId();
    const pageSizeMenuId = useId();
    const orientationDropdownButtonId = useId();
    const orientationMenuId = useId();

    const pageSizeMenuItems = useMemo<IUiMenuInteractiveItem<PageSizeMenuData>[]>(
        () => [
            {
                type: "interactive",
                id: "A3",
                stringTitle: intl.formatMessage({ id: "dialogs.export.pdf.pageSize.option.a3" }),
                data: "A3",
            },
            {
                type: "interactive",
                id: "A4",
                stringTitle: intl.formatMessage({ id: "dialogs.export.pdf.pageSize.option.a4" }),
                data: "A4",
            },
            {
                type: "interactive",
                id: "Letter",
                stringTitle: intl.formatMessage({ id: "dialogs.export.pdf.pageSize.option.letter" }),
                data: "LETTER",
            },
        ],
        [intl],
    );

    const orientationMenuItems = useMemo<IUiMenuInteractiveItem<OrientationMenuData>[]>(
        () => [
            {
                type: "interactive",
                id: "Portrait",
                stringTitle: intl.formatMessage({ id: "dialogs.export.pdf.pageOrientation.option.portrait" }),
                data: "PORTRAIT",
            },
            {
                type: "interactive",
                id: "Landscape",
                stringTitle: intl.formatMessage({
                    id: "dialogs.export.pdf.pageOrientation.option.landscape",
                }),
                data: "LANDSCAPE",
            },
        ],
        [intl],
    );

    const isPdfTabular = type === "PDF_TABULAR";
    const isCsv = type === "CSV" || type === "CSV_RAW";

    return (
        <>
            {isPdfTabular ? (
                <>
                    <div className="gd-input gd-pdf-export-dialog-item">
                        <label className="gd-label" htmlFor={pageSizeDropdownButtonId}>
                            <FormattedMessage id="dialogs.export.pdf.pageSize" />
                        </label>
                        <Dropdown
                            fullscreenOnMobile={false}
                            renderButton={({ isOpen, toggleDropdown }) => (
                                <DropdownButton
                                    id={pageSizeDropdownButtonId}
                                    value={
                                        pageSizeMenuItems.find((item) => item.data === pageSize)?.stringTitle
                                    }
                                    isOpen={isOpen}
                                    onClick={toggleDropdown}
                                    accessibilityConfig={{
                                        ariaHaspopup: "true",
                                        ariaExpanded: isOpen,
                                        ...(isOpen
                                            ? {
                                                  ariaControls: `pdf-page-size-menu-${pageSizeMenuId}`,
                                              }
                                            : {}),
                                    }}
                                    isFullWidth
                                />
                            )}
                            renderBody={({ closeDropdown: closePageSizeDropdown }) => (
                                <UiMenu<PageSizeMenuData>
                                    items={pageSizeMenuItems.map((item) => ({
                                        ...item,
                                        isSelected: pageSize === item.data,
                                    }))}
                                    onSelect={(item) => {
                                        setPageSize(item.data);
                                    }}
                                    onClose={closePageSizeDropdown}
                                    shouldCloseOnSelect
                                    ariaAttributes={{
                                        "aria-label": intl.formatMessage({
                                            id: "dialogs.export.pdf.pageSize",
                                        }),
                                        id: `pdf-page-size-menu-${pageSizeMenuId}`,
                                    }}
                                    maxWidth={150}
                                />
                            )}
                            autofocusOnOpen
                        />
                    </div>
                    <div className="gd-input gd-pdf-export-dialog-item">
                        <label className="gd-label" htmlFor={orientationDropdownButtonId}>
                            <FormattedMessage id="dialogs.export.pdf.pageOrientation" />
                        </label>
                        <Dropdown
                            fullscreenOnMobile={false}
                            renderButton={({ isOpen, toggleDropdown }) => (
                                <DropdownButton
                                    id={orientationDropdownButtonId}
                                    value={
                                        orientationMenuItems.find((item) => item.data === pageOrientation)
                                            ?.stringTitle
                                    }
                                    isOpen={isOpen}
                                    onClick={toggleDropdown}
                                    accessibilityConfig={{
                                        ariaHaspopup: "true",
                                        ariaExpanded: isOpen,
                                        ...(isOpen
                                            ? {
                                                  ariaControls: `pdf-orientation-menu-${orientationMenuId}`,
                                              }
                                            : {}),
                                    }}
                                    isFullWidth
                                />
                            )}
                            renderBody={({ closeDropdown: closeOrientationDropdown }) => (
                                <UiMenu<OrientationMenuData>
                                    items={orientationMenuItems.map((item) => ({
                                        ...item,
                                        isSelected: pageOrientation === item.data,
                                    }))}
                                    onSelect={(item) => {
                                        setPageOrientation(item.data);
                                    }}
                                    onClose={closeOrientationDropdown}
                                    shouldCloseOnSelect
                                    ariaAttributes={{
                                        "aria-label": intl.formatMessage({
                                            id: "dialogs.export.pdf.pageOrientation",
                                        }),
                                        id: `pdf-orientation-menu-${orientationMenuId}`,
                                    }}
                                    maxWidth={150}
                                />
                            )}
                            autofocusOnOpen
                        />
                    </div>
                    <label className="input-checkbox-label">
                        <input
                            type="checkbox"
                            className="input-checkbox"
                            onChange={() => setExportInfo(!exportInfo)}
                            checked={exportInfo}
                        />
                        <span className="input-label-text">
                            <FormattedMessage id="dialogs.export.pdf.includePageExportInfo" />
                        </span>
                    </label>
                </>
            ) : isCsv ? (
                <div className="gd-attachment-settings-dropdown-item">
                    <CsvDelimiterPicker
                        value={csvDelimiterValue}
                        onChange={setCsvDelimiterValue}
                        validationError={csvValidationError}
                        label={intl.formatMessage({
                            id: "dialogs.export.csv.delimiter",
                            defaultMessage: "CSV delimiter",
                        })}
                        onEnterKeyPress={onEnterKeyPress}
                        inheritedDelimiter={inheritedCsvDelimiter}
                    />
                </div>
            ) : (
                <>
                    <label className="input-checkbox-label">
                        <input
                            type="checkbox"
                            className="input-checkbox"
                            onChange={() => setMergeHeaders(!mergeHeaders)}
                            checked={mergeHeaders}
                        />
                        <span className="input-label-text">
                            <FormattedMessage id="dialogs.schedule.management.attachments.cells.merged" />
                        </span>
                    </label>
                    <label className="input-checkbox-label">
                        <input
                            type="checkbox"
                            className="input-checkbox"
                            onChange={() => setExportInfo(!exportInfo)}
                            checked={exportInfo}
                        />
                        <span className="input-label-text">
                            <FormattedMessage id="dialogs.schedule.management.attachments.exportInfo" />
                        </span>
                    </label>
                </>
            )}
        </>
    );
}

/**
 * The settings button of one format and its settings dropdown.
 */
export function AttachmentSettings({
    type,
    settings,
    onSettingsChange,
    inheritedCsvDelimiter,
}: IAttachmentSettingsProps) {
    const intl = useIntl();
    const isCsv = type === "CSV" || type === "CSV_RAW";
    const form = useAttachmentSettingsForm(type, settings);
    const { isSaveDisabled, getSettings, reset } = form;
    const settingsLabel = useAttachmentSettingsLabel(type);

    return (
        <Dropdown
            closeOnParentScroll={CLOSE_ON_PARENT_SCROLL}
            overlayPositionType={OVERLAY_POSITION_TYPE}
            alignPoints={DROPDOWN_ALIGN_POINTS}
            autofocusOnOpen
            onOpenStateChanged={(isOpen) => {
                if (!isOpen) {
                    reset();
                }
            }}
            renderButton={({ toggleDropdown, buttonRef }) => (
                <button
                    className="gd-attachment-chip-button"
                    onClick={toggleDropdown}
                    ref={buttonRef as Ref<HTMLButtonElement>}
                    aria-label={settingsLabel}
                >
                    <UiIcon type="settings" size={14} color="complementary-8" />
                </button>
            )}
            renderBody={({ closeDropdown }) => (
                <div
                    className={`gd-attachment-settings-dropdown${isCsv ? " gd-attachment-settings-dropdown--csv" : ""}`}
                    role="dialog"
                    aria-labelledby={AUTOMATION_ATTACHMENT_SETTINGS_DIALOG_TITLE_ID}
                    onKeyDown={(e) => {
                        if (isEscapeKey(e)) {
                            e.stopPropagation();
                            closeDropdown();
                        }
                    }}
                >
                    <h3 className="gd-list-title" id={AUTOMATION_ATTACHMENT_SETTINGS_DIALOG_TITLE_ID}>
                        {settingsLabel}
                    </h3>
                    <span className="gd-close-button">
                        <Button
                            className="gd-button-link gd-button-icon-only gd-icon-cross s-dialog-close-button"
                            value=""
                            onClick={closeDropdown}
                            accessibilityConfig={{
                                ariaLabel: intl.formatMessage({ id: "close" }),
                                ariaDescribedBy: AUTOMATION_ATTACHMENT_SETTINGS_DIALOG_TITLE_ID,
                            }}
                        />
                    </span>
                    <div className="gd-attachment-settings-dropdown-content">
                        <AttachmentSettingsFields
                            form={form}
                            inheritedCsvDelimiter={inheritedCsvDelimiter}
                            onEnterKeyPress={
                                isSaveDisabled
                                    ? undefined
                                    : () => {
                                          onSettingsChange(getSettings());
                                          closeDropdown();
                                      }
                            }
                        />
                    </div>
                    <ContentDivider className="gd-divider-without-margin" />
                    <div className="gd-attachment-settings-dropdown-footer">
                        <Button
                            value={intl.formatMessage({ id: "cancel" })}
                            className="gd-button-secondary"
                            onClick={closeDropdown}
                        />
                        <Button
                            value={intl.formatMessage({ id: "save" })}
                            className="gd-button-action"
                            onClick={() => {
                                onSettingsChange(getSettings());
                                closeDropdown();
                            }}
                            disabled={isSaveDisabled}
                        />
                    </div>
                </div>
            )}
        />
    );
}
