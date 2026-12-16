// (C) 2026 GoodData Corporation

import { type ReactElement, useEffect, useRef, useState } from "react";

import { FormattedMessage, useIntl } from "react-intl";

import { type IExportTemplate } from "@gooddata/sdk-model";
import { Button, ContentDivider, Message, UiIconButton } from "@gooddata/sdk-ui-kit";
import { _isEqual } from "@gooddata/util";

import {
    type IScheduledEmailDialogAttachment,
    type IScheduledEmailDialogAttachmentChange,
    type IScheduledEmailDialogAttachmentSettings,
    type IScheduledEmailDialogAttachmentTemplateIds,
    type ScheduledEmailDialogAttachmentFormat,
} from "../../../types.js";

import { getAttachmentFormatLabel } from "./attachmentPillLabels.js";
import {
    AttachmentSettingsFields,
    type IAttachmentSettingsType,
    useAttachmentSettingsForm,
} from "./AttachmentSettings.js";
import { attachmentIcons } from "./AttachmentsSelect.js";
import {
    SlidesTemplateRadioGroup,
    getTemplateId,
    hasSlidesTemplateChoice,
} from "./SlidesTemplateSettings.js";

type SlidesTemplateFormat = keyof IScheduledEmailDialogAttachmentTemplateIds;

type FormatSettingsKind =
    | { kind: "settings"; type: IAttachmentSettingsType }
    | { kind: "template"; format: SlidesTemplateFormat };

const SETTINGS_FORMATS: ScheduledEmailDialogAttachmentFormat[] = ["XLSX", "PDF_TABULAR", "CSV", "CSV_RAW"];

function getFormatSettingsKind(
    attachment: IScheduledEmailDialogAttachment,
    format: ScheduledEmailDialogAttachmentFormat,
    exportTemplates: IExportTemplate[] | undefined,
): FormatSettingsKind | undefined {
    if (SETTINGS_FORMATS.includes(format)) {
        return { kind: "settings", type: format as IAttachmentSettingsType };
    }
    const templateFormats: ScheduledEmailDialogAttachmentFormat[] =
        attachment.type === "dashboard" ? ["PPTX", "PDF_SLIDES"] : ["PPTX", "PDF"];
    if (templateFormats.includes(format) && hasSlidesTemplateChoice(exportTemplates)) {
        return { kind: "template", format: format as SlidesTemplateFormat };
    }
    return undefined;
}

export interface IAttachmentFormatsPopoverProps {
    attachment: IScheduledEmailDialogAttachment;
    exportTemplates?: IExportTemplate[];
    inheritedCsvDelimiter?: string;
    /**
     * Prefix of the element ids of the popover; the format checkboxes are `<idPrefix>-format-<format>`.
     */
    idPrefix: string;
    /**
     * Attributes of the popover's dialog element given by its dropdown.
     */
    ariaAttributes?: { id: string };
    onApply: (change: IScheduledEmailDialogAttachmentChange) => void;
    onClose: () => void;
}

/**
 * Id of the checkbox of a format in the Formats popover.
 */
export function getFormatCheckboxId(idPrefix: string, format: ScheduledEmailDialogAttachmentFormat): string {
    return `${idPrefix}-format-${format}`;
}

const getSettingsButtonId = (idPrefix: string, format: ScheduledEmailDialogAttachmentFormat) =>
    `${idPrefix}-settings-${format}`;

/**
 * The Formats popover of one attachment: its formats with their settings. The changes apply to the
 * schedule only by Add.
 */
