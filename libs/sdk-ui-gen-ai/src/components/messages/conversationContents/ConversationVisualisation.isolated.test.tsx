// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { configureStore } from "@reduxjs/toolkit";
import { act, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type IUserWorkspaceSettings } from "@gooddata/sdk-backend-spi";
import { type IInsight, type ISeparators, idRef, newBucket, newMeasure } from "@gooddata/sdk-model";
import {
    DataViewFacade,
    type GoodDataSdkError,
    type IDrillEvent,
    type IHeaderPredicate,
    NegativeValuesSdkError,
    NoDataSdkError,
} from "@gooddata/sdk-ui";

import {
    attributeDescriptor,
    createDrillEvent,
    measureDescriptor,
} from "../../../keyDriverAnalysis/drilling.test.fixtures.js";
import { IntlWrapper } from "../../../localization/IntlWrapper.js";
import { type IChatConversationLocalItem } from "../../../model.js";

import {
    ConversationVisualisation,
    type ConversationVisualisationProps,
} from "./ConversationVisualisation.js";

type RecordedProps = {
    insight?: IInsight["insight"];
    locale?: string;
    settings?: unknown;
    colorPalette?: unknown;
    theme?: unknown;
    config?: {
        separators?: ISeparators;
        enableChartSorting?: boolean;
        enableReversedStacking?: boolean;
        enableSeparateTotalLabels?: boolean;
        enableAccessibleTooltip?: boolean;
        cooperativeGestures?: boolean;
        tooltip?: unknown;
        legend?: unknown;
        agGridToken?: string;
        forecast?: unknown;
        anomalies?: unknown;
        clustering?: unknown;
    };
    filters?: unknown;
    drillableItems?: IHeaderPredicate[];
    onDrill?: (event: IDrillEvent) => void;
    onError?: (error: GoodDataSdkError) => void;
    onLoadingChanged?: (loadingState: { isLoading: boolean }) => void;
    onExportReady?: () => void;
    execConfig?: unknown;
};

const rendered: { component: string; props: RecordedProps }[] = [];
const scopedThemes: unknown[] = [];

function recorder(component: string) {
    return function Recorder(props: RecordedProps) {
        rendered.push({ component, props });
        return null;
    };
}

vi.mock("@gooddata/sdk-ui-ext", () => ({
    InsightRenderer: recorder("InsightRenderer"),
    convertInsightToTableDefinition: (insight: IInsight) => ({
        insight: { ...insight.insight, visualizationUrl: "local:table" },
    }),
}));

vi.mock("@gooddata/sdk-ui-pivot/next", () => ({ useAgGridToken: (token?: string) => token }));

vi.mock("@gooddata/sdk-ui-theme-provider", () => ({
    ScopedThemeProvider: ({ children, theme }: { children: ReactNode; theme: unknown }) => {
        scopedThemes.push(theme);
        return children;
    },
    useTheme: () => ({ palette: { complementary: { c8: "#123456" } } }),
}));

const separators: ISeparators = { decimal: ",", thousand: " " };
const settings = {
    userId: "user-1",
    locale: "en-US",
    workspace: "workspace-1",
    separators,
    enableNewPivotTable: true,
    customSetting: true,
} as IUserWorkspaceSettings;
const colorPalette = [{ guid: "1", fill: { r: 18, g: 52, b: 86 } }];
const execConfig = { dataSamplingPercentage: 50 };

const message: IChatConversationLocalItem = {
    id: "message-1",
    localId: "message-1",
    responseId: "response-1",
    role: "assistant",
    type: "item",
    createdAt: 0,
    content: { type: "multipart", parts: [] },
};

function visualizationOf(visualizationUrl: string): IInsight {
    return {
        insight: {
            identifier: "vis-1",
            uri: "/vis-1",
            ref: idRef("vis-1"),
            title: "Total Revenue",
            visualizationUrl,
            buckets: [newBucket("measures", newMeasure("m1"))],
            filters: [],
            sorts: [],
            properties: {},
        },
    };
}

function visualisationElement(
    visualizationUrl: string,
    props: Partial<ConversationVisualisationProps> = {},
    insight: Partial<IInsight["insight"]> = {},
) {
    const base = visualizationOf(visualizationUrl);

    return (
        <Provider store={configureStore({ reducer: () => ({}) })}>
            <IntlWrapper>
                <ConversationVisualisation
                    message={message}
                    visualization={{ insight: { ...base.insight, ...insight } }}
                    separators={separators}
                    {...props}
                />
            </IntlWrapper>
        </Provider>
    );
}

function renderVisualisation(
    visualizationUrl: string,
    props: Partial<ConversationVisualisationProps> = {},
    insight: Partial<IInsight["insight"]> = {},
) {
    return render(visualisationElement(visualizationUrl, props, insight));
}

