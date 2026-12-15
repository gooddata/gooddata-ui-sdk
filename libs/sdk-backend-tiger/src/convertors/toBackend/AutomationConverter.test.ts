// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type AutomationAutomationSlidesExport,
    type AutomationAutomationTabularExport,
    type JsonApiAutomationInAttributesRawExportsInner,
    type JsonApiAutomationOutWithLinks,
} from "@gooddata/api-client-tiger";
import {
    type FilterContextItem,
    type IAutomationAlert,
    type IAutomationMetadataObjectDefinition,
    type IExportDefinitionMetadataObjectDefinition,
    type IExportDefinitionVisualizationObjectRequestPayload,
    type IInsightParameterValue,
    idRef,
    localIdRef,
    newAllTimeDashboardDateFilter,
    newDefForItems,
    newMeasure,
    newNegativeAttributeFilter,
    newPositiveAttributeFilter,
    newRankingFilter,
    newRelativeDashboardDateFilter,
    newRelativeDateFilter,
} from "@gooddata/sdk-model";

import { convertAutomation as convertAutomationFromBackend } from "../fromBackend/AutomationConverter.js";
import {
    convertSlidesExportRequest,
    convertTabularExportRequest,
} from "../fromBackend/ExportDefinitionsConverter.js";
import { convertAutomationMetadataFromTiger } from "../shared/automationMetadataConverter.js";
import { convertSdkFiltersToTiger } from "../shared/storedFilterConverter.js";

import { convertAlert, convertAutomation, hasRawExportWithoutExecution } from "./AutomationConverter.js";

describe("convertAlert (toBackend) — parameters", () => {
    const baseAlert = (parameters?: IInsightParameterValue[]): IAutomationAlert => ({
        execution: {
            attributes: [],
            measures: [newMeasure(idRef("m1", "measure"), (m) => m.localId("m1"))],
            filters: [],
            ...(parameters ? { parameters } : {}),
        },
        condition: {
            type: "comparison",
            operator: "GREATER_THAN",
            left: { id: "m1" },
            right: 5,
        },
        trigger: { state: "ACTIVE", mode: "ALWAYS" },
    });

    it("threads execution.parameters into the AlertAfm parameters as ParameterItem[]", () => {
        const result = convertAlert(baseAlert([{ ref: idRef("topN", "parameter"), value: 5 }]));

        expect(result.execution.parameters).toEqual([
            { parameter: { identifier: { id: "topN", type: "parameter" } }, value: "5" },
        ]);
    });

    it("omits the parameters field when execution has none", () => {
        expect(convertAlert(baseAlert()).execution.parameters).toBeUndefined();
    });

    it("omits the parameters field for an empty parameters array", () => {
        expect(convertAlert(baseAlert([])).execution.parameters).toBeUndefined();
    });
});

describe("convertAlert (toBackend) — execution settings", () => {
    const baseAlert = (timezone?: string): IAutomationAlert => ({
        execution: {
            attributes: [],
            measures: [newMeasure(idRef("m1", "measure"), (m) => m.localId("m1"))],
            filters: [],
            ...(timezone ? { executionConfig: { timezone } } : {}),
        },
        condition: {
            type: "comparison",
            operator: "GREATER_THAN",
            left: { id: "m1" },
            right: 5,
        },
        trigger: { state: "ACTIVE", mode: "ALWAYS" },
    });

    it("maps execution.executionConfig.timezone to the alert settings", () => {
        expect(convertAlert(baseAlert("Europe/Prague")).settings).toEqual({ timezone: "Europe/Prague" });
    });

    it("omits settings when the execution has no timezone", () => {
        expect(convertAlert(baseAlert()).settings).toBeUndefined();
    });
});