export function AttachmentFormatsPopover({
    attachment,
    exportTemplates,
    inheritedCsvDelimiter,
    idPrefix,
    ariaAttributes,
    onApply,
    onClose,
}: IAttachmentFormatsPopoverProps): ReactElement {
    const intl = useIntl();
    const { selectableFormats, formats, type, title } = attachment;
    const initialChecked = selectableFormats.filter((format) => formats.includes(format));
    const [checked, setChecked] = useState<ScheduledEmailDialogAttachmentFormat[]>(initialChecked);
    const [pendingSettings, setPendingSettings] = useState<IScheduledEmailDialogAttachmentSettings>({});
    const [pendingTemplateIds, setPendingTemplateIds] = useState<IScheduledEmailDialogAttachmentTemplateIds>(
        {},
    );
    const [settingsFormat, setSettingsFormat] = useState<ScheduledEmailDialogAttachmentFormat>();
    const settingsButtonToFocus = useRef<ScheduledEmailDialogAttachmentFormat>(undefined);

    useEffect(() => {
        if (!settingsFormat && settingsButtonToFocus.current) {
            document.getElementById(getSettingsButtonId(idPrefix, settingsButtonToFocus.current))?.focus();
            settingsButtonToFocus.current = undefined;
        }
    }, [settingsFormat, idPrefix]);

    const effectiveSettings = (format: IAttachmentSettingsType) =>
        pendingSettings[format] ?? attachment.settings[format];
    const effectiveTemplateId = (format: SlidesTemplateFormat) =>
        Object.hasOwn(pendingTemplateIds, format)
            ? pendingTemplateIds[format]
            : attachment.slidesTemplateIds[format];

    const changedSettings = Object.fromEntries(
        Object.entries(pendingSettings).filter(
            ([format, settings]) =>
                checked.includes(format as ScheduledEmailDialogAttachmentFormat) &&
                !_isEqual(settings, attachment.settings[format as IAttachmentSettingsType]),
        ),
    ) as IScheduledEmailDialogAttachmentSettings;
    const changedTemplateIds = Object.fromEntries(
        Object.entries(pendingTemplateIds).filter(
            ([format, templateId]) =>
                checked.includes(format as ScheduledEmailDialogAttachmentFormat) &&
                templateId !== attachment.slidesTemplateIds[format as SlidesTemplateFormat],
        ),
    ) as IScheduledEmailDialogAttachmentTemplateIds;
    const isDirty =
        !_isEqual([...checked].sort(), [...initialChecked].sort()) ||
        Object.keys(changedSettings).length > 0 ||
        Object.keys(changedTemplateIds).length > 0;
    const isNoneChecked = checked.length === 0;

    const toggleFormat = (format: ScheduledEmailDialogAttachmentFormat) => {
        setChecked((current) =>
            current.includes(format)
                ? current.filter((item) => item !== format)
                : selectableFormats.filter((item) => item === format || current.includes(item)),
        );
    };

    const checkFormat = (format: ScheduledEmailDialogAttachmentFormat) => {
        setChecked((current) =>
            current.includes(format)
                ? current
                : selectableFormats.filter((item) => item === format || current.includes(item)),
        );
    };

    const closeSettings = (format: ScheduledEmailDialogAttachmentFormat) => {
        settingsButtonToFocus.current = format;
        setSettingsFormat(undefined);
    };

    const apply = () => {
        const hiddenFormats = formats.filter((format) => !selectableFormats.includes(format));
        onApply({
            formats: [...checked, ...hiddenFormats],
            settings: Object.keys(changedSettings).length > 0 ? changedSettings : undefined,
            slidesTemplateIds: Object.keys(changedTemplateIds).length > 0 ? changedTemplateIds : undefined,
        });
    };

    const dialogLabel = intl.formatMessage({ id: "scheduledEmail.attachments.formats.ariaLabel" }, { title });
    const closeButton = (
        <span className="gd-close-button">
            <Button
                className="gd-button-link gd-button-icon-only gd-icon-cross s-dialog-close-button"
                value=""
                onClick={onClose}
                accessibilityConfig={{ ariaLabel: intl.formatMessage({ id: "close" }) }}
            />
        </span>
    );

    const settingsKind = settingsFormat
        ? getFormatSettingsKind(attachment, settingsFormat, exportTemplates)
        : undefined;
    if (settingsFormat && settingsKind) {
        const formatLabel = getAttachmentFormatLabel(intl, type, settingsFormat);
        return (
            <div
                {...ariaAttributes}
                className="gd-attachment-settings-dropdown gd-attachment-formats-popover s-attachment-formats-popover"
                role="dialog"
                aria-label={dialogLabel}
            >
                <div className="gd-list-title gd-attachment-formats-popover__header">
                    <UiIconButton
                        icon="chevronLeft"
                        size="xsmall"
                        variant="tertiary"
                        label={intl.formatMessage({ id: "scheduledEmail.attachments.formats.back" })}
                        onClick={() => closeSettings(settingsFormat)}
                        dataTestId="attachment-formats-back"
                    />
                    <h3 className="gd-attachment-formats-popover__title">{formatLabel}</h3>
                </div>
                {closeButton}
                {settingsKind.kind === "settings" ? (
                    <FormatSettingsView
                        key={settingsFormat}
                        type={settingsKind.type}
                        settings={effectiveSettings(settingsKind.type)}
                        inheritedCsvDelimiter={inheritedCsvDelimiter}
                        onCancel={() => closeSettings(settingsFormat)}
                        onSave={(settings) => {
                            setPendingSettings((current) => ({ ...current, [settingsKind.type]: settings }));
                            checkFormat(settingsFormat);
                            closeSettings(settingsFormat);
                        }}
                    />
                ) : (
                    <TemplateSettingsView
                        key={settingsFormat}
                        templates={exportTemplates ?? []}
                        templateId={effectiveTemplateId(settingsKind.format)}
                        label={formatLabel}
                        preselectFirst={checked.includes(settingsFormat)}
                        onCancel={() => closeSettings(settingsFormat)}
                        onSave={(templateId) => {
                            setPendingTemplateIds((current) => ({
                                ...current,
                                [settingsKind.format]: templateId,
                            }));
                            checkFormat(settingsFormat);
                            closeSettings(settingsFormat);
                        }}
                    />
                )}
            </div>
        );
    }

    return (
        <div
            {...ariaAttributes}
            className="gd-attachment-settings-dropdown gd-attachment-formats-popover s-attachment-formats-popover"
            role="dialog"
            aria-label={dialogLabel}
        >
            <h3 className="gd-list-title">
                <FormattedMessage id="scheduledEmail.attachments.formats.title" />
            </h3>
            {closeButton}
            <div className="gd-attachment-types-content">
                {selectableFormats.map((format) => {
                    const formatLabel = getAttachmentFormatLabel(intl, type, format);
                    const hasSettings = !!getFormatSettingsKind(attachment, format, exportTemplates);
                    return (
                        <div
                            className="gd-attachment-type-item gd-attachment-formats-popover__item"
                            key={format}
                        >
                            <label className="input-checkbox-label">
                                <input
                                    id={getFormatCheckboxId(idPrefix, format)}
                                    type="checkbox"
                                    className="input-checkbox"
                                    checked={checked.includes(format)}
                                    onChange={() => toggleFormat(format)}
                                />
                                <span className="input-label-text">
                                    <span className={`gd-attachment-type-label ${attachmentIcons[format]}`}>
                                        {formatLabel}
                                    </span>
                                </span>
                            </label>
                            {hasSettings ? (
                                <UiIconButton
                                    id={getSettingsButtonId(idPrefix, format)}
                                    icon="chevronRight"
                                    size="small"
                                    variant="tertiary"
                                    label={intl.formatMessage(
                                        { id: "scheduledEmail.attachments.formats.settings" },
                                        { format: formatLabel },
                                    )}
                                    onClick={() => setSettingsFormat(format)}
                                    dataTestId={`attachment-format-settings-${format}`}
                                />
                            ) : null}
                        </div>
                    );
                })}
                {isNoneChecked ? (
                    <Message type="warning" className="gd-attachment-formats-popover__warning">
                        {type === "dashboard" ? (
                            <FormattedMessage id="scheduledEmail.attachments.formats.warning.dashboard" />
                        ) : (
                            <FormattedMessage id="scheduledEmail.attachments.formats.warning.widget" />
                        )}
                    </Message>
                ) : null}
            </div>
            <ContentDivider className="gd-divider-without-margin" />
            <div className="gd-attachment-settings-dropdown-footer">
                <Button
                    value={intl.formatMessage({ id: "cancel" })}
                    className="gd-button-secondary"
                    onClick={onClose}
                />
                <Button
                    value={intl.formatMessage({ id: "scheduledEmail.attachments.formats.add" })}
                    className="gd-button-action s-attachment-formats-add"
                    onClick={apply}
                    disabled={!isDirty || isNoneChecked}
                />
            </div>
        </div>
    );
}

