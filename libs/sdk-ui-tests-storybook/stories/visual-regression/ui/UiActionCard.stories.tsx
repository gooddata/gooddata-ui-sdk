// (C) 2026 GoodData Corporation

import { type CSSProperties } from "react";

import { action } from "storybook/actions";

import { type IUiActionCardProps, UiActionCard } from "@gooddata/sdk-ui-kit";

import { type IStoryParameters, State } from "../../_infra/backstopScenario.js";
import { wrapWithTheme } from "../themeWrapper.js";

export default {
    title: "15 Ui/UiActionCard",
};

const READY = { readySelector: { selector: ".screenshot-target", state: State.Attached } };
const MOBILE = [{ label: "mobile", width: 390, height: 844 }];

const gridStyle: CSSProperties = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 16,
    padding: 16,
    maxWidth: 760,
};

const mediaStyle: CSSProperties = {
    display: "block",
    width: "100%",
    height: "100%",
    background:
        "repeating-linear-gradient(135deg, var(--gd-palette-complementary-3) 0 12px, var(--gd-palette-complementary-2) 12px 24px)",
};

const DESCRIPTION = "Ask a question in plain language and get an answer from your data.";

function Cards(props: Partial<IUiActionCardProps>) {
    return (
        <div style={gridStyle}>
            <UiActionCard
                title="Build an AI agent"
                description={DESCRIPTION}
                media={<span style={mediaStyle} />}
                onClick={action("onClick")}
                dataTestId="s-card-media"
                {...props}
            />
            <UiActionCard
                title="Create a dashboard"
                description={DESCRIPTION}
                iconBefore="dashboard"
                onClick={action("onClick")}
                dataTestId="s-card-icon"
                {...props}
            />
            <UiActionCard
                title="Read the documentation for embedded analytics"
                description="Opens outside of the application."
                assistiveText="Opens in a new tab."
                iconBefore="code"
                iconAfter="externalLink"
                href="https://example.com"
                target="_blank"
                dataTestId="s-card-external"
                {...props}
            />
        </div>
    );
}

function UiActionCardExamples() {
    return (
        <div className="library-component screenshot-target">
            <h4>Raised</h4>
            <Cards variant="raised" />
            <h4>Flat</h4>
            <Cards variant="flat" />
            <h4>Title only</h4>
            <div style={gridStyle}>
                <UiActionCard title="Title only" onClick={action("onClick")} />
                <UiActionCard title="Title only, flat" variant="flat" onClick={action("onClick")} />
            </div>
            <h4>Loading</h4>
            <div className="no-animations">
                <Cards isLoading />
            </div>
        </div>
    );
}

export function Default() {
    return <UiActionCardExamples />;
}
Default.parameters = {
    kind: "default",
    screenshots: {
        default: READY,
        hover: {
            ...READY,
            hoverSelector: '[data-testid="s-card-media"]',
            postInteractionWait: { delay: 400 },
        },
        "hover-external": {
            ...READY,
            hoverSelector: '[data-testid="s-card-external"]',
            postInteractionWait: { delay: 400 },
        },
        focus: {
            ...READY,
            keyPressSelector: { selector: '[data-testid="s-card-media"]', keyPress: "Tab" },
            postInteractionWait: { delay: 500 },
        },
        mobile: { ...READY, viewports: MOBILE },
    },
} satisfies IStoryParameters;

export const Themed = () => wrapWithTheme(<UiActionCardExamples />);
Themed.parameters = {
    kind: "themed",
    screenshot: READY,
} satisfies IStoryParameters;

export function Interface() {
    return (
        <div className="library-component" style={{ width: 280, padding: 16 }}>
            <UiActionCard
                title="Build an AI agent"
                description={DESCRIPTION}
                iconBefore="aiAgent"
                onClick={action("onClick")}
            />
        </div>
    );
}
Interface.parameters = { kind: "interface" } satisfies IStoryParameters;