describe("convertAutomation (toBackend) — state", () => {
    const schedule = (state?: "ACTIVE" | "PAUSED"): IAutomationMetadataObjectDefinition => ({
        type: "automation",
        title: "Weekly export",
        description: "",
        schedule: { cron: "0 0 * * * *", timezone: "UTC" },
        ...(state ? { state } : {}),
    });

    it("sends the state of a paused scheduled export", () => {
        expect(convertAutomation(schedule("PAUSED")).attributes?.state).toBe("PAUSED");
    });

    it("sends the state of an active scheduled export", () => {
        expect(convertAutomation(schedule("ACTIVE")).attributes?.state).toBe("ACTIVE");
    });

    it("omits the state of a new scheduled export", () => {
        expect(convertAutomation(schedule()).attributes).not.toHaveProperty("state");
    });
});

describe("convertAutomation (toBackend) — metadata", () => {
    const region: FilterContextItem = {
        attributeFilter: {
            localIdentifier: "region",
            displayForm: idRef("region.name", "displayForm"),
            negativeSelection: false,
            attributeElements: { values: ["East"] },
        },
    };
    const automation: IAutomationMetadataObjectDefinition = {
        type: "automation",
        title: "Weekly export",
        description: "",
        metadata: {
            widget: "widget-1",
            visibleFilters: [{ localIdentifier: "region", title: "Region" }],
            selectedFilters: [region],
            selectedFiltersByTab: { "tab-1": [region] },
        },
    };

    it("stores the selected filters as the filters of a dashboard export", () => {
        const metadata = convertAutomation(automation).attributes?.metadata;

        expect(metadata?.["selectedFilters"]).toEqual(convertSdkFiltersToTiger([region]));
        expect(metadata?.["selectedFilters"]).not.toEqual([region]);
        expect(metadata?.["selectedFiltersByTab"]).toEqual({ "tab-1": convertSdkFiltersToTiger([region]) });
    });

    it("sends the other metadata as it is", () => {
        const metadata = convertAutomation(automation).attributes?.metadata;

        expect(metadata?.widget).toBe("widget-1");
        expect(metadata?.visibleFilters).toEqual([{ localIdentifier: "region", title: "Region" }]);
    });

    it("reads back the same selected filters", () => {
        const metadata = convertAutomation(automation).attributes?.metadata;

        expect(convertAutomationMetadataFromTiger(metadata!)).toEqual(automation.metadata);
    });
});