function useFocusFirstControl() {
    const contentRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const content = contentRef.current;
        const target =
            content?.querySelector<HTMLElement>("input[type='radio']:checked") ??
            content?.querySelector<HTMLElement>("input, button, select, textarea");
        target?.focus();
    }, []);
    return contentRef;
}

function FormatSettingsView({
    type,
    settings,
    inheritedCsvDelimiter,
    onCancel,
    onSave,
}: {
    type: IAttachmentSettingsType;
    settings: NonNullable<IScheduledEmailDialogAttachmentSettings[IAttachmentSettingsType]>;
    inheritedCsvDelimiter?: string;
    onCancel: () => void;
    onSave: (settings: NonNullable<IScheduledEmailDialogAttachmentSettings[IAttachmentSettingsType]>) => void;
}) {
    const intl = useIntl();
    const form = useAttachmentSettingsForm(type, settings);
    const contentRef = useFocusFirstControl();
    const save = () => onSave(form.getSettings());

    return (
        <>
            <div className="gd-attachment-settings-dropdown-content" ref={contentRef}>
                <AttachmentSettingsFields
                    form={form}
                    inheritedCsvDelimiter={inheritedCsvDelimiter}
                    onEnterKeyPress={form.isSaveDisabled ? undefined : save}
                />
            </div>
            <ContentDivider className="gd-divider-without-margin" />
            <div className="gd-attachment-settings-dropdown-footer">
                <Button
                    value={intl.formatMessage({ id: "cancel" })}
                    className="gd-button-secondary"
                    onClick={onCancel}
                />
                <Button
                    value={intl.formatMessage({ id: "save" })}
                    className="gd-button-action s-attachment-settings-save"
                    onClick={save}
                    disabled={form.isSaveDisabled}
                />
            </div>
        </>
    );
}

