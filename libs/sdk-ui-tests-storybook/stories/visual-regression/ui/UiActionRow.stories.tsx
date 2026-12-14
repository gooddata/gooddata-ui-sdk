// (C) 2026 GoodData Corporation

import { type CSSProperties } from "react";

import { action } from "storybook/actions";

import { UiActionRow } from "@gooddata/sdk-ui-kit";

import { type IStoryParameters, State } from "../../_infra/backstopScenario.js";
import { wrapWithTheme } from "../themeWrapper.js";

export default {
    title: "15 Ui/UiActionRow",
};

const READY = { readySelector: { selector: ".screenshot-target", state: State.Attached } };
const MOBILE = [{ label: "mobile", width: 390, height: 844 }];

const columnStyle: CSSProperties = {
    display: "grid",
    gap: 8,
    padding: 16,
    maxWidth: 560,
};

const LONG_TITLE =
    "Which product categories had the largest drop in gross profit in the last quarter compared to the quarter before";
const LONG_DESCRIPTION =
    "The answer compares each category with the previous period, lists the main drivers, and proposes the next question.";

function UiActionRowExamples() {
    return (
        <div className="library-component screenshot-target">
            <h4>Stacked</h4>
            <div style={columnStyle}>
                <UiActionRow
                    title="Spot unusual months"
                    description="Are there any anomalies in revenue by month?"
                    iconBefore="trendUp"
                    onClick={action("onClick")}
                    dataTestId="s-row-stacked"
                />
                <UiActionRow
                    title="Without icon"
                    description="The text starts at the edge of the row."
                    onClick={action("onClick")}
                />
                <UiActionRow title="Title only" iconBefore="search" onClick={action("onClick")} />
                <UiActionRow
                    title={LONG_TITLE}
                    description={LONG_DESCRIPTION}
                    iconBefore="pieChart"
                    onClick={action("onClick")}
                />
                <UiActionRow
                    title="Outlined surface"
                    description="A link that opens in a new tab."
                    iconBefore="book"
                    iconAfter="externalLink"
                    surface="outlined"
                    href="https://example.com"
                    target="_blank"
                />
            </div>
            <h4>Inline</h4>
            <div style={columnStyle}>
                <UiActionRow
                    layout="inline"
                    surface="outlined"
                    title="Why did profit drop in March?"
                    meta="Answer ready"
                    trailingLabel="Continue"
                    onClick={action("onClick")}
                    dataTestId="s-row-inline"
                />
                <UiActionRow
                    layout="inline"
                    surface="outlined"
                    title={LONG_TITLE}
                    meta="Answer ready"
                    trailingLabel="Continue"
                    onClick={action("onClick")}
                />
                <UiActionRow layout="inline" title="Plain surface" onClick={action("onClick")} />
            </div>
            <h4>Loading</h4>
            <div style={columnStyle} className="no-animations">
                <UiActionRow
                    title="Spot unusual months"
                    description="Are there any anomalies in revenue by month?"
                    iconBefore="trendUp"
                    isLoading
                />
                <UiActionRow
                    layout="inline"
                    surface="outlined"
                    title="Why did profit drop in March?"
                    meta="Answer ready"
                    trailingLabel="Continue"
                    isLoading
                />
            </div>
        </div>
    );
}

export function Default() {
    return <UiActionRowExamples />;
}
Default.parameters = {
    kind: "default",
    screenshots: {
        default: READY,
        hover: {
            ...READY,
            hoverSelector: '[data-testid="s-row-stacked"]',
            postInteractionWait: { delay: 400 },
        },
        "hover-inline": {
            ...READY,
            hoverSelector: '[data-testid="s-row-inline"]',
            postInteractionWait: { delay: 400 },
        },
        focus: {
            ...READY,
            keyPressSelector: { selector: '[data-testid="s-row-stacked"]', keyPress: "Tab" },
            postInteractionWait: { delay: 500 },
        },
        mobile: { ...READY, viewports: MOBILE },
    },
} satisfies IStoryParameters;

export const Themed = () => wrapWithTheme(<UiActionRowExamples />);
Themed.parameters = {
    kind: "themed",
    screenshot: READY,
} satisfies IStoryParameters;

export function Interface() {
    return (
        <div className="library-component" style={{ width: 480, padding: 16 }}>
            <UiActionRow
                title="Spot unusual months"
                description="Are there any anomalies in revenue by month?"
                iconBefore="trendUp"
                onClick={action("onClick")}
            />
        </div>
    );
}
Interface.parameters = { kind: "interface" } satisfies IStoryParameters;