describe("convertAutomation (toBackend) — raw exports", () => {
    const rawExport = (
        widget: string,
        timezoneId?: string,
        delimiter?: string,
    ): IExportDefinitionMetadataObjectDefinition => ({
        type: "exportDefinition",
        title: `Raw data ${widget}`,
        requestPayload: {
            type: "visualizationObject",
            fileName: `Raw data ${widget}`,
            format: "CSV_RAW",
            ...(timezoneId ? { timezoneId } : {}),
            ...(delimiter ? { settings: { delimiter } } : {}),
            content: { visualizationObject: widget ? `insight-${widget}` : "", widget },
        },
    });

    const schedule = (
        ...exportDefinitions: IExportDefinitionMetadataObjectDefinition[]
    ): IAutomationMetadataObjectDefinition => ({
        type: "automation",
        title: "Weekly export",
        description: "",
        exportDefinitions,
    });

    const execution = (measure: string) =>
        newDefForItems("workspace", [newMeasure(idRef(measure, "measure"), (m) => m.localId(measure))]);

    // A raw export as the API returns it; `widget` is its metadata.widget, missing for an export made without one.
    const storedRawExport = (
        fileName: string,
        widget?: string,
    ): JsonApiAutomationInAttributesRawExportsInner => ({
        requestPayload: {
            fileName,
            format: "CSV",
            execution: {
                attributes: [],
                filters: [],
                measures: [
                    {
                        localIdentifier: `stored for ${fileName}`,
                        definition: { measure: { item: { identifier: { id: "stored", type: "metric" } } } },
                    },
                ],
            },
            executionSettings: { timezone: "Europe/Prague" },
            customOverride: { metrics: { stored: { title: "Stored title" } } },
            metadata: {
                ...(widget ? { widget, visualizationObject: `insight-${widget}` } : {}),
                note: "not known to the SDK",
            },
        },
    });

    const convertedRawExports = (...args: Parameters<typeof convertAutomation>) =>
        (convertAutomation(...args).attributes?.rawExports ?? []).map((raw) => raw.requestPayload);

    it("gives each raw export the execution and the overrides of its own widget", () => {
        const [first, second] = convertedRawExports(schedule(rawExport("w1"), rawExport("w2")), {
            w1: { execution: execution("m1"), overrides: { measures: { m1: { title: "First" } } } },
            w2: { execution: execution("m2") },
        });

        expect(first.execution.measures.map((measure) => measure.localIdentifier)).toEqual(["m1"]);
        expect(first.customOverride?.metrics).toEqual({ m1: { title: "First" } });
        expect(first.metadata).toMatchObject({ widget: "w1" });
        expect(second.execution.measures.map((measure) => measure.localIdentifier)).toEqual(["m2"]);
        expect(second.customOverride).toBeUndefined();
        expect(second.metadata).toMatchObject({ widget: "w2" });
    });

    it("saves a raw export without an execution as it is stored", () => {
        const stored = storedRawExport("Raw data ");

        const [withoutWidget, withWidget] = convertedRawExports(
            schedule(rawExport("", "Europe/Prague"), rawExport("w1")),
            { w1: { execution: execution("m1") } },
            [stored],
        );

        expect(withoutWidget).toBe(stored.requestPayload);
        expect(withWidget.execution.measures.map((measure) => measure.localIdentifier)).toEqual(["m1"]);
    });

    it("pairs each raw export without an execution with its own stored export", () => {
        const storedForSecond = storedRawExport("Raw data w2", "w2");
        const storedForFirst = storedRawExport("Raw data w1", "w1");

        const [first, second] = convertedRawExports(
            schedule(rawExport("w1", "Europe/Prague"), rawExport("w2", "Europe/Prague")),
            undefined,
            [storedForSecond, storedForFirst],
        );

        expect(first).toBe(storedForFirst.requestPayload);
        expect(second).toBe(storedForSecond.requestPayload);
    });

    it("moves a stored raw export to the time zone of its export definition", () => {
        const stored = storedRawExport("Raw data ");

        const [moved] = convertedRawExports(schedule(rawExport("", "America/New_York")), undefined, [stored]);
        const [cleared] = convertedRawExports(schedule(rawExport("")), undefined, [stored]);

        expect(moved).toEqual({
            ...stored.requestPayload,
            executionSettings: { timezone: "America/New_York" },
        });
        expect(cleared).toEqual({ ...stored.requestPayload, executionSettings: undefined });
    });

    it("leaves a data sampling of 100 % out of a stored raw export", () => {
        const stored = storedRawExport("Raw data ");
        const withSettings = (
            executionSettings: JsonApiAutomationInAttributesRawExportsInner["requestPayload"]["executionSettings"],
        ) => ({ requestPayload: { ...stored.requestPayload, executionSettings } });
        const inPrague = schedule(rawExport("", "Europe/Prague"));

        const [sameTimezone] = convertedRawExports(inPrague, undefined, [
            withSettings({ timezone: "Europe/Prague", dataSamplingPercentage: 100 }),
        ]);
        const [movedTimezone] = convertedRawExports(inPrague, undefined, [
            withSettings({ timezone: "America/New_York", dataSamplingPercentage: 100 }),
        ]);
        const [noTimezone] = convertedRawExports(schedule(rawExport("")), undefined, [
            withSettings({ dataSamplingPercentage: 100 }),
        ]);

        expect(sameTimezone).toEqual(stored.requestPayload);
        expect(movedTimezone).toEqual(stored.requestPayload);
        expect(noTimezone).toEqual({ ...stored.requestPayload, executionSettings: {} });
    });

    it("keeps a data sampling below 100 % of a stored raw export", () => {
        const stored = storedRawExport("Raw data ");
        const sampled = {
            requestPayload: {
                ...stored.requestPayload,
                executionSettings: { timezone: "Europe/Prague", dataSamplingPercentage: 50 },
            },
        };

        const [same] = convertedRawExports(schedule(rawExport("", "Europe/Prague")), undefined, [sampled]);
        const [moved] = convertedRawExports(schedule(rawExport("", "America/New_York")), undefined, [
            sampled,
        ]);

        expect(same).toBe(sampled.requestPayload);
        expect(moved.executionSettings).toEqual({ timezone: "America/New_York", dataSamplingPercentage: 50 });
    });

    it("moves a stored raw export to the delimiter of its export definition", () => {
        const stored = storedRawExport("Raw data ");
        const storedWithDelimiter = { requestPayload: { ...stored.requestPayload, delimiter: "," } };
        const withDelimiter = (delimiter?: string) => schedule(rawExport("", "Europe/Prague", delimiter));

        const [changed] = convertedRawExports(withDelimiter(";"), undefined, [storedWithDelimiter]);
        const [cleared] = convertedRawExports(withDelimiter(), undefined, [storedWithDelimiter]);
        const [same] = convertedRawExports(withDelimiter(","), undefined, [storedWithDelimiter]);

        expect(changed).toEqual({ ...stored.requestPayload, delimiter: ";" });
        expect(cleared).toEqual(stored.requestPayload);
        expect(cleared).not.toHaveProperty("delimiter");
        expect(same).toBe(storedWithDelimiter.requestPayload);
    });

    it("gives the execution of a widget to its first raw export and keeps the others as stored", () => {
        const storedFirst = storedRawExport("Raw data w1", "w1");
        const storedSecond = {
            requestPayload: {
                ...storedFirst.requestPayload,
                customOverride: { metrics: { stored: { title: "Second" } } },
            },
        };

        const [first, second] = convertedRawExports(
            schedule(rawExport("w1", "Europe/Prague"), rawExport("w1", "Europe/Prague")),
            { w1: { execution: execution("m1") } },
            [storedFirst, storedSecond],
        );

        expect(first.execution.measures.map((measure) => measure.localIdentifier)).toEqual(["m1"]);
        expect(second).toBe(storedSecond.requestPayload);
    });

    it("gives the execution of a widget to all its raw exports when none is stored", () => {
        const [first, second] = convertedRawExports(schedule(rawExport("w1"), rawExport("w1")), {
            w1: { execution: execution("m1") },
        });

        expect(first.execution.measures.map((measure) => measure.localIdentifier)).toEqual(["m1"]);
        expect(second.execution.measures.map((measure) => measure.localIdentifier)).toEqual(["m1"]);
    });

    it("does not take an inherited member of the executions for the execution of a widget", () => {
        const stored = storedRawExport("Raw data constructor", "constructor");

        const [kept] = convertedRawExports(schedule(rawExport("constructor", "Europe/Prague")), {}, [stored]);

        expect(kept).toBe(stored.requestPayload);
        expect(hasRawExportWithoutExecution(schedule(rawExport("constructor")), {})).toBe(true);
    });

    it("rejects a raw export that has neither an execution nor a stored export", () => {
        expect(() => convertAutomation(schedule(rawExport("")))).toThrow(
            "Export definition must have a widget with execution",
        );
        expect(() =>
            convertAutomation(schedule(rawExport("w1")), undefined, [storedRawExport("Another file", "w1")]),
        ).toThrow("Export definition must have a widget with execution");
    });

    it("tells whether a raw export has no execution", () => {
        const executions = { w1: { execution: execution("m1") } };

        expect(hasRawExportWithoutExecution(schedule(rawExport("w1")), executions)).toBe(false);
        expect(hasRawExportWithoutExecution(schedule(rawExport("w1"), rawExport("")), executions)).toBe(true);
        expect(hasRawExportWithoutExecution(schedule(rawExport("w2")), executions)).toBe(true);
        expect(hasRawExportWithoutExecution(schedule(rawExport("w1"), rawExport("w1")), executions)).toBe(
            true,
        );
        expect(hasRawExportWithoutExecution(schedule(rawExport("w1")))).toBe(true);
        expect(hasRawExportWithoutExecution(schedule())).toBe(false);
    });
});