function TemplateSettingsView({
    templates,
    templateId,
    label,
    preselectFirst,
    onCancel,
    onSave,
}: {
    templates: IExportTemplate[];
    templateId: string | undefined;
    label: string;
    preselectFirst: boolean;
    onCancel: () => void;
    onSave: (templateId: string) => void;
}) {
    const intl = useIntl();
    const initialSelection =
        templateId ?? (preselectFirst && templates[0] ? getTemplateId(templates[0]) : undefined);
    const [selection, setSelection] = useState(initialSelection);
    const contentRef = useFocusFirstControl();

    return (
        <>
            <div className="gd-attachment-settings-dropdown-content" ref={contentRef}>
                <SlidesTemplateRadioGroup
                    templates={templates}
                    selectedTemplateId={selection}
                    onSelect={setSelection}
                    label={label}
                />
            </div>
            <ContentDivider className="gd-divider-without-margin" />
            <div className="gd-attachment-settings-dropdown-footer">
                <Button
                    value={intl.formatMessage({ id: "cancel" })}
                    className="gd-button-secondary"
                    onClick={onCancel}
                />
                <Button
                    value={intl.formatMessage({ id: "save" })}
                    className="gd-button-action s-attachment-settings-save"
                    onClick={() => {
                        if (selection) {
                            onSave(selection);
                        }
                    }}
                    disabled={!selection || selection === templateId}
                />
            </div>
        </>
    );
}
