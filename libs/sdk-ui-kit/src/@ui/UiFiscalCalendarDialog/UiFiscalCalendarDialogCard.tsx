// (C) 2026 GoodData Corporation

import { useEffect, useId, useMemo, useRef, useState } from "react";

import { useIntl } from "react-intl";

import { type DeclarativeDateGranularity, type IFiscalCalendar } from "@gooddata/sdk-model";

import { EditableLabel } from "../../EditableLabel/EditableLabel.js";
import { commonDialogMessages } from "../../locales.js";
import { bem } from "../@utils/bem.js";
import { UiButton } from "../UiButton/UiButton.js";
import { UiCheckbox } from "../UiCheckbox/UiCheckbox.js";
import { UiIcon } from "../UiIcon/UiIcon.js";
import { UiIconButton } from "../UiIconButton/UiIconButton.js";
import { UiLink } from "../UiLink/UiLink.js";
import { useUiDialogContext } from "../UiModalDialog/UiModalDialog.js";
import { UiSearchableSelect } from "../UiSearchableSelect/UiSearchableSelect.js";
import { UiSearchableSelectItem } from "../UiSearchableSelect/UiSearchableSelectItem.js";
import { UiSearchableSelectList } from "../UiSearchableSelect/UiSearchableSelectList.js";
import { UiSearchableSelectSearch } from "../UiSearchableSelect/UiSearchableSelectSearch.js";
import { UiTextInput } from "../UiTextInput/UiTextInput.js";
import { UiTooltip } from "../UiTooltip/UiTooltip.js";

import {
    FISCAL_CALENDAR_GRANULARITY_ROWS,
    FISCAL_CALENDAR_GROUP_TITLES,
    type IFiscalCalendarGranularityRow,
    getFiscalCalendarGranularityPreview,
} from "./fiscalCalendarGranularities.js";
import { fiscalCalendarDialogMessages as messages } from "./messages.js";
import { UiFiscalCalendarMappingCombobox } from "./UiFiscalCalendarMappingCombobox.js";

const { b, e } = bem("gd-ui-kit-fiscal-calendar-dialog");

const TABLE_VERSION = "v1";

const NO_SUGGESTIONS: string[] = [];

// Debounce for the table lookup while the schema is typed.
const TABLES_LOAD_DELAY_MS = 400;

/**
 * What the dialog is opened for. A viewed calendar cannot be changed or saved.
 *
 * @internal
 */
export type UiFiscalCalendarDialogMode = "create" | "edit" | "view";

/**
 * Data source a calendar table can be read from.
 *
 * @internal
 */
export interface IUiFiscalCalendarDataSource {
    id: string;
    title: string;
}

/**
 * @internal
 */
export interface IUiFiscalCalendarDialogCardProps {
    mode: UiFiscalCalendarDialogMode;
    /**
     * Calendar the form starts from; the form keeps its own state afterwards (remount with `key` to show
     * another). When creating, pass an empty name and no granularities: the name shows as "Untitled
     * calendar" and every row starts checked with its default prefix.
     */
    calendar: IFiscalCalendar;
    /** Data sources offered for the mapping. One that a calendar maps but is not listed shows by its id. */
    dataSources: IUiFiscalCalendarDataSource[];
    /**
     * Loads the schemata of a data source to suggest in the schema field, which accepts any text.
     * Nothing is suggested without it or when loading fails.
     */
    getSchemata?: (dataSourceId: string) => Promise<string[]>;
    /**
     * Loads the tables and views of a schema for the table dropdown, once a data source is chosen and the
     * schema has stopped changing.
     *
     * @remarks
     * The schema is the text of the schema field: multi-segment schemas are joined with a dot. A schema
     * whose own name contains a dot cannot be told apart from a nested one, so suggestions may be empty.
     */
    getTables?: (dataSourceId: string, schema: string) => Promise<string[]>;
    /** Granularities to offer, all fiscal ones when omitted. Rows keep the dialog's own order. */
    granularities?: DeclarativeDateGranularity[];
    /**
     * Derives the id of a new calendar from its name; called while creating only. Without it the
     * calendar keeps `calendar.id`.
     */
    generateId?: (name: string) => string;
    /** Fires with the whole calendar once the form is valid and the user saves. */
    onSave: (calendar: IFiscalCalendar) => void;
    onCancel: () => void;
    onClose: () => void;
    /** Shows the save button as pending and blocks the form. */
    isSaving?: boolean;
    /** Why the last save failed. */
    errorMessage?: string;
    /** Where "Learn about custom calendars" leads. Without it the link is not shown. */
    helpUrl?: string;
    dataTestId?: string;
}