function drillContext(granularity?: string) {
    const dataView = createDrillEvent().dataView;
    const descriptor = attributeDescriptor(granularity ? "date" : "category", granularity);
    const headers = ["2023-01-01", "2024-01-01"].map((value) => ({
        ...descriptor,
        attributeHeaderItem: { uri: value, name: value, normalizedValue: value },
    }));
    const resultView = {
        ...dataView,
        result: {
            ...dataView.result,
            dimensions: [dataView.result.dimensions[0], { headers: [descriptor] }],
        },
        headerItems: [dataView.headerItems[0], [headers]],
    } as unknown as typeof dataView;

    return { dv: DataViewFacade.for(resultView) };
}

describe("ConversationVisualisation", () => {
    beforeEach(() => {
        rendered.length = 0;
        scopedThemes.length = 0;
    });

    it.each([
        "area",
        "bar",
        "bubble",
        "bullet",
        "column",
        "combo",
        "dependencywheel",
        "donut",
        "funnel",
        "headline",
        "heatmap",
        "line",
        "pie",
        "pushpin",
        "geo",
        "pyramid",
        "radar",
        "repeater",
        "sankey",
        "scatter",
        "table",
        "treemap",
        "waterfall",
    ])("renders a %s insight through InsightRenderer", (visualizationType) => {
        const visualizationUrl = `local:${visualizationType}`;
        const insight = visualizationOf(visualizationUrl).insight;

        renderVisualisation(visualizationUrl, {
            settings,
            colorPalette: [...colorPalette],
            execConfig,
            enableAccessibleChartTooltip: true,
        });

        expect(rendered).toHaveLength(1);
        expect(rendered[0].component).toBe("InsightRenderer");
        expect(rendered[0].props).toMatchObject({
            insight: { insight },
            settings,
            colorPalette,
            execConfig,
            locale: "en-US",
            config: {
                separators,
                enableChartSorting: true,
                enableReversedStacking: true,
                enableSeparateTotalLabels: true,
                enableAccessibleTooltip: true,
                cooperativeGestures: true,
                tooltip: { className: "gd-gen-ai-chat__vis_tooltip" },
                legend: { responsive: "autoPositionWithPopup" },
            },
        });
        expect(rendered[0].props).not.toHaveProperty("filters");
        expect(rendered[0].props.onDrill).toEqual(expect.any(Function));
        expect(rendered[0].props.onError).toEqual(expect.any(Function));
        expect(rendered[0].props.onExportReady).toEqual(expect.any(Function));
    });

    it("maps forecast and anomaly detection controls for line insights", () => {
        renderVisualisation(
            "local:line",
            {},
            {
                properties: {
                    controls: {
                        forecast: { period: 5, confidence: 0.8, seasonal: true },
                        anomalyDetection: { sensitivity: "high", color: "#123456", size: "medium" },
                    },
                },
            },
        );

        expect(rendered[0].props.config).toMatchObject({
            forecast: { enabled: true, period: 5, confidence: 0.8, seasonal: true },
            anomalies: {
                enabled: true,
                sensitivity: "high",
                color: { type: "rgb", value: { r: 18, g: 52, b: 86 } },
                size: "medium",
            },
        });
    });

    it("only advertises chat chart drilling when the execution has eligible date values", () => {
        const onDrillFired = vi.fn();
        renderVisualisation(
            "local:bar",
            { enableDrilling: true, enableChangeAnalysis: true, onDrillFired },
            {
                buckets: [
                    newBucket(
                        "measures",
                        newMeasure("revenue", (measure) => measure.localId("revenue")),
                    ),
                ],
            },
        );

        const { drillableItems, onDrill } = rendered[0].props;
        const [predicate] = drillableItems!;
        expect(predicate(measureDescriptor, drillContext())).toBe(false);
        expect(predicate(measureDescriptor, drillContext("YEAR"))).toBe(true);

        const categoryEvent = createDrillEvent();
        categoryEvent.drillContext.intersection = [categoryEvent.drillContext.intersection![0]];
        act(() => onDrill?.(categoryEvent));
        expect(onDrillFired).toHaveBeenLastCalledWith(null);

        act(() => onDrill?.(createDrillEvent()));
        expect(onDrillFired).toHaveBeenLastCalledWith(
            expect.objectContaining({ keyDriverData: expect.any(Array), event: expect.any(Object) }),
        );
    });

    it("passes the second-granularity setting into chat chart drillability", () => {
        renderVisualisation(
            "local:bar",
            { enableDrilling: true, enableChangeAnalysis: true, enableSecondGranularities: true },
            {
                buckets: [
                    newBucket(
                        "measures",
                        newMeasure("revenue", (measure) => measure.localId("revenue")),
                    ),
                ],
            },
        );

        const [predicate] = rendered[0].props.drillableItems!;
        expect(
            predicate(measureDescriptor, { dv: DataViewFacade.for(createDrillEvent(1, "SECOND").dataView) }),
        ).toBe(true);
    });

    it("notifies when a visualization renders successfully", () => {
        const onVisualisationSuccess = vi.fn();
        renderVisualisation("local:bar", { onVisualisationSuccess });

        act(() => rendered[0].props.onExportReady?.());

        expect(onVisualisationSuccess).toHaveBeenCalledTimes(1);
    });

    it("shows the SDK loading indicator until chart data loads and on subsequent loads", () => {
        renderVisualisation("local:bar");
        const onLoadingChanged = rendered[0].props.onLoadingChanged!;

        expect(screen.getByRole("status").querySelectorAll("circle")).toHaveLength(3);

        act(() => onLoadingChanged({ isLoading: false }));
        expect(screen.queryByRole("status")).not.toBeInTheDocument();

        act(() => onLoadingChanged({ isLoading: true }));
        expect(screen.getByRole("status")).toBeInTheDocument();
    });

    it("shows the loading indicator for a replacement insight", () => {
        const { rerender } = renderVisualisation("local:bar");
        act(() => rendered[0].props.onLoadingChanged?.({ isLoading: false }));

        rerender(visualisationElement("local:line"));

        expect(screen.getByRole("status")).toBeInTheDocument();
    });

    it("keeps the chart visible when saving changes the insight title and identifier", () => {
        const { rerender } = renderVisualisation("local:bar");
        act(() => rendered[0].props.onLoadingChanged?.({ isLoading: false }));

        rerender(visualisationElement("local:bar", {}, { title: "Saved title" }));
        expect(screen.queryByRole("status")).not.toBeInTheDocument();

        rerender(visualisationElement("local:bar", {}, { title: "Saved title", identifier: "saved-vis-1" }));

        expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });

    it.each([false, true])("leaves table loading to the table renderer (table toggle: %s)", (isTable) => {
        renderVisualisation(isTable ? "local:bar" : "local:table", { isTable });

        act(() => rendered[0].props.onLoadingChanged?.({ isLoading: true }));

        expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });

    it("accepts a successful repeater render after an earlier insight failed", () => {
        const onVisualisationSuccess = vi.fn();
        const { rerender } = renderVisualisation("local:repeater", { onVisualisationSuccess });

        act(() => rendered[0].props.onError?.(new NoDataSdkError()));
        rerender(
            visualisationElement(
                "local:repeater",
                { onVisualisationSuccess },
                { identifier: "vis-2", uri: "/vis-2", ref: idRef("vis-2") },
            ),
        );
        act(() => rendered[1].props.onLoadingChanged?.({ isLoading: false }));

        expect(onVisualisationSuccess).toHaveBeenCalledTimes(1);
    });

    it("maps clustering controls only for scatter insights", () => {
        const controls = { clustering: { numberOfClusters: 5, threshold: 0.1 } };

        renderVisualisation("local:scatter", {}, { properties: { controls } });
        renderVisualisation("local:bar", {}, { properties: { controls } });

        expect(rendered[0].props.config).toMatchObject({
            clustering: { enabled: true, numberOfClusters: 5, threshold: 0.1 },
        });
        expect(rendered[1].props.config).not.toHaveProperty("clustering");
    });

    it("uses the custom KPI theme for generic rendering", () => {
        renderVisualisation("local:headline");

        expect(scopedThemes).toHaveLength(1);
        expect(scopedThemes[0]).toMatchObject({
            kpi: {
                primaryMeasureColor: "#123456",
                secondaryInfoColor: "#123456",
            },
        });
        expect(rendered[0].props).not.toHaveProperty("theme");
    });

    it("renders the table toggle as a converted insight", () => {
        renderVisualisation("local:bar", { isTable: true, settings, agGridToken: "token" });

        expect(rendered).toHaveLength(1);
        expect(rendered[0]).toMatchObject({
            component: "InsightRenderer",
            props: {
                insight: {
                    insight: {
                        visualizationUrl: "local:table",
                    },
                },
                settings,
                config: { agGridToken: "token", separators },
            },
        });
    });

    it.each([false, true])("renders the no-data error for chart and table mode", (isTable) => {
        renderVisualisation("local:bar", { isTable });

        act(() => rendered[0].props.onError?.(new NoDataSdkError()));

        expect(screen.getByText("No data")).toBeInTheDocument();
        expect(screen.getByText("No data for your filter selection.")).toBeInTheDocument();
        expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });

    it("renders the generic error for a chart that cannot be displayed", () => {
        renderVisualisation("local:pie");

        act(() => rendered[0].props.onError?.(new NegativeValuesSdkError()));

        expect(screen.getByText("Sorry, we can't display this visualization")).toBeInTheDocument();
        expect(screen.getByText("Contact your administrator.")).toBeInTheDocument();
        expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });
});
