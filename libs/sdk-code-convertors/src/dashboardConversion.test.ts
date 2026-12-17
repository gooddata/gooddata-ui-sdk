// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import type { Dashboard, RichTextWidget, VisualisationWidget } from "@gooddata/sdk-code-schemas/v1";

import { declarativeDashboardToYaml } from "./from/declarativeDashboardToYaml.js";
import {
    yamlDashboardToDeclarative,
    yamlFilterContextToDeclarative,
    yamlInsightWidgetToDeclarative,
    yamlWidgetToDeclarative,
} from "./to/yamlDashboardToDeclarative.js";
import type { ExportEntities, FromEntities } from "./types.js";

const emptyEntities: ExportEntities = [];
const emptyFromEntities: FromEntities = [];

function makeDashboard(overrides: Partial<Dashboard> = {}): Dashboard {
    return {
        type: "dashboard",
        id: "test_dashboard",
        sections: [{ widgets: [{ size: 12, item: { visualization: "vis/chart1" } }] }],
        ...overrides,
    } as Dashboard;
}

describe("dashboard conversion", () => {
    describe("yamlFilterContextToDeclarative", () => {
        it("should convert empty filters", () => {
            const result = yamlFilterContextToDeclarative("dashboard1", undefined);

            expect(result.filterContext).toBeDefined();
            expect(result.filterContext.id).toContain("dashboard1");
            expect((result.filterContext.content as any)?.filters).toEqual([]);
        });

        it("should convert attribute filters", () => {
            const filters = {
                region: {
                    using: "label/region",
                    type: "attribute_filter",
                },
            } as Dashboard["filters"];

            const result = yamlFilterContextToDeclarative("dash1", filters);
            expect((result.filterContext.content as any)?.filters).toBeDefined();
            expect((result.filterContext.content as any).filters.length).toBeGreaterThan(0);
        });

        it("reads a month literal as an absolute granularity date filter", () => {
            const filters = {
                months: {
                    type: "date_filter",
                    granularity: "MONTH",
                    from: "2026-01",
                    to: "2026-03",
                    empty_values: "exclude",
                },
                years: {
                    type: "date_filter",
                    date: "order_date",
                    granularity: "YEAR",
                    from: "2024",
                },
            } as Dashboard["filters"];

            const result = yamlFilterContextToDeclarative("dash1", filters);
            const stored = (result.filterContext.content as { filters: unknown[] }).filters;

            expect(stored).toEqual([
                {
                    dashboardAbsoluteGranularityDateFilter: {
                        localIdentifier: "months",
                        granularity: "GDC.time.month",
                        from: "2026-01",
                        to: "2026-03",
                        emptyValueHandling: "exclude",
                    },
                },
                {
                    dashboardAbsoluteGranularityDateFilter: {
                        localIdentifier: "years",
                        granularity: "GDC.time.year",
                        from: "2024",
                        dataSet: { identifier: { id: "order_date", type: "dataset" } },
                    },
                },
            ]);
            expect(result.dateFilterConfigs).toEqual([
                {
                    dateDataSet: { identifier: { id: "order_date", type: "dataset" } },
                    config: { mode: "active", filterName: "" },
                },
            ]);
        });

        it("rejects an unquoted year on a period granularity", () => {
            const filters = {
                years: { type: "date_filter", granularity: "YEAR", from: 2024, to: 2026 },
            } as Dashboard["filters"];

            expect(() => yamlFilterContextToDeclarative("dash1", filters)).toThrow(/2024/);
        });

        it.each([
            "WEEK",
            "MONTH",
            "QUARTER",
            "YEAR",
            "WEEK_US",
            "FISCAL_YEAR",
            "FISCAL_QUARTER",
            "FISCAL_MONTH",
        ])(
            "reads a full date under %s as the absolute date filter of those days, and writes no granularity",
            (granularity) => {
                const input = makeDashboard({
                    filters: {
                        period: {
                            type: "date_filter",
                            date: "order_date",
                            granularity,
                            from: "2026-01-01",
                            to: "2026-03-31",
                        },
                    } as any,
                });

                const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);

                expect((filterContext!.content as { filters: unknown[] }).filters).toEqual([
                    {
                        dateFilter: {
                            localIdentifier: "period",
                            type: "absolute",
                            granularity: "GDC.time.date",
                            from: "2026-01-01",
                            to: "2026-03-31",
                            dataSet: { identifier: { id: "order_date", type: "dataset" } },
                        },
                    },
                ]);

                const { json } = declarativeDashboardToYaml(
                    emptyFromEntities,
                    dashboard,
                    filterContext ? [filterContext] : [],
                );
                expect(json.filters?.["period"]).toEqual({
                    type: "date_filter",
                    date: "order_date",
                    from: "2026-01-01",
                    to: "2026-03-31",
                });
            },
        );

        it("writes an absolute date filter stored with an 11.62.0 granularity as days, and keeps it on a relative one", () => {
            const input = makeDashboard({
                filters: {
                    period: { type: "date_filter", from: "2011-05-08", to: "2011-05-21" },
                    last_month: {
                        type: "date_filter",
                        date: "order_date",
                        granularity: "MONTH",
                        from: -1,
                        to: -1,
                    },
                } as any,
            });
            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            const content = filterContext!.content as {
                filters: Array<{ dateFilter: Record<string, unknown> }>;
            };
            // The shape 11.62.0 saved: the old absolute filter with a granularity and days in from/to.
            const stored = {
                ...filterContext!,
                content: {
                    ...content,
                    filters: content.filters.map((filter) =>
                        filter.dateFilter["type"] === "absolute"
                            ? { dateFilter: { ...filter.dateFilter, granularity: "GDC.time.week" } }
                            : filter,
                    ),
                },
            };

            const { json } = declarativeDashboardToYaml(emptyFromEntities, dashboard, [stored]);

            expect(json.filters?.["period"]).toEqual({
                type: "date_filter",
                from: "2011-05-08",
                to: "2011-05-21",
            });
            expect(json.filters?.["last_month"]).toEqual({
                type: "date_filter",
                granularity: "MONTH",
                date: "order_date",
                from: -1,
                to: -1,
            });
        });

        it("keeps an hour range on the absolute date filter as datetimes", () => {
            const filters = {
                hours: {
                    type: "date_filter",
                    granularity: "HOUR",
                    from: "2026-01-01 08:00",
                    to: "2026-01-01 18:00",
                },
                // As a clone writes it now.
                times: {
                    type: "date_filter",
                    from: "2026-01-01 08:00",
                    to: "2026-01-01 18:00",
                },
            } as Dashboard["filters"];

            const result = yamlFilterContextToDeclarative("dash1", filters);

            expect((result.filterContext.content as { filters: unknown[] }).filters).toEqual([
                {
                    dateFilter: {
                        localIdentifier: "hours",
                        type: "absolute",
                        granularity: "GDC.time.date",
                        from: "2026-01-01 08:00",
                        to: "2026-01-01 18:00",
                    },
                },
                {
                    dateFilter: {
                        localIdentifier: "times",
                        type: "absolute",
                        granularity: "GDC.time.date",
                        from: "2026-01-01 08:00",
                        to: "2026-01-01 18:00",
                    },
                },
            ]);
        });

        it("stores WEEK in a date filter as GDC.time.week", () => {
            const filters = {
                week: { type: "date_filter", granularity: "WEEK", from: -1, to: -1 },
            } as Dashboard["filters"];

            const result = yamlFilterContextToDeclarative("dash1", filters);

            expect(JSON.stringify(result.filterContext.content)).toContain('"granularity":"GDC.time.week"');
        });

        it("should convert dashboard text filters", () => {
            const filters = {
                date_common: {
                    type: "date_filter",
                    granularity: "YEAR",
                    from: -1,
                    to: 0,
                },
                region_text: {
                    type: "text_filter",
                    using: "label/region",
                    title: "Region Text",
                    mode: "hidden",
                    display_as: "label/region_name",
                    condition: "is",
                    values: ["US", "UK"],
                    parents: ["date_common"],
                    metric_filters: ["metric/revenue"],
                },
                region_match: {
                    type: "text_filter",
                    using: "label/region",
                    title: "Region Search",
                    display_as: "label/region_name2",
                    condition: "doesNotStartWith",
                    value: "North",
                    case_sensitive: true,
                },
            } as Dashboard["filters"];

            const result = yamlFilterContextToDeclarative("dash1", filters);
            const convertedFilters = (result.filterContext.content as any).filters;

            expect(convertedFilters).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        arbitraryAttributeFilter: expect.objectContaining({
                            localIdentifier: "region_text",
                            negativeSelection: false,
                            values: ["US", "UK"],
                            title: "Region Text",
                        }),
                    }),
                    expect.objectContaining({
                        matchAttributeFilter: expect.objectContaining({
                            localIdentifier: "region_match",
                            operator: "startsWith",
                            negativeSelection: true,
                            literal: "North",
                            caseSensitive: true,
                            title: "Region Search",
                        }),
                    }),
                ]),
            );
            expect(result.attributeFilterConfigs).toEqual([
                expect.objectContaining({
                    localIdentifier: "region_text",
                    mode: "hidden",
                    displayAsLabel: { identifier: { id: "region_name", type: "label" } },
                }),
                expect.objectContaining({
                    localIdentifier: "region_match",
                    displayAsLabel: { identifier: { id: "region_name2", type: "label" } },
                }),
            ]);
        });

        describe("filter display form", () => {
            it.each([
                [
                    "an attribute filter on an attribute",
                    { type: "attribute_filter", using: "attribute/region" },
                    "attributeFilter",
                    { identifier: { id: "region", type: "label" } },
                ],
                [
                    "an attribute filter on a label",
                    { type: "attribute_filter", using: "label/region" },
                    "attributeFilter",
                    { identifier: { id: "region", type: "label" } },
                ],
                [
                    "an attribute filter on a computed attribute",
                    { type: "attribute_filter", using: "computed_attribute/tier" },
                    "attributeFilter",
                    { identifier: { id: "tier", type: "computedAttribute" } },
                ],
                [
                    "a text list filter on an attribute",
                    { type: "text_filter", using: "attribute/region", condition: "is", values: ["West"] },
                    "arbitraryAttributeFilter",
                    { identifier: { id: "region", type: "label" } },
                ],
                [
                    "a text match filter on an attribute",
                    { type: "text_filter", using: "attribute/region", condition: "contains", value: "We" },
                    "matchAttributeFilter",
                    { identifier: { id: "region", type: "label" } },
                ],
            ])("names a label or computed attribute for %s", (_, filter, kind, displayForm) => {
                const result = yamlFilterContextToDeclarative("dash1", {
                    region: filter,
                } as Dashboard["filters"]);

                const filters = (result.filterContext.content as any).filters as Record<string, any>[];
                const converted = filters.find((item) => item[kind]?.localIdentifier === "region");

                expect(converted?.[kind].displayForm).toEqual(displayForm);
            });
        });
    });

    describe("yamlInsightWidgetToDeclarative", () => {
        it("should convert a visualisation widget with custom title", () => {
            const widget: VisualisationWidget = {
                visualization: "vis/revenue_chart",
                title: "Revenue Chart",
            };

            const result = yamlInsightWidgetToDeclarative(emptyEntities, widget);
            expect(result).toBeDefined();
            expect(result.insight).toEqual({
                identifier: { id: "revenue_chart", type: "visualizationObject" },
            });
            expect(result.title).toBe("Revenue Chart");
            expect(result.configuration?.hideTitle).toBe(false);
        });

        it("should fallback to visualization title from entities when widget title is omitted", () => {
            const entities: ExportEntities = [
                {
                    id: "vis/revenue_chart",
                    type: "bar_chart",
                    path: "analytics/revenue_chart.yaml",
                    data: {
                        id: "vis/revenue_chart",
                        type: "bar_chart",
                        title: "Revenue by Region",
                        query: { fields: {} },
                    },
                } as unknown as ExportEntities[number],
            ];

            const widget: VisualisationWidget = {
                visualization: "vis/revenue_chart",
            };

            const result = yamlInsightWidgetToDeclarative(entities, widget);
            expect(result.title).toBe("Revenue by Region");
        });

        it("should default to empty title when neither widget nor visualization in entities has title", () => {
            const widget: VisualisationWidget = {
                visualization: "vis/revenue_chart",
            };

            const result = yamlInsightWidgetToDeclarative(emptyEntities, widget);
            expect(result.title).toBe("");
        });

        it("should set hideTitle to true when title is false", () => {
            const widget: VisualisationWidget = {
                visualization: "vis/revenue_chart",
                title: false,
            };

            const result = yamlInsightWidgetToDeclarative(emptyEntities, widget);
            expect(result.title).toBe("");
            expect(result.configuration?.hideTitle).toBe(true);
        });

        it("should convert widget interactions to drills when referenced visualization is in entities", () => {
            const entities: ExportEntities = [
                {
                    id: "vis/revenue_chart",
                    type: "bar_chart",
                    path: "analytics/revenue_chart.yaml",
                    data: {
                        id: "vis/revenue_chart",
                        type: "bar_chart",
                        title: "Revenue by Region",
                        query: {
                            fields: {
                                m1: { using: "metric/revenue" },
                                a1: { using: "attribute/region" },
                            },
                        },
                    },
                } as unknown as ExportEntities[number],
            ];

            const widget: VisualisationWidget = {
                visualization: "vis/revenue_chart",
                interactions: [
                    {
                        click_on: "m1",
                        open_visualization: "vis/target_insight",
                    },
                    {
                        click_on: "a1",
                        open_dashboard: "dash/target_dashboard",
                        open_dashboard_tab: "tab_2",
                    },
                    {
                        click_on: "m1",
                        open_url: "https://example.com/details?id={attribute/region}",
                    },
                ],
            };

            const result = yamlInsightWidgetToDeclarative(entities, widget);
            expect(result.drills).toEqual([
                {
                    type: "drillToInsight",
                    transition: "pop-up",
                    target: { identifier: { id: "target_insight", type: "visualizationObject" } },
                    origin: { type: "drillFromMeasure", measure: { localIdentifier: "m1" } },
                },
                {
                    type: "drillToDashboard",
                    transition: "in-place",
                    target: { identifier: { id: "target_dashboard", type: "analyticalDashboard" } },
                    targetTabLocalIdentifier: "tab_2",
                    origin: { type: "drillFromAttribute", attribute: { localIdentifier: "a1" } },
                },
                {
                    type: "drillToCustomUrl",
                    transition: "new-window",
                    target: {
                        url: [
                            "https://example.com/details?id=",
                            {
                                identifier: {
                                    id: "region",
                                    type: "attribute",
                                },
                            },
                            "",
                        ],
                    },
                    origin: { type: "drillFromMeasure", measure: { localIdentifier: "m1" } },
                },
            ]);
        });

        it("should drop interactions when visualization is not found in entities", () => {
            const widget: VisualisationWidget = {
                visualization: "vis/revenue_chart",
                interactions: [
                    {
                        click_on: "m1",
                        open_visualization: "vis/target_insight",
                    },
                ],
            };

            const result = yamlInsightWidgetToDeclarative(emptyEntities, widget);
            expect(result.drills).toEqual([]);
        });
    });

    describe("yamlWidgetToDeclarative", () => {
        it("should convert a visualisation widget", () => {
            const widget: VisualisationWidget = {
                visualization: "vis/revenue_chart",
                title: "Revenue Chart",
            };

            const result = yamlWidgetToDeclarative(emptyEntities, widget, undefined);
            expect(result).toBeDefined();
            expect((result as any)?.insight).toBeDefined();
        });

        it("should convert a rich text widget", () => {
            const widget: RichTextWidget = {
                content: "Hello **world**",
            };

            const result = yamlWidgetToDeclarative(emptyEntities, widget, undefined);
            expect(result).toBeDefined();
            expect((result as any)?.type).toBe("richText");
            expect((result as any)?.content).toBe("Hello **world**");
        });
    });

    describe("yamlDashboardToDeclarative", () => {
        it("should convert a minimal dashboard", () => {
            const input = makeDashboard({ id: "my_dashboard", title: "My Dashboard" });

            const result = yamlDashboardToDeclarative(emptyEntities, input);

            expect(result.dashboard.id).toBe("my_dashboard");
            expect(result.dashboard.title).toBe("My Dashboard");
            expect(result.dashboard.content).toBeDefined();
            expect(result.filterContext).toBeDefined();
            expect((result.filterContext?.content as any)?.filters).toEqual([]);
        });

        it.each([
            { type: "attribute_filter", filterKey: "attributeFilter" },
            { type: "text_filter", filterKey: "arbitraryAttributeFilter" },
        ] as const)("should preserve metric references in $type metric_filters", ({ type, filterKey }) => {
            const input = makeDashboard({
                filters: {
                    region: {
                        type,
                        using: "label/region",
                        metric_filters: ["metric/revenue", "metric/orders"],
                        ...(type === "text_filter" ? { condition: "is", values: ["US"] } : {}),
                    },
                } as Dashboard["filters"],
            });

            const result = yamlDashboardToDeclarative(emptyEntities, input);

            expect(result.filterContext?.content).toMatchObject({
                filters: [
                    {
                        [filterKey]: {
                            validateElementsBy: [
                                { identifier: { id: "revenue", type: "metric" } },
                                { identifier: { id: "orders", type: "metric" } },
                            ],
                        },
                    },
                ],
            });
        });

        it("should handle dashboard settings flags", () => {
            const input = makeDashboard({
                cross_filtering: false,
                user_filters_save: false,
                user_filters_reset: false,
                filter_views: false,
                persistent_filters_across_tabs: false,
            });

            const result = yamlDashboardToDeclarative(emptyEntities, input);
            const content = result.dashboard.content as any;

            expect(content.disableCrossFiltering).toBe(true);
            expect(content.disableUserFilterSave).toBe(true);
            expect(content.disableUserFilterReset).toBe(true);
            expect(content.disableFilterViews).toBe(true);
            expect(content.enablePersistentFiltersAcrossTabs).toBe(false);
        });

        it("should convert dashboard timezone config as one content object", () => {
            const input = makeDashboard({
                timezone_config: {
                    timezone_id: "$browserDetected",
                    show_timezone_info: true,
                    allow_user_override_in_view_mode: false,
                },
            });

            const result = yamlDashboardToDeclarative(emptyEntities, input);
            const content = result.dashboard.content as any;

            expect(content.timezoneConfig).toEqual({
                timezoneId: "$browserDetected",
                showTimezoneInfo: true,
            });
        });

        it("should leave timezone config undefined when omitted", () => {
            const input = makeDashboard();

            const result = yamlDashboardToDeclarative(emptyEntities, input);
            const content = result.dashboard.content as any;

            expect(content.timezoneConfig).toBeUndefined();
        });

        it("should reject an unknown IANA timezone id", () => {
            const input = makeDashboard({
                timezone_config: {
                    timezone_id: "Europe/Vi",
                },
            });

            expect(() => yamlDashboardToDeclarative(emptyEntities, input)).toThrow(
                '"Europe/Vi" is not a valid IANA timezone ID. Use a real timezone such as Europe/Prague or $browserDetected.',
            );
        });

        it("should convert a valid IANA timezone id", () => {
            const input = makeDashboard({
                timezone_config: {
                    timezone_id: "Europe/Prague",
                },
            });

            const result = yamlDashboardToDeclarative(emptyEntities, input);
            const content = result.dashboard.content as any;

            expect(content.timezoneConfig).toEqual({
                timezoneId: "Europe/Prague",
            });
        });

        it("should derive title from id when not provided", () => {
            const input = makeDashboard({ id: "sales_overview" });

            const result = yamlDashboardToDeclarative(emptyEntities, input);
            expect(result.dashboard.title).toBe("Sales Overview");
        });

        describe("YAML version 2 (legacy / default)", () => {
            it("root-only YAML: produces synthetic tab + root mirror (duplicated)", () => {
                const input = makeDashboard({ id: "root_dash" });
                // version omitted → defaults to "2"

                const result = yamlDashboardToDeclarative(emptyEntities, input);
                const content = result.dashboard.content as any;

                // V2 legacy: root content present AND a synthetic single tab carries the same content.
                expect(content.layout).toBeDefined();
                expect(content.tabs).toHaveLength(1);
                expect(content.tabs[0].title).toBe("");
                expect(content.tabs[0].layout).toBeDefined();
            });

            it("tabs YAML: produces tabs AND root mirror from tabs[0]", () => {
                const input = {
                    type: "dashboard",
                    id: "tabs_dash",
                    tabs: [
                        { id: "tab_a", title: "Tab A", sections: [] },
                        { id: "tab_b", title: "Tab B", sections: [] },
                    ],
                } as Dashboard;

                const result = yamlDashboardToDeclarative(emptyEntities, input);
                const content = result.dashboard.content as any;

                // V2 legacy: tabs present AND root mirrors tabs[0].
                expect(content.tabs).toHaveLength(2);
                expect(content.layout).toBeDefined();
                expect(content.layout).toEqual(content.tabs[0].layout);
            });
        });

        describe("YAML version 3 (clean — no duplication)", () => {
            it("root-only YAML: produces synthetic single tab, no root content", () => {
                const input = makeDashboard({ id: "root_dash", version: "3" });

                const result = yamlDashboardToDeclarative(emptyEntities, input);
                const content = result.dashboard.content as any;

                // V3 clean: no root content; root YAML wraps into a single synthetic tab.
                expect(content.layout).toBeUndefined();
                expect(content.dateFilterConfig).toBeUndefined();
                expect(content.attributeFilterConfigs).toBeUndefined();
                expect(content.tabs).toHaveLength(1);
                expect(content.tabs[0].title).toBe("");
                expect(content.tabs[0].layout).toBeDefined();
            });

            it("declarative content carries version 3 so the backend stores it correctly", () => {
                const input = makeDashboard({ id: "v3_version_check", version: "3" });

                const result = yamlDashboardToDeclarative(emptyEntities, input);
                const content = result.dashboard.content as any;

                expect(content.version).toBe("3");
            });

            it("tabs YAML: declarative content carries version 3", () => {
                const input = {
                    type: "dashboard",
                    id: "v3_tabs_version_check",
                    version: "3",
                    tabs: [
                        { id: "tab_a", title: "Tab A", sections: [] },
                        { id: "tab_b", title: "Tab B", sections: [] },
                    ],
                } as Dashboard;

                const result = yamlDashboardToDeclarative(emptyEntities, input);
                const content = result.dashboard.content as any;

                expect(content.version).toBe("3");
            });

            it("tabs YAML: produces tabs only — no root layout/configs", () => {
                const input = {
                    type: "dashboard",
                    id: "tabs_dash",
                    version: "3",
                    tabs: [
                        { id: "tab_a", title: "Tab A", sections: [] },
                        { id: "tab_b", title: "Tab B", sections: [] },
                    ],
                } as Dashboard;

                const result = yamlDashboardToDeclarative(emptyEntities, input);
                const content = result.dashboard.content as any;

                expect(content.layout).toBeUndefined();
                expect(content.dateFilterConfig).toBeUndefined();
                expect(content.dateFilterConfigs).toBeUndefined();
                expect(content.attributeFilterConfigs).toBeUndefined();
                expect(content.measureValueFilterConfigs).toBeUndefined();
                expect(content.filterContextRef).toBeUndefined();
                expect(content.tabs).toHaveLength(2);
                expect(result.tabFilterContexts).toHaveLength(2);
            });
        });

        describe("tabs vs root content mutual exclusion", () => {
            it("throws when YAML has both tabs and root sections (v2)", () => {
                const input = {
                    type: "dashboard",
                    id: "conflict_dash",
                    sections: [{ widgets: [] }],
                    tabs: [{ id: "tab_a", title: "Tab A", sections: [] }],
                } as Dashboard;

                expect(() => yamlDashboardToDeclarative(emptyEntities, input)).toThrow(/mutually exclusive/i);
            });

            it("throws when YAML has both tabs and root filters (v3)", () => {
                const input = {
                    type: "dashboard",
                    id: "conflict_dash",
                    version: "3",
                    filters: {
                        region: { using: "label/region", type: "attribute_filter" },
                    },
                    tabs: [{ id: "tab_a", title: "Tab A", sections: [] }],
                } as Dashboard;

                expect(() => yamlDashboardToDeclarative(emptyEntities, input)).toThrow(/mutually exclusive/i);
            });
        });
    });

    describe("declarativeDashboardToYaml", () => {
        it("should convert a declarative dashboard to YAML", () => {
            const input = makeDashboard({
                id: "revenue_dashboard",
                title: "Revenue Dashboard",
                description: "Shows revenue metrics",
                tags: ["finance"],
            });

            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            const { json, content } = declarativeDashboardToYaml(
                emptyFromEntities,
                dashboard,
                filterContext ? [filterContext] : [],
            );

            expect(json.type).toBe("dashboard");
            expect(json.id).toBe("revenue_dashboard");
            expect(content).toContain("type: dashboard");
            expect(content).toContain("id: revenue_dashboard");
        });

        it("should round-trip dashboard metadata (id, title, description, tags)", () => {
            const input = makeDashboard({
                id: "analytics_dash",
                title: "Analytics Dashboard",
                description: "Main analytics view",
                tags: ["analytics"],
            });

            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            const { json } = declarativeDashboardToYaml(
                emptyFromEntities,
                dashboard,
                filterContext ? [filterContext] : [],
            );

            expect(json.id).toBe("analytics_dash");
            expect(json.title).toBe("Analytics Dashboard");
            expect(json.description).toBe("Main analytics view");
            expect(json.tags).toEqual(["analytics"]);
            expect(json.type).toBe("dashboard");
            expect(json.sections).toBeDefined();
        });

        it("should round-trip dashboard setting flags", () => {
            const input = makeDashboard({ cross_filtering: false });

            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            const { json } = declarativeDashboardToYaml(
                emptyFromEntities,
                dashboard,
                filterContext ? [filterContext] : [],
            );

            expect(json.cross_filtering).toBe(false);
        });

        it.each([true, false])("should round-trip persistent_filters_across_tabs=%s", (value) => {
            const input = makeDashboard({ persistent_filters_across_tabs: value });

            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            const { json } = declarativeDashboardToYaml(
                emptyFromEntities,
                dashboard,
                filterContext ? [filterContext] : [],
            );

            expect(json.persistent_filters_across_tabs).toBe(value);
        });

        it("should not emit persistent_filters_across_tabs for a stored null", () => {
            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, makeDashboard({}));
            dashboard.content = { ...dashboard.content, enablePersistentFiltersAcrossTabs: null } as any;

            const { json, content } = declarativeDashboardToYaml(
                emptyFromEntities,
                dashboard,
                filterContext ? [filterContext] : [],
            );

            expect(json).not.toHaveProperty("persistent_filters_across_tabs");
            expect(content).not.toContain("persistent_filters_across_tabs");
        });

        it("should round-trip dashboard timezone config", () => {
            const input = makeDashboard({
                timezone_config: {
                    timezone_id: "$browserDetected",
                    show_timezone_info: true,
                    allow_user_override_in_view_mode: true,
                },
            });

            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            const { json, content } = declarativeDashboardToYaml(
                emptyFromEntities,
                dashboard,
                filterContext ? [filterContext] : [],
            );

            expect(json.timezone_config).toEqual({
                timezone_id: "$browserDetected",
                show_timezone_info: true,
                allow_user_override_in_view_mode: true,
            });
            expect(content).toContain("timezone_config:");
            expect(content).toContain("timezone_id: $browserDetected");
        });

        describe("YAML version round-trip", () => {
            it('emits version "2" for declarative that carries root content (legacy shape)', () => {
                // V2 root YAML produces declarative with synthetic tab + root mirror.
                const input = makeDashboard({ id: "v2_root" }); // version omitted → defaults to "2"

                const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
                const { json } = declarativeDashboardToYaml(
                    emptyFromEntities,
                    dashboard,
                    filterContext ? [filterContext] : [],
                );

                expect(json.version).toBe("2");
                expect(json.sections).toBeDefined();
            });

            it('emits version "3" for declarative with tabs only (no root content)', () => {
                const input = makeDashboard({ id: "v3_root", version: "3" });

                const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
                const { json } = declarativeDashboardToYaml(
                    emptyFromEntities,
                    dashboard,
                    filterContext ? [filterContext] : [],
                );

                expect(json.version).toBe("3");
                // Single untitled synthetic tab → flatten rule still produces root sections in YAML.
                expect(json.sections).toBeDefined();
            });

            it('emits version "3" for declarative with explicit multi-tab structure', () => {
                const input = {
                    type: "dashboard",
                    id: "v3_tabs",
                    version: "3",
                    tabs: [
                        { id: "tab_a", title: "Tab A", sections: [] },
                        { id: "tab_b", title: "Tab B", sections: [] },
                    ],
                } as Dashboard;

                const { dashboard, filterContext, tabFilterContexts } = yamlDashboardToDeclarative(
                    emptyEntities,
                    input,
                );
                const { json } = declarativeDashboardToYaml(
                    emptyFromEntities,
                    dashboard,
                    tabFilterContexts ?? (filterContext ? [filterContext] : []),
                );

                expect(json.version).toBe("3");
                expect(json.tabs).toBeDefined();
                expect(json.tabs).toHaveLength(2);
                expect(json.sections).toBeUndefined();
            });

            it('emits version "2" for declarative with tabs and root parameters but no root layout', () => {
                const input = {
                    type: "dashboard",
                    id: "v2_root_parameters",
                    version: "3",
                    tabs: [
                        { id: "tab_a", title: "Tab A", sections: [] },
                        { id: "tab_b", title: "Tab B", sections: [] },
                    ],
                } as Dashboard;

                const { dashboard, filterContext, tabFilterContexts } = yamlDashboardToDeclarative(
                    emptyEntities,
                    input,
                );
                (dashboard.content as any).parameters = [
                    { ref: { identifier: { id: "top_n", type: "parameter" } }, parameterType: "NUMBER" },
                ];
                const { json } = declarativeDashboardToYaml(
                    emptyFromEntities,
                    dashboard,
                    tabFilterContexts ?? (filterContext ? [filterContext] : []),
                );

                expect(json.version).toBe("2");
            });
        });

        it("round-trips an absolute granularity date filter", () => {
            const input = makeDashboard({
                filters: {
                    months: {
                        type: "date_filter",
                        granularity: "MONTH",
                        from: "2026-01",
                        to: "2026-03",
                        title: "Months",
                        mode: "readonly",
                    },
                    years: {
                        type: "date_filter",
                        date: "order_date",
                        granularity: "YEAR",
                        from: "2024",
                        empty_values: "exclude",
                    },
                } as any,
            });

            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            const { json } = declarativeDashboardToYaml(
                emptyFromEntities,
                dashboard,
                filterContext ? [filterContext] : [],
            );

            expect(json.filters?.["months"]).toEqual({
                type: "date_filter",
                granularity: "MONTH",
                from: "2026-01",
                to: "2026-03",
                title: "Months",
                mode: "readonly",
            });
            expect(json.filters?.["years"]).toEqual({
                type: "date_filter",
                granularity: "YEAR",
                date: "order_date",
                from: "2024",
                empty_values: "exclude",
            });
        });

        it("writes a stored absolute granularity date filter with its data set settings", () => {
            const input = makeDashboard({
                filters: {
                    quarters: {
                        type: "date_filter",
                        date: "order_date",
                        granularity: "QUARTER",
                        to: "2026-2",
                        title: "Order quarters",
                        mode: "hidden",
                    },
                } as any,
            });

            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            expect((dashboard.content as any).dateFilterConfigs).toEqual([
                {
                    dateDataSet: { identifier: { id: "order_date", type: "dataset" } },
                    config: { mode: "hidden", filterName: "Order quarters" },
                },
            ]);

            const { json } = declarativeDashboardToYaml(
                emptyFromEntities,
                dashboard,
                filterContext ? [filterContext] : [],
            );
            expect(json.filters?.["quarters"]).toEqual({
                type: "date_filter",
                granularity: "QUARTER",
                to: "2026-2",
                date: "order_date",
                title: "Order quarters",
                mode: "hidden",
            });
            expect(Object.keys(json.filters ?? {})).toEqual(["quarters"]);
        });

        it("leaves out an unset mode of the common date filter", () => {
            const input = makeDashboard({
                filters: { main: { type: "date_filter", from: "2026-01-01", to: "2026-03-31" } } as any,
            });
            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            (dashboard.content as any).tabs[0].dateFilterConfig = { filterName: "Period" };

            const { json } = declarativeDashboardToYaml(emptyFromEntities, dashboard, [filterContext!]);

            expect(json.filters?.["main"]).toEqual({
                type: "date_filter",
                from: "2026-01-01",
                to: "2026-03-31",
                title: "Period",
            });
        });

        it("should keep an All time date filter bound to a data set", () => {
            const input = makeDashboard({
                filters: {
                    main_date: {
                        type: "date_filter",
                        granularity: "YEAR",
                        from: -2,
                        to: 0,
                    },
                    second_date: {
                        type: "date_filter",
                        granularity: "YEAR",
                        date: "date",
                        title: "Order date",
                    },
                } as any,
            });

            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            const { json } = declarativeDashboardToYaml(
                emptyFromEntities,
                dashboard,
                filterContext ? [filterContext] : [],
            );

            expect(json.filters?.["main_date"]).toEqual({
                type: "date_filter",
                granularity: "YEAR",
                from: -2,
                to: 0,
            });
            expect(json.filters?.["second_date"]).toEqual({
                type: "date_filter",
                granularity: "YEAR",
                date: "date",
                title: "Order date",
            });
        });

        it.each([
            { stored: "numbers", from: -1, to: -1, expected: { from: -1, to: -1 } },
            { stored: "text", from: "-1", to: "-1", expected: { from: -1, to: -1 } },
            { stored: "text with a zero end", from: "-11", to: "0", expected: { from: -11, to: 0 } },
            { stored: "empty text", from: "", to: "", expected: {} },
            { stored: "one end only", from: "-1", to: undefined, expected: {} },
        ])("should read a relative date range stored as $stored", ({ from, to, expected }) => {
            const input = makeDashboard({
                filters: {
                    main_date: { type: "date_filter", granularity: "MONTH", from: -1, to: -1 },
                } as any,
            });
            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            const stored = (filterContext!.content as any).filters.find((f: any) => f.dateFilter);
            stored.dateFilter.from = from;
            stored.dateFilter.to = to;

            const { json } = declarativeDashboardToYaml(emptyFromEntities, dashboard, [filterContext!]);

            expect(json.filters?.["main_date"]).toEqual({
                type: "date_filter",
                granularity: "MONTH",
                ...expected,
            });
        });

        it("should omit an All time common date filter", () => {
            const input = makeDashboard({
                filters: {
                    main_date: {
                        type: "date_filter",
                        granularity: "YEAR",
                    },
                    second_date: {
                        type: "date_filter",
                        granularity: "YEAR",
                        date: "date",
                        from: -1,
                        to: 0,
                    },
                } as any,
            });

            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            const { json } = declarativeDashboardToYaml(
                emptyFromEntities,
                dashboard,
                filterContext ? [filterContext] : [],
            );

            expect(json.filters?.["main_date"]).toBeUndefined();
            expect(json.filters?.["second_date"]).toEqual({
                type: "date_filter",
                granularity: "YEAR",
                date: "date",
                from: -1,
                to: 0,
            });
        });

        it.each([
            { written: "a day", from: "2025-08-01", to: "2025-08-14", quoted: true },
            { written: "a minute", from: "2025-08-14 09:00", to: "2025-08-14 09:30", quoted: false },
            { written: "a second", from: "2025-08-14 09:30:00", to: "2025-08-14 09:30:15", quoted: true },
        ])(
            "should quote an absolute date range end only when PyYAML reads it as a date: $written",
            ({ from, to, quoted }) => {
                const filters: Dashboard["filters"] = {
                    main_date: { type: "date_filter", from, to },
                    order_date: { type: "date_filter", date: "date", from, to },
                };
                const { dashboard, filterContext } = yamlDashboardToDeclarative(
                    emptyEntities,
                    makeDashboard({ filters }),
                );

                const { json, content } = declarativeDashboardToYaml(
                    emptyFromEntities,
                    dashboard,
                    filterContext ? [filterContext] : [],
                );

                const quote = quoted ? '"' : "";
                expect(content.match(new RegExp(`from: ${quote}${from}${quote}\n`, "g"))).toHaveLength(2);
                expect(content.match(new RegExp(`to: ${quote}${to}${quote}\n`, "g"))).toHaveLength(2);
                expect(json.filters).toEqual(filters);
            },
        );

        it("should round-trip dashboard text filters", () => {
            const input = makeDashboard({
                filters: {
                    date_common: {
                        type: "date_filter",
                        granularity: "YEAR",
                        from: -1,
                        to: 0,
                    },
                    region_text: {
                        type: "text_filter",
                        using: "label/region",
                        title: "Region Text",
                        display_as: "label/region_name",
                        condition: "isNot",
                        values: ["US", null],
                        parents: ["date_common"],
                        metric_filters: ["metric/revenue"],
                    },
                    region_match: {
                        type: "text_filter",
                        using: "label/region",
                        title: "Region Search",
                        display_as: "label/region_name2",
                        condition: "contains",
                        value: "North",
                        case_sensitive: true,
                    },
                } as any,
            });

            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            const { json } = declarativeDashboardToYaml(
                emptyFromEntities,
                dashboard,
                filterContext ? [filterContext] : [],
            );

            expect(json.filters?.["region_text"]).toEqual({
                type: "text_filter",
                using: "label/region",
                title: "Region Text",
                display_as: "label/region_name",
                condition: "isNot",
                values: ["US", null],
                parents: ["date_common"],
                metric_filters: ["metric/revenue"],
            });
            expect(json.filters?.["region_match"]).toEqual({
                type: "text_filter",
                using: "label/region",
                title: "Region Search",
                display_as: "label/region_name2",
                condition: "contains",
                value: "North",
                case_sensitive: true,
            });
        });
    });

    describe("dashboard measure value filter", () => {
        it("should convert measure value filter with single comparison condition", () => {
            const filters = {
                mvf_orders: {
                    type: "metric_value_filter",
                    using: "metric/order_amount",
                    conditions: [{ condition: "GREATER_THAN", value: 10000 }],
                },
            } as Dashboard["filters"];

            const result = yamlFilterContextToDeclarative("dash1", filters);
            const convertedFilters = (result.filterContext.content as any).filters;

            expect(convertedFilters).toEqual([
                {
                    dashboardMeasureValueFilter: {
                        measure: { identifier: { id: "order_amount", type: "metric" } },
                        localIdentifier: "mvf_orders",
                        conditions: [{ comparison: { operator: "GREATER_THAN", value: 10000 } }],
                    },
                },
            ]);
            expect(result.measureValueFilterConfigs).toBeUndefined();
        });

        it("should convert measure value filter with dimensionality", () => {
            const filters = {
                mvf_orders: {
                    type: "metric_value_filter",
                    using: "metric/order_amount",
                    conditions: [{ condition: "GREATER_THAN", value: 10000 }],
                    dimensionality: ["label/product.category", "label/region"],
                },
            } as Dashboard["filters"];

            const result = yamlFilterContextToDeclarative("dash1", filters);
            const convertedFilters = (result.filterContext.content as any).filters;

            expect(convertedFilters).toEqual([
                {
                    dashboardMeasureValueFilter: {
                        measure: { identifier: { id: "order_amount", type: "metric" } },
                        localIdentifier: "mvf_orders",
                        conditions: [{ comparison: { operator: "GREATER_THAN", value: 10000 } }],
                        dimensionality: [
                            { identifier: { id: "product.category", type: "label" } },
                            { identifier: { id: "region", type: "label" } },
                        ],
                    },
                },
            ]);
        });

        it("should convert measure value filter with range condition (null flag fanned out per condition)", () => {
            const filters = {
                mvf_revenue: {
                    type: "metric_value_filter",
                    using: "metric/revenue",
                    conditions: [{ condition: "BETWEEN", from: 100, to: 1000 }],
                    null_values_as_zero: true,
                },
            } as Dashboard["filters"];

            const result = yamlFilterContextToDeclarative("dash1", filters);
            const convertedFilters = (result.filterContext.content as any).filters;

            // The top-level YAML flag is applied to each condition (matches insight MVF model).
            expect(convertedFilters[0].dashboardMeasureValueFilter.conditions).toEqual([
                { range: { operator: "BETWEEN", from: 100, to: 1000, treatNullValuesAs: 0 } },
            ]);
            // Top-level treatNullValuesAs does not exist on the dashboard MVF type.
            expect(convertedFilters[0].dashboardMeasureValueFilter.treatNullValuesAs).toBeUndefined();
        });

        it("should fan out null_values_as_zero to all conditions in a multi-condition MVF", () => {
            const filters = {
                mvf_orders: {
                    type: "metric_value_filter",
                    using: "metric/orders",
                    conditions: [
                        { condition: "GREATER_THAN", value: 1000 },
                        { condition: "LESS_THAN", value: 10 },
                    ],
                    null_values_as_zero: true,
                },
            } as Dashboard["filters"];

            const result = yamlFilterContextToDeclarative("dash1", filters);
            const convertedFilters = (result.filterContext.content as any).filters;

            expect(convertedFilters[0].dashboardMeasureValueFilter.conditions).toEqual([
                { comparison: { operator: "GREATER_THAN", value: 1000, treatNullValuesAs: 0 } },
                { comparison: { operator: "LESS_THAN", value: 10, treatNullValuesAs: 0 } },
            ]);
        });

        it("should convert measure value filter with multiple OR-ed conditions", () => {
            const filters = {
                mvf_orders: {
                    type: "metric_value_filter",
                    using: "metric/orders",
                    conditions: [
                        { condition: "GREATER_THAN", value: 1000 },
                        { condition: "LESS_THAN", value: 10 },
                    ],
                },
            } as Dashboard["filters"];

            const result = yamlFilterContextToDeclarative("dash1", filters);
            const convertedFilters = (result.filterContext.content as any).filters;

            expect(convertedFilters[0].dashboardMeasureValueFilter.conditions).toEqual([
                { comparison: { operator: "GREATER_THAN", value: 1000 } },
                { comparison: { operator: "LESS_THAN", value: 10 } },
            ]);
        });

        it("should convert measure value filter with no conditions (All)", () => {
            const filters = {
                mvf_orders: {
                    type: "metric_value_filter",
                    using: "metric/orders",
                },
            } as Dashboard["filters"];

            const result = yamlFilterContextToDeclarative("dash1", filters);
            const convertedFilters = (result.filterContext.content as any).filters;

            expect(convertedFilters[0].dashboardMeasureValueFilter).toEqual({
                measure: { identifier: { id: "orders", type: "metric" } },
                localIdentifier: "mvf_orders",
            });
        });

        it("should extract measure value filter config (mode only) and keep title on filter", () => {
            const filters = {
                mvf_orders: {
                    type: "metric_value_filter",
                    using: "metric/orders",
                    title: "# of Orders",
                    mode: "hidden",
                    conditions: [{ condition: "GREATER_THAN", value: 100 }],
                },
            } as Dashboard["filters"];

            const result = yamlFilterContextToDeclarative("dash1", filters);

            // Mode is extracted to config (matches attribute filter pattern)
            expect(result.measureValueFilterConfigs).toEqual([
                {
                    localIdentifier: "mvf_orders",
                    mode: "hidden",
                },
            ]);
            // Title stays on the filter itself
            expect((result.filterContext.content as any).filters[0].dashboardMeasureValueFilter.title).toBe(
                "# of Orders",
            );
        });

        it("should round-trip measure value filter (single comparison)", () => {
            const input = makeDashboard({
                filters: {
                    mvf_orders: {
                        type: "metric_value_filter",
                        using: "metric/order_amount",
                        conditions: [{ condition: "GREATER_THAN", value: 10000 }],
                    },
                } as any,
            });

            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            const { json } = declarativeDashboardToYaml(
                emptyFromEntities,
                dashboard,
                filterContext ? [filterContext] : [],
            );

            expect(json.filters?.["mvf_orders"]).toEqual({
                type: "metric_value_filter",
                using: "metric/order_amount",
                conditions: [{ condition: "GREATER_THAN", value: 10000 }],
            });
        });

        it("should round-trip measure value filter with dimensionality", () => {
            const input = makeDashboard({
                filters: {
                    mvf_orders: {
                        type: "metric_value_filter",
                        using: "metric/order_amount",
                        conditions: [{ condition: "GREATER_THAN", value: 10000 }],
                        dimensionality: ["label/product.category", "label/region"],
                    },
                } as any,
            });

            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            const { json } = declarativeDashboardToYaml(
                emptyFromEntities,
                dashboard,
                filterContext ? [filterContext] : [],
            );

            expect(json.filters?.["mvf_orders"]).toEqual({
                type: "metric_value_filter",
                using: "metric/order_amount",
                conditions: [{ condition: "GREATER_THAN", value: 10000 }],
                dimensionality: ["label/product.category", "label/region"],
            });
        });

        it("should round-trip measure value filter (range)", () => {
            const input = makeDashboard({
                filters: {
                    mvf_revenue: {
                        type: "metric_value_filter",
                        using: "metric/revenue",
                        conditions: [{ condition: "BETWEEN", from: 100, to: 1000 }],
                        null_values_as_zero: true,
                    },
                } as any,
            });

            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            const { json } = declarativeDashboardToYaml(
                emptyFromEntities,
                dashboard,
                filterContext ? [filterContext] : [],
            );

            expect(json.filters?.["mvf_revenue"]).toEqual({
                type: "metric_value_filter",
                using: "metric/revenue",
                conditions: [{ condition: "BETWEEN", from: 100, to: 1000 }],
                null_values_as_zero: true,
            });
        });

        it("should round-trip measure value filter (multiple conditions)", () => {
            const input = makeDashboard({
                filters: {
                    mvf_orders: {
                        type: "metric_value_filter",
                        using: "metric/orders",
                        conditions: [
                            { condition: "GREATER_THAN", value: 1000 },
                            { condition: "LESS_THAN", value: 10 },
                        ],
                    },
                } as any,
            });

            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            const { json } = declarativeDashboardToYaml(
                emptyFromEntities,
                dashboard,
                filterContext ? [filterContext] : [],
            );

            expect(json.filters?.["mvf_orders"]).toEqual({
                type: "metric_value_filter",
                using: "metric/orders",
                conditions: [
                    { condition: "GREATER_THAN", value: 1000 },
                    { condition: "LESS_THAN", value: 10 },
                ],
            });
        });

        it("should round-trip measure value filter (no conditions = All)", () => {
            const input = makeDashboard({
                filters: {
                    mvf_orders: {
                        type: "metric_value_filter",
                        using: "metric/orders",
                    },
                } as any,
            });

            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            const { json } = declarativeDashboardToYaml(
                emptyFromEntities,
                dashboard,
                filterContext ? [filterContext] : [],
            );

            expect(json.filters?.["mvf_orders"]).toEqual({
                type: "metric_value_filter",
                using: "metric/orders",
            });
        });

        it("should round-trip measure value filter with mode and title config", () => {
            const input = makeDashboard({
                filters: {
                    mvf_orders: {
                        type: "metric_value_filter",
                        using: "metric/orders",
                        title: "# of Orders",
                        mode: "hidden",
                        conditions: [{ condition: "GREATER_THAN", value: 100 }],
                    },
                } as any,
            });

            const { dashboard, filterContext } = yamlDashboardToDeclarative(emptyEntities, input);
            const { json } = declarativeDashboardToYaml(
                emptyFromEntities,
                dashboard,
                filterContext ? [filterContext] : [],
            );

            expect(json.filters?.["mvf_orders"]).toEqual({
                type: "metric_value_filter",
                using: "metric/orders",
                title: "# of Orders",
                mode: "hidden",
                conditions: [{ condition: "GREATER_THAN", value: 100 }],
            });
        });
    });

    describe("dashboard parameters round trip", () => {
        const topN = {
            ref: { identifier: { id: "top_n", type: "parameter" } },
            parameterType: "NUMBER",
        };
        const region = {
            ref: { identifier: { id: "region", type: "parameter" } },
            parameterType: "STRING",
            value: "Europe",
            label: "Region",
            mode: "readonly",
        };
        const twoTabs = [
            { id: "t1", title: "One", sections: [] },
            { id: "t2", title: "Two", sections: [] },
        ] as Dashboard["tabs"];

        function declarative(input: Dashboard) {
            const { dashboard, filterContext, tabFilterContexts } = yamlDashboardToDeclarative(
                emptyEntities,
                input,
            );
            const filterContexts = [...(filterContext ? [filterContext] : []), ...(tabFilterContexts ?? [])];
            return { dashboard, content: dashboard.content as any, filterContexts };
        }

        function roundTrip({ dashboard, filterContexts }: ReturnType<typeof declarative>) {
            const { json } = declarativeDashboardToYaml(emptyFromEntities, dashboard, filterContexts);
            const back = yamlDashboardToDeclarative(emptyEntities, json).dashboard.content as any;
            return { json, back };
        }

        it("keeps parameters of an untitled single tab mirrored at the root (the shape the UI saves)", () => {
            const input = declarative(makeDashboard({ sections: [] }));
            input.content.tabs[0].parameters = [topN];
            input.content.parameters = [topN];

            const { json, back } = roundTrip(input);

            expect(json.version).toBe("2");
            expect(json.tabs).toBeUndefined();
            expect(json.parameters).toEqual([{ id: "top_n", type: "NUMBER" }]);
            expect(back.tabs[0].parameters).toEqual([topN]);
            expect(back.parameters).toEqual([topN]);
        });

        it("keeps parameters of an untitled single tab in version 3 (the shape the assistant gets)", () => {
            const input = declarative(makeDashboard({ version: "3", sections: [] }));
            input.content.tabs[0].parameters = [topN];

            const { json, back } = roundTrip(input);

            expect(json.version).toBe("3");
            expect(json.tabs).toBeUndefined();
            expect(json.parameters).toEqual([{ id: "top_n", type: "NUMBER" }]);
            expect(back.tabs[0].parameters).toEqual([topN]);
            expect(back).not.toHaveProperty("parameters");
        });

        it("keeps parameters of a titled single tab", () => {
            const input = declarative(makeDashboard({ sections: [] }));
            input.content.tabs[0].title = "Main";
            input.content.tabs[0].parameters = [topN];
            input.content.parameters = [topN];

            const { json, back } = roundTrip(input);

            expect(json.tabs?.[0].parameters).toEqual([{ id: "top_n", type: "NUMBER" }]);
            expect(back.tabs[0].parameters).toEqual([topN]);
            expect(back.parameters).toEqual([topN]);
        });

        it.each(["2", "3"] as const)("keeps different parameters per tab in version %s", (version) => {
            const input = declarative(makeDashboard({ version, sections: undefined, tabs: twoTabs }));
            input.content.tabs[0].parameters = [topN];
            input.content.tabs[1].parameters = [region];

            const { json, back } = roundTrip(input);

            expect(json.version).toBe(version);
            expect(json.tabs?.[1].parameters).toEqual([
                { id: "region", type: "STRING", value: "Europe", title: "Region", mode: "readonly" },
            ]);
            expect(back.tabs[0].parameters).toEqual([topN]);
            expect(back.tabs[1].parameters).toEqual([region]);
            expect(back.parameters).toEqual(version === "2" ? [topN] : undefined);
        });

        it("keeps legacy root-only parameters of a dashboard without tabs", () => {
            const input = declarative(makeDashboard({ sections: [] }));
            delete input.content.tabs;
            input.content.parameters = [topN];

            const { json, back } = roundTrip(input);

            expect(json.parameters).toEqual([{ id: "top_n", type: "NUMBER" }]);
            expect(back.tabs[0].parameters).toEqual([topN]);
            expect(back.parameters).toEqual([topN]);
        });

        it("gives legacy root parameters to an untitled single tab without its own", () => {
            const input = declarative(makeDashboard({ sections: [] }));
            input.content.parameters = [topN];

            const { json, back } = roundTrip(input);

            expect(json.parameters).toEqual([{ id: "top_n", type: "NUMBER" }]);
            expect(back.tabs[0].parameters).toEqual([topN]);
        });

        it("gives legacy root parameters to tabs that all lack their own", () => {
            const input = declarative(makeDashboard({ sections: undefined, tabs: twoTabs }));
            input.content.parameters = [topN];

            const { back } = roundTrip(input);

            expect(back.tabs[0].parameters).toEqual([topN]);
            expect(back.tabs[1].parameters).toEqual([topN]);
        });

        it.each([{ tabParameters: undefined }, { tabParameters: [] }])(
            "returns a tab with parameters $tabParameters without the key",
            ({ tabParameters }) => {
                const input = declarative(makeDashboard({ sections: undefined, tabs: twoTabs }));
                input.content.tabs[0].parameters = [topN];
                input.content.tabs[1].parameters = tabParameters;

                const { json, back } = roundTrip(input);

                expect(json.tabs?.[1]).not.toHaveProperty("parameters");
                expect(back.tabs[1]).not.toHaveProperty("parameters");
            },
        );

        it("does not give a tab without parameters the list mirrored at the root", () => {
            const input = declarative(makeDashboard({ sections: undefined, tabs: twoTabs }));
            input.content.tabs[0].parameters = [topN];
            input.content.parameters = [topN];

            const { json, back } = roundTrip(input);

            expect(json.tabs?.[1]).not.toHaveProperty("parameters");
            expect(back.tabs[1]).not.toHaveProperty("parameters");
        });

        it("keeps a zero value", () => {
            const input = declarative(makeDashboard({ sections: [] }));
            input.content.tabs[0].parameters = [{ ...topN, value: 0 }];

            const { json, back } = roundTrip(input);

            expect(json.parameters).toEqual([{ id: "top_n", type: "NUMBER", value: 0 }]);
            expect(back.tabs[0].parameters).toEqual([{ ...topN, value: 0 }]);
        });

        it("reads an explicit active mode in YAML as no mode", () => {
            const input = makeDashboard({
                sections: [],
                parameters: [{ id: "top_n", type: "NUMBER", mode: "active" }],
            });

            const content = yamlDashboardToDeclarative(emptyEntities, input).dashboard.content as any;

            expect(content.tabs[0].parameters).toEqual([topN]);
        });

        it("keeps a hidden mode", () => {
            const input = declarative(makeDashboard({ sections: [] }));
            input.content.tabs[0].parameters = [{ ...topN, mode: "hidden" }];

            const { json, back } = roundTrip(input);

            expect(json.parameters).toEqual([{ id: "top_n", type: "NUMBER", mode: "hidden" }]);
            expect(back.tabs[0].parameters).toEqual([{ ...topN, mode: "hidden" }]);
        });

        it("leaves an active mode out of the YAML and the declarative model", () => {
            const input = declarative(makeDashboard({ sections: [] }));
            input.content.tabs[0].parameters = [{ ...topN, mode: "active" }];

            const { json, back } = roundTrip(input);

            expect(json.parameters).toEqual([{ id: "top_n", type: "NUMBER" }]);
            expect(back.tabs[0].parameters).toEqual([topN]);
        });

        it("rejects tabs together with root parameters", () => {
            const input = makeDashboard({
                sections: undefined,
                tabs: twoTabs,
                parameters: [{ id: "top_n", type: "NUMBER" }],
            });

            expect(() => yamlDashboardToDeclarative(emptyEntities, input)).toThrow(/tabs/);
        });
    });
});