interface IGranularityState {
    isEnabled: boolean;
    prefix: string;
}

interface IMappingState {
    key: number;
    dataSourceId: string | null;
    schema: string;
    table: string;
    version: string;
    /** Schema segments the mapping was opened with; kept while the schema text is not edited. */
    originalSchemaPath?: string[];
    originalSchema?: string;
}

/**
 * The schema text is its path segments joined with a dot; editing it splits it again. An untouched schema
 * keeps its stored segments.
 */
function getSchemaPath(mapping: IMappingState): string[] {
    if (mapping.originalSchemaPath && mapping.schema === mapping.originalSchema) {
        return mapping.originalSchemaPath;
    }
    return mapping.schema.split(".").map((segment) => segment.trim());
}

// A stored path with only the table keeps an empty schema until edited.
const hasSchema = (mapping: IMappingState) =>
    mapping.schema.trim() !== "" ||
    (mapping.originalSchemaPath?.length === 0 && mapping.schema === mapping.originalSchema);
const isSchemaValid = (mapping: IMappingState) => getSchemaPath(mapping).every((segment) => segment !== "");

function initialGranularities(
    calendar: IFiscalCalendar,
    rows: IFiscalCalendarGranularityRow[],
    isNew: boolean,
): Record<string, IGranularityState> {
    return Object.fromEntries(
        rows.map((row) => {
            const enabled = calendar.enabledGranularities.find((g) => g.granularity === row.granularity);
            return [
                row.granularity,
                {
                    isEnabled: isNew || enabled !== undefined || row.isRequired === true,
                    prefix: enabled?.prefix ?? row.defaultPrefix,
                },
            ];
        }),
    );
}

function initialMappings(calendar: IFiscalCalendar): IMappingState[] {
    const tables = calendar.definition.type === "custom" ? calendar.definition.dataSourceTables : {};
    const mappings = Object.entries(tables).map(([dataSourceId, { path, version }], key) => ({
        key,
        dataSourceId,
        schema: path.slice(0, -1).join("."),
        table: path.at(-1) ?? "",
        version,
        originalSchemaPath: path.slice(0, -1),
        originalSchema: path.slice(0, -1).join("."),
    }));
    return mappings.length > 0
        ? mappings
        : [{ key: 0, dataSourceId: null, schema: "", table: "", version: TABLE_VERSION }];
}

/**
 * Form of a fiscal calendar defined by a mapping table: its name, the granularities it enables with
 * their label prefixes, and the table to read in each data source. Rendered inside `UiModalDialog`;
 * `UiFiscalCalendarDialog` does that for you.
 *
 * @internal
 */