describe("convertAutomation (toBackend) — slides exports", () => {
    it("saves a widget slides export that was stored without metadata.widget", () => {
        const stored = {
            requestPayload: {
                fileName: "Net Sales",
                format: "PPTX",
                dashboardId: "dashboardId",
                widgetIds: ["widgetId"],
                metadata: { title: "Net Sales" },
            },
        } as unknown as AutomationAutomationSlidesExport;
        const requestPayload = convertSlidesExportRequest(stored);
        const automation: IAutomationMetadataObjectDefinition = {
            type: "automation",
            title: "Weekly export",
            description: "",
            schedule: { cron: "0 0 * * * *", timezone: "UTC" },
            exportDefinitions: [
                { type: "exportDefinition", title: "Net Sales", requestPayload },
            ] as IExportDefinitionMetadataObjectDefinition[],
        } as IAutomationMetadataObjectDefinition;

        const [slide] = convertAutomation(automation).attributes?.slidesExports ?? [];

        expect(slide.requestPayload.widgetIds).toEqual(["widgetId"]);
        expect(slide.requestPayload.metadata).toMatchObject({ widget: "widgetId" });
    });
});

describe("convertAutomation (toBackend) — XLSX visualization exports", () => {
    const storedTabularExport = (
        requestPayload: Partial<AutomationAutomationTabularExport["requestPayload"]>,
    ): AutomationAutomationTabularExport => ({
        requestPayload: {
            fileName: "Net Sales",
            format: "XLSX",
            visualizationObject: "visualizationId",
            settings: { mergeHeaders: true, exportInfo: true },
            ...requestPayload,
        },
    });

    const automationWith = (stored: AutomationAutomationTabularExport): IAutomationMetadataObjectDefinition =>
        ({
            type: "automation",
            title: "Weekly export",
            description: "",
            schedule: { cron: "0 0 * * * *", timezone: "UTC" },
            exportDefinitions: [
                {
                    type: "exportDefinition",
                    title: "Net Sales",
                    requestPayload: convertTabularExportRequest(stored),
                },
            ] as IExportDefinitionMetadataObjectDefinition[],
        }) as IAutomationMetadataObjectDefinition;

    it("saves an XLSX export without a widget as the tabular export it is stored as", () => {
        const stored = storedTabularExport({ relatedDashboardId: "dashboardId" });

        const { attributes } = convertAutomation(automationWith(stored));

        expect(attributes?.dashboardTabularExports).toBeUndefined();
        expect(attributes?.tabularExports).toEqual([
            {
                requestPayload: {
                    fileName: "Net Sales",
                    format: "XLSX",
                    visualizationObject: "visualizationId",
                    relatedDashboardId: "dashboardId",
                    settings: { mergeHeaders: true, exportInfo: true },
                    metadata: { widget: undefined, title: "Net Sales" },
                },
            },
        ]);
    });

    it("saves an XLSX export without a dashboard as the tabular export it is stored as", () => {
        const stored = storedTabularExport({ metadata: { widget: "widgetId" } });

        const { attributes } = convertAutomation(automationWith(stored));

        expect(attributes?.dashboardTabularExports).toBeUndefined();
        expect(attributes?.tabularExports?.[0].requestPayload).toMatchObject({
            format: "XLSX",
            visualizationObject: "visualizationId",
            metadata: { widget: "widgetId" },
        });
    });

    const withFilters = (
        automation: IAutomationMetadataObjectDefinition,
        filters: FilterContextItem[],
    ): IAutomationMetadataObjectDefinition => ({
        ...automation,
        exportDefinitions: automation.exportDefinitions?.map((ed) => {
            const requestPayload = ed.requestPayload as IExportDefinitionVisualizationObjectRequestPayload;
            return {
                ...ed,
                requestPayload: { ...requestPayload, content: { ...requestPayload.content, filters } },
            };
        }),
    });

    const attributeFilter: FilterContextItem = {
        attributeFilter: {
            displayForm: idRef("region.label", "displayForm"),
            negativeSelection: false,
            attributeElements: { uris: ["East"] },
            localIdentifier: "regionFilter",
        },
    };

    it("saves dashboard filters of an XLSX export without a widget as filters that read back", () => {
        const automation = withFilters(
            automationWith(storedTabularExport({ relatedDashboardId: "dashboardId" })),
            [
                newAllTimeDashboardDateFilter(),
                attributeFilter,
                newRelativeDashboardDateFilter("GDC.time.year", -1, 0, idRef("closed", "dataSet")),
            ],
        );

        const [saved] = convertAutomation(automation).attributes?.tabularExports ?? [];
        const readBack = convertTabularExportRequest(saved);

        expect(readBack.content.filters).toEqual([
            {
                positiveAttributeFilter: {
                    displayForm: idRef("region.label", "displayForm"),
                    in: { uris: ["East"] },
                    localIdentifier: "regionFilter",
                },
            },
            {
                relativeDateFilter: {
                    dataSet: idRef("closed", "dataSet"),
                    granularity: "GDC.time.year",
                    from: -1,
                    to: 0,
                },
            },
        ]);
    });

    it("rejects a date filter without a date data set on an XLSX tabular export", () => {
        const automation = withFilters(
            automationWith(storedTabularExport({ relatedDashboardId: "dashboardId" })),
            [newRelativeDashboardDateFilter("GDC.time.year", -1, 0)],
        );

        expect(() => convertAutomation(automation)).toThrow(
            'The attachment "Net Sales" has a date filter without a date data set',
        );
    });

    it("keeps the stored settings of an XLSX export without a widget", () => {
        const settings = {
            mergeHeaders: true,
            exportInfo: true,
            pdfPageSize: "a4 landscape",
            showFilters: true,
            pdfTopLeftContent: "Left",
            pdfTopRightContent: "Right",
        };
        const stored = storedTabularExport({ relatedDashboardId: "dashboardId", settings });

        const [saved] = convertAutomation(automationWith(stored)).attributes?.tabularExports ?? [];

        expect(saved.requestPayload.settings).toEqual(settings);
    });

    it("saves an XLSX export with a widget and dashboard filters as a dashboard tabular export of the automation dashboard", () => {
        const automation = withFilters(
            {
                ...automationWith(storedTabularExport({ metadata: { widget: "widgetId" } })),
                dashboard: { id: "automationDashboardId" },
            },
            [newRelativeDashboardDateFilter("GDC.time.month", -1, -1)],
        );

        const { attributes } = convertAutomation(automation);

        expect(attributes?.tabularExports).toBeUndefined();
        expect(attributes?.dashboardTabularExports?.[0].requestPayload).toMatchObject({
            format: "XLSX",
            dashboardId: "automationDashboardId",
            widgetIds: ["widgetId"],
            dashboardFiltersOverride: [
                { dateFilter: { type: "relative", granularity: "GDC.time.month", from: -1, to: -1 } },
            ],
        });
    });

    const storedExecutionFilters = convertSdkFiltersToTiger([
        newPositiveAttributeFilter(idRef("region.label", "displayForm"), { uris: ["East"] }),
        newRelativeDateFilter(idRef("closed", "dataSet"), "GDC.time.month", -1, -1),
    ]);

    it.each([
        ["without a dashboard", { metadata: { widget: "widgetId" } }],
        ["with a dashboard", { relatedDashboardId: "dashboardId", metadata: { widget: "widgetId" } }],
    ])("keeps the stored execution filters of an XLSX export with a widget %s", (_, stored) => {
        const automation = {
            ...automationWith(
                storedTabularExport({ ...stored, visualizationObjectCustomFilters: storedExecutionFilters }),
            ),
            dashboard: { id: "automationDashboardId" },
        };

        const { attributes } = convertAutomation(automation);

        expect(attributes?.dashboardTabularExports).toBeUndefined();
        expect(attributes?.tabularExports?.[0].requestPayload.visualizationObjectCustomFilters).toEqual(
            storedExecutionFilters,
        );
    });

    it("saves the dashboard filters of a CSV export without a widget as they are", () => {
        const commonDate = newRelativeDashboardDateFilter("GDC.time.month", -1, -1);
        const automation = withFilters(
            automationWith(storedTabularExport({ format: "CSV", relatedDashboardId: "dashboardId" })),
            [commonDate],
        );

        const [saved] = convertAutomation(automation).attributes?.tabularExports ?? [];

        expect(saved.requestPayload.visualizationObjectCustomFilters).toEqual(
            convertSdkFiltersToTiger([commonDate]),
        );
    });

    it("saves a PDF_TABULAR export with a widget as a dashboard tabular export of the automation dashboard", () => {
        const automation: IAutomationMetadataObjectDefinition = {
            ...automationWith(storedTabularExport({})),
            dashboard: { id: "automationDashboardId" },
            exportDefinitions: [
                {
                    type: "exportDefinition",
                    title: "Net Sales",
                    requestPayload: {
                        type: "visualizationObject",
                        fileName: "Net Sales",
                        format: "PDF_TABULAR",
                        content: { visualizationObject: "visualizationId", widget: "widgetId" },
                    },
                },
            ] as IExportDefinitionMetadataObjectDefinition[],
        };

        const { attributes } = convertAutomation(automation);

        expect(attributes?.dashboardTabularExports?.[0].requestPayload).toMatchObject({
            format: "PDF",
            dashboardId: "automationDashboardId",
            widgetIds: ["widgetId"],
        });
    });

    it("rejects a date filter without a date data set on an XLSX export without any dashboard", () => {
        const automation = withFilters(
            automationWith(storedTabularExport({ metadata: { widget: "widgetId" } })),
            [newRelativeDashboardDateFilter("GDC.time.month", -1, -1)],
        );

        expect(() => convertAutomation(automation)).toThrow(
            'The attachment "Net Sales" has a date filter without a date data set',
        );
    });

    it("saves an XLSX export with a widget and a dashboard as a dashboard tabular export", () => {
        const stored = storedTabularExport({
            relatedDashboardId: "dashboardId",
            metadata: { widget: "widgetId" },
        });

        const { attributes } = convertAutomation(automationWith(stored));

        expect(attributes?.tabularExports).toBeUndefined();
        expect(attributes?.dashboardTabularExports?.[0].requestPayload).toMatchObject({
            format: "XLSX",
            dashboardId: "dashboardId",
            widgetIds: ["widgetId"],
        });
    });

    const mixedExecutionFilters = convertSdkFiltersToTiger([
        newNegativeAttributeFilter(idRef("product_category", "displayForm"), { values: ["Clothing"] }),
        newRankingFilter(localIdRef("m1"), "TOP", 2),
    ]);

    it.each([
        ["without a dashboard", { metadata: { widget: "widgetId" } }],
        ["with a dashboard", { relatedDashboardId: "dashboardId", metadata: { widget: "widgetId" } }],
    ])(
        "keeps all loaded execution filters of an XLSX export with a widget %s when one is not a dashboard filter",
        (_, stored) => {
            const loaded: JsonApiAutomationOutWithLinks = {
                id: "schedule",
                type: "automation",
                attributes: {
                    title: "Weekly export",
                    schedule: { cron: "0 0 * * * *", timezone: "UTC" },
                    tabularExports: [
                        storedTabularExport({
                            ...stored,
                            visualizationObjectCustomFilters: mixedExecutionFilters,
                        }),
                    ],
                },
                relationships: {
                    analyticalDashboard: {
                        data: { id: "automationDashboardId", type: "analyticalDashboard" },
                    },
                },
            };

            const { attributes } = convertAutomation(convertAutomationFromBackend(loaded, []));

            expect(attributes?.dashboardTabularExports).toBeUndefined();
            expect(attributes?.tabularExports?.[0].requestPayload.visualizationObjectCustomFilters).toEqual(
                mixedExecutionFilters,
            );
        },
    );
});