export function UiFiscalCalendarDialogCard({
    mode,
    calendar,
    dataSources,
    getSchemata,
    getTables,
    granularities,
    generateId,
    onSave,
    onCancel,
    onClose,
    isSaving = false,
    errorMessage,
    helpUrl,
    dataTestId,
}: IUiFiscalCalendarDialogCardProps) {
    const intl = useIntl();
    const untitledName = intl.formatMessage(messages.untitledName);
    const formId = useId();
    const dialogContext = useUiDialogContext();
    const isReadOnly = mode === "view";
    const isLocked = isReadOnly || isSaving;

    const rows = useMemo(
        () =>
            granularities
                ? FISCAL_CALENDAR_GRANULARITY_ROWS.filter((row) => granularities.includes(row.granularity))
                : FISCAL_CALENDAR_GRANULARITY_ROWS,
        [granularities],
    );

    const [name, setName] = useState(calendar.name);
    // Name text before it is confirmed; the generated id follows it.
    const [nameDraft, setNameDraft] = useState<string | null>(null);
    const [granularityState, setGranularityState] = useState(() =>
        initialGranularities(calendar, rows, mode === "create"),
    );
    const [mappings, setMappings] = useState(() => initialMappings(calendar));
    const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());

    const effectiveName = (nameDraft ?? name).trim() || untitledName;
    const id = mode === "create" && generateId ? generateId(effectiveName) : calendar.id;
    const touch = (field: string) => setTouched((prev) => new Set(prev).add(field));

    const updateGranularity = (granularity: string, change: Partial<IGranularityState>) =>
        setGranularityState((prev) => ({ ...prev, [granularity]: { ...prev[granularity], ...change } }));
    const updateMapping = (key: number, change: Partial<IMappingState>) =>
        setMappings((prev) => prev.map((m) => (m.key === key ? { ...m, ...change } : m)));

    // Schemata per data source; absent while loading or when they could not be loaded.
    const [schemata, setSchemata] = useState<Record<string, string[]>>({});
    const requestedSchemata = useRef(new Set<string>());
    const mappedDataSourceIds = [...new Set(mappings.map((m) => m.dataSourceId))].join("|");
    useEffect(() => {
        // no lookups in view mode
        if (!getSchemata || isLocked) {
            return;
        }
        mappedDataSourceIds
            .split("|")
            .filter((id) => id !== "" && !requestedSchemata.current.has(id))
            .forEach((id) => {
                requestedSchemata.current.add(id);
                getSchemata(id)
                    .then((names) => setSchemata((prev) => ({ ...prev, [id]: names })))
                    // allow a retry after a failure
                    .catch(() => requestedSchemata.current.delete(id));
            });
    }, [mappedDataSourceIds, getSchemata, isLocked]);

    // Tables per data source and schema, loaded once the schema has stopped changing.
    const [tables, setTables] = useState<Record<string, string[]>>({});
    const requestedTables = useRef(new Set<string>());
    const mappedSchemata = JSON.stringify(
        mappings
            .map((m) => [m.dataSourceId, m.schema.trim()] as const)
            .filter(([ds, schema]) => ds && schema),
    );
    useEffect(() => {
        if (!getTables || isLocked) {
            return;
        }
        const timer = setTimeout(() => {
            (JSON.parse(mappedSchemata) as [string, string][]).forEach(([dataSourceId, schema]) => {
                const key = JSON.stringify([dataSourceId, schema]);
                if (requestedTables.current.has(key)) {
                    return;
                }
                requestedTables.current.add(key);
                getTables(dataSourceId, schema)
                    .then((names) => setTables((prev) => ({ ...prev, [key]: names })))
                    // allow a retry after a failure
                    .catch(() => requestedTables.current.delete(key));
            });
        }, TABLES_LOAD_DELAY_MS);
        return () => clearTimeout(timer);
    }, [mappedSchemata, getTables, isLocked]);

    const usedDataSources = mappings.map((m) => m.dataSourceId);
    const isValid = mappings.every(
        (m) => m.dataSourceId !== null && hasSchema(m) && isSchemaValid(m) && m.table.trim() !== "",
    );

    const buildCalendar = (
        draftName: string,
        draftGranularities: Record<string, IGranularityState>,
        draftMappings: IMappingState[],
    ): IFiscalCalendar => ({
        ...calendar,
        id,
        name: draftName,
        enabledGranularities: [
            ...rows
                .filter((row) => draftGranularities[row.granularity].isEnabled)
                .map((row) => ({
                    granularity: row.granularity,
                    prefix: draftGranularities[row.granularity].prefix,
                })),
            // keeps stored granularities that have no row
            ...calendar.enabledGranularities.filter(
                (enabled) => !rows.some((row) => row.granularity === enabled.granularity),
            ),
        ],
        definition: {
            type: "custom",
            dataSourceTables: Object.fromEntries(
                draftMappings.map((m) => [
                    m.dataSourceId,
                    { path: [...getSchemaPath(m), m.table.trim()], version: m.version },
                ]),
            ),
        },
    });
    const currentCalendar = buildCalendar(effectiveName, granularityState, mappings);
    // Initial form state, to detect changes.
    const [initialCalendarJson] = useState(() =>
        JSON.stringify(
            buildCalendar(
                calendar.name.trim() || untitledName,
                initialGranularities(calendar, rows, mode === "create"),
                initialMappings(calendar),
            ),
        ),
    );
    const isChanged = JSON.stringify(currentCalendar) !== initialCalendarJson;

    const save = () => onSave(currentCalendar);

    const groups = Object.keys(FISCAL_CALENDAR_GROUP_TITLES) as IFiscalCalendarGranularityRow["group"][];

    return (
        <div className={b()} data-testid={dataTestId}>
            <div className={e("header")}>
                <UiIcon type="customCalendar" size={16} color="complementary-6" layout="block" />
                {isLocked ? (
                    <h2 id={dialogContext?.titleId} className={e("name")}>
                        {effectiveName}
                    </h2>
                ) : (
                    <>
                        {/* The dialog is named by its heading; the label next to it only edits that name. */}
                        <h2 id={dialogContext?.titleId} className={e("hidden")}>
                            {effectiveName}
                        </h2>
                        <EditableLabel
                            className={e("name", { editable: true })}
                            value={name}
                            placeholder={untitledName}
                            ariaLabel={intl.formatMessage(messages.nameLabel)}
                            autocomplete="off"
                            isEditableLabelWidthBasedOnText
                            onChange={setNameDraft}
                            onSubmit={(value) => {
                                setName(value);
                                setNameDraft(null);
                            }}
                            onCancel={() => setNameDraft(null)}
                        />
                    </>
                )}
                <span className={e("id")}>{intl.formatMessage(messages.calendarId, { id })}</span>
                <span className={e("close")}>
                    <UiIconButton
                        icon="cross"
                        variant="tertiary"
                        size="medium"
                        label={intl.formatMessage(commonDialogMessages.close)}
                        onClick={onClose}
                    />
                </span>
            </div>

            <div className={e("content")}>
                {/* Only the granularities scroll; the data mapping and the buttons stay in view. */}
                <section className={e("section", { scrollable: true })}>
                    <div className={e("section-heading")}>
                        <h3 className={e("section-title")}>
                            {intl.formatMessage(messages.granularitiesTitle)}
                        </h3>
                        <UiTooltip
                            arrowPlacement="top-start"
                            triggerBy={["hover", "focus"]}
                            anchor={
                                <UiIconButton
                                    icon="question"
                                    variant="bare"
                                    size="xsmall"
                                    label={intl.formatMessage(messages.granularitiesHelpLabel)}
                                />
                            }
                            content={intl.formatMessage(messages.granularitiesHelp)}
                        />
                        <span className={e("section-rule")} role="separator" />
                    </div>
                    <div className={e("groups")}>
                        {groups.map((group) => {
                            // the view mode lists only the enabled granularities
                            const groupRows = rows.filter(
                                (row) =>
                                    row.group === group &&
                                    (!isReadOnly || granularityState[row.granularity]?.isEnabled),
                            );
                            if (groupRows.length === 0) {
                                return null;
                            }
                            return (
                                <div
                                    key={group}
                                    className={e("group")}
                                    role="group"
                                    aria-label={intl.formatMessage(FISCAL_CALENDAR_GROUP_TITLES[group])}
                                >
                                    <div className={e("label")}>
                                        {intl.formatMessage(FISCAL_CALENDAR_GROUP_TITLES[group])}
                                    </div>
                                    <div className={e("rows")}>
                                        {groupRows.map((row) => {
                                            const state = granularityState[row.granularity];
                                            return (
                                                <div key={row.granularity} className={e("row")}>
                                                    <div className={e("row-title")}>
                                                        {row.isRequired ? (
                                                            intl.formatMessage(row.title)
                                                        ) : (
                                                            <UiCheckbox
                                                                id={`${formId}-${row.granularity}`}
                                                                label={intl.formatMessage(row.title)}
                                                                checked={state.isEnabled}
                                                                disabled={isLocked}
                                                                onChange={(event) =>
                                                                    updateGranularity(row.granularity, {
                                                                        isEnabled: event.target.checked,
                                                                    })
                                                                }
                                                            />
                                                        )}
                                                    </div>
                                                    {state.isEnabled ? (
                                                        <>
                                                            <div className={e("prefix")}>
                                                                <UiTextInput
                                                                    size="small"
                                                                    value={state.prefix}
                                                                    onChange={(prefix) =>
                                                                        updateGranularity(row.granularity, {
                                                                            prefix,
                                                                        })
                                                                    }
                                                                    disabled={isLocked}
                                                                    accessibilityConfig={{
                                                                        ariaLabel: intl.formatMessage(
                                                                            messages.prefixLabel,
                                                                            {
                                                                                title: intl.formatMessage(
                                                                                    row.title,
                                                                                ),
                                                                            },
                                                                        ),
                                                                    }}
                                                                />
                                                            </div>
                                                            <span className={e("preview")}>
                                                                {getFiscalCalendarGranularityPreview(
                                                                    row,
                                                                    state.prefix,
                                                                )}
                                                            </span>
                                                        </>
                                                    ) : null}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>

                <section className={e("section")}>
                    <div className={e("section-heading")}>
                        <h3 className={e("section-title")}>{intl.formatMessage(messages.mappingTitle)}</h3>
                        <span className={e("section-rule")} role="separator" />
                        {!isReadOnly && mappings.length < Math.max(dataSources.length, 1) ? (
                            <UiButton
                                label={intl.formatMessage(messages.mappingAdd)}
                                iconBefore="plus"
                                variant="popout"
                                size="medium"
                                isDisabled={isSaving}
                                onClick={() =>
                                    setMappings((prev) => [
                                        ...prev,
                                        {
                                            key: Math.max(...prev.map((m) => m.key)) + 1,
                                            dataSourceId: null,
                                            schema: "",
                                            table: "",
                                            version: TABLE_VERSION,
                                        },
                                    ])
                                }
                            />
                        ) : null}
                    </div>
                    <div className={e("mappings")}>
                        {mappings.map((mapping, index) => {
                            const fieldId = (field: string) => `${formId}-${field}-${mapping.key}`;
                            const schemaError =
                                touched.has(`schema-${mapping.key}`) &&
                                (!hasSchema(mapping) || !isSchemaValid(mapping));
                            const tableError =
                                touched.has(`table-${mapping.key}`) && mapping.table.trim() === "";
                            const available = dataSources.filter(
                                (ds) => ds.id === mapping.dataSourceId || !usedDataSources.includes(ds.id),
                            );
                            // a mapped data source missing from the list is shown by its id
                            const items =
                                mapping.dataSourceId &&
                                !dataSources.some((ds) => ds.id === mapping.dataSourceId)
                                    ? [
                                          { id: mapping.dataSourceId, title: mapping.dataSourceId },
                                          ...available,
                                      ]
                                    : available;
                            const dataSourceTitle =
                                dataSources.find((ds) => ds.id === mapping.dataSourceId)?.title ??
                                mapping.dataSourceId ??
                                "";
                            const schemaSuggestions =
                                (mapping.dataSourceId ? schemata[mapping.dataSourceId] : undefined) ??
                                NO_SUGGESTIONS;
                            const tableSuggestions =
                                tables[JSON.stringify([mapping.dataSourceId, mapping.schema.trim()])] ??
                                NO_SUGGESTIONS;
                            return (
                                <div
                                    key={mapping.key}
                                    className={e("mapping")}
                                    role="group"
                                    aria-label={intl.formatMessage(messages.mappingGroupLabel, {
                                        index: index + 1,
                                    })}
                                >
                                    <div className={e("mapping-fields")}>
                                        <div className={e("field")}>
                                            <span id={fieldId("ds")} className={e("label")}>
                                                {intl.formatMessage(messages.dataSource)}
                                            </span>
                                            <div className={e("field-control")}>
                                                {isLocked ? (
                                                    <UiTextInput
                                                        size="small"
                                                        value={dataSourceTitle}
                                                        onChange={() => {}}
                                                        disabled
                                                        accessibilityConfig={{
                                                            ariaLabelledBy: fieldId("ds"),
                                                        }}
                                                    />
                                                ) : (
                                                    <UiSearchableSelect<IUiFiscalCalendarDataSource>
                                                        accessibilityConfig={{
                                                            ariaLabelledBy: fieldId("ds"),
                                                        }}
                                                        title={intl.formatMessage(messages.dataSource)}
                                                        placeholder={intl.formatMessage(
                                                            messages.dataSourcePlaceholder,
                                                        )}
                                                        items={items}
                                                        value={mapping.dataSourceId}
                                                        onChange={(dataSourceId) => {
                                                            if (dataSourceId === mapping.dataSourceId) {
                                                                return;
                                                            }
                                                            // schema and table reset with the data source
                                                            updateMapping(mapping.key, {
                                                                dataSourceId,
                                                                schema: "",
                                                                table: "",
                                                                originalSchemaPath: undefined,
                                                                originalSchema: undefined,
                                                            });
                                                            setTouched((prev) => {
                                                                const next = new Set(prev);
                                                                next.delete(`schema-${mapping.key}`);
                                                                next.delete(`table-${mapping.key}`);
                                                                return next;
                                                            });
                                                        }}
                                                    >
                                                        <UiSearchableSelectSearch />
                                                        <UiSearchableSelectList<IUiFiscalCalendarDataSource>>
                                                            {(ds) => (
                                                                <UiSearchableSelectItem id={ds.id}>
                                                                    {ds.title}
                                                                </UiSearchableSelectItem>
                                                            )}
                                                        </UiSearchableSelectList>
                                                    </UiSearchableSelect>
                                                )}
                                            </div>
                                        </div>
                                        <div className={e("field")}>
                                            <span id={fieldId("schema")} className={e("label")}>
                                                {intl.formatMessage(messages.schema)}
                                            </span>
                                            <div className={e("field-control")}>
                                                {isLocked ? (
                                                    <UiTextInput
                                                        size="small"
                                                        value={mapping.schema}
                                                        onChange={() => {}}
                                                        disabled
                                                        accessibilityConfig={{
                                                            ariaLabelledBy: fieldId("schema"),
                                                        }}
                                                    />
                                                ) : (
                                                    <UiFiscalCalendarMappingCombobox
                                                        suggestions={schemaSuggestions}
                                                        value={mapping.schema}
                                                        onChange={(schema) =>
                                                            updateMapping(mapping.key, { schema })
                                                        }
                                                        onBlur={() => touch(`schema-${mapping.key}`)}
                                                        isError={schemaError}
                                                        accessibilityConfig={{
                                                            ariaLabelledBy: fieldId("schema"),
                                                            ariaDescribedBy: schemaError
                                                                ? fieldId("schema-error")
                                                                : undefined,
                                                        }}
                                                    />
                                                )}
                                                {schemaError ? (
                                                    <div id={fieldId("schema-error")} className={e("error")}>
                                                        {intl.formatMessage(
                                                            hasSchema(mapping)
                                                                ? messages.schemaInvalid
                                                                : messages.schemaRequired,
                                                        )}
                                                    </div>
                                                ) : null}
                                            </div>
                                        </div>
                                        <div className={e("field")}>
                                            <span id={fieldId("table")} className={e("label")}>
                                                {intl.formatMessage(messages.table)}
                                            </span>
                                            <div className={e("field-control")}>
                                                {isLocked ? (
                                                    <UiTextInput
                                                        size="small"
                                                        value={mapping.table}
                                                        onChange={() => {}}
                                                        disabled
                                                        accessibilityConfig={{
                                                            ariaLabelledBy: fieldId("table"),
                                                        }}
                                                    />
                                                ) : (
                                                    <UiFiscalCalendarMappingCombobox
                                                        suggestions={tableSuggestions}
                                                        value={mapping.table}
                                                        onChange={(table) =>
                                                            updateMapping(mapping.key, { table })
                                                        }
                                                        onBlur={() => touch(`table-${mapping.key}`)}
                                                        isError={tableError}
                                                        accessibilityConfig={{
                                                            ariaLabelledBy: fieldId("table"),
                                                            ariaDescribedBy: tableError
                                                                ? fieldId("table-error")
                                                                : undefined,
                                                        }}
                                                    />
                                                )}
                                                {tableError ? (
                                                    <div id={fieldId("table-error")} className={e("error")}>
                                                        {intl.formatMessage(messages.tableRequired)}
                                                    </div>
                                                ) : null}
                                            </div>
                                        </div>
                                    </div>
                                    {!isReadOnly && mappings.length > 1 ? (
                                        <UiIconButton
                                            icon="cross"
                                            size="small"
                                            variant="tertiary"
                                            label={intl.formatMessage(messages.mappingRemove, {
                                                index: index + 1,
                                            })}
                                            isDisabled={isSaving}
                                            onClick={() =>
                                                setMappings((prev) =>
                                                    prev.filter((m) => m.key !== mapping.key),
                                                )
                                            }
                                        />
                                    ) : null}
                                </div>
                            );
                        })}
                    </div>
                </section>

                {errorMessage ? (
                    <div className={e("error")} role="alert">
                        {errorMessage}
                    </div>
                ) : null}
            </div>

            <div className={e("footer")}>
                {helpUrl ? (
                    <span className={e("help")}>
                        <UiIcon type="question" size={14} color="complementary-6" layout="block" />
                        <UiLink variant="secondary" href={helpUrl} target="_blank" rel="noreferrer noopener">
                            {intl.formatMessage(messages.helpLink)}
                        </UiLink>
                    </span>
                ) : null}
                <div className={e("actions")}>
                    {isReadOnly ? (
                        <UiButton
                            label={intl.formatMessage(commonDialogMessages.close)}
                            variant="secondary"
                            size="medium"
                            onClick={onCancel}
                        />
                    ) : (
                        <>
                            <UiButton
                                label={intl.formatMessage(commonDialogMessages.cancel)}
                                variant="secondary"
                                size="medium"
                                onClick={onCancel}
                            />
                            <UiButton
                                label={intl.formatMessage(
                                    mode === "create" ? messages.create : messages.saveChanges,
                                )}
                                variant="primary"
                                size="medium"
                                isDisabled={!isValid || (mode === "edit" && !isChanged)}
                                isPending={isSaving}
                                onClick={save}
                            />
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
