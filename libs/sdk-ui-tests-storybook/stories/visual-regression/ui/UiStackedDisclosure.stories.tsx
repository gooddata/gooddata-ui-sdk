// (C) 2026 GoodData Corporation

import { type CSSProperties } from "react";

import { action } from "storybook/actions";

import { type IUiStackedDisclosureProps, UiActionRow, UiStackedDisclosure } from "@gooddata/sdk-ui-kit";

import { type IStoryParameters, State } from "../../_infra/backstopScenario.js";
import { wrapWithTheme } from "../themeWrapper.js";

export default {
    title: "15 Ui/UiStackedDisclosure",
};

const READY = { readySelector: { selector: ".screenshot-target", state: State.Attached } };
const MOBILE = [{ label: "mobile", width: 390, height: 844 }];
const TOGGLE = '[data-testid="s-disclosure-toggle"]';

const columnStyle: CSSProperties = {
    display: "grid",
    gap: 24,
    padding: 16,
    maxWidth: 560,
};

const EXAMPLES = [
    ["Spot unusual months", "Are there any anomalies in revenue by month?", "trendUp"],
    ["Find the main drivers", "What changed the gross profit in the last quarter the most?", "pieChart"],
    ["Compare regions", "Which region has the highest average order value?", "earth"],
] as const;

function Disclosure(props: Partial<IUiStackedDisclosureProps> & { isRowLoading?: boolean }) {
    const { isRowLoading, ...rest } = props;
    return (
        <UiStackedDisclosure
            expandLabel="2 more examples"
            collapseLabel="Show fewer"
            onExpandedChange={action("onExpandedChange")}
            accessibilityConfig={{ ariaLabel: "Examples" }}
            {...rest}
        >
            {EXAMPLES.map(([title, description, icon]) => (
                <UiActionRow
                    key={title}
                    title={title}
                    description={description}
                    iconBefore={icon}
                    isLoading={isRowLoading}
                    onClick={action("onClick")}
                />
            ))}
        </UiStackedDisclosure>
    );
}

function UiStackedDisclosureExamples() {
    return (
        <div className="library-component screenshot-target no-animations">
            <div style={columnStyle}>
                <h4>Collapsed</h4>
                <Disclosure dataTestId="s-disclosure" />
                <h4>Expanded</h4>
                <Disclosure defaultExpanded />
                <h4>Docked</h4>
                <Disclosure isDocked />
                <h4>Two visible items</h4>
                <Disclosure visibleCount={2} expandLabel="1 more example" />
                <h4>Every item visible</h4>
                <Disclosure visibleCount={3} />
                <h4>Loading</h4>
                <Disclosure isLoading isRowLoading />
            </div>
        </div>
    );
}

export function Default() {
    return <UiStackedDisclosureExamples />;
}
Default.parameters = {
    kind: "default",
    screenshots: {
        default: READY,
        "hover-toggle": { ...READY, hoverSelector: TOGGLE, postInteractionWait: { delay: 400 } },
        "focus-toggle": {
            ...READY,
            keyPressSelector: {
                selector: '[data-testid="s-disclosure"] .gd-ui-kit-stacked-disclosure__visible button',
                keyPress: "Tab",
            },
            postInteractionWait: { delay: 500 },
        },
        expanded: {
            ...READY,
            clickSelectors: [{ selector: TOGGLE, waitAfter: 600 }],
        },
        mobile: { ...READY, viewports: MOBILE },
        "mobile-expanded": {
            ...READY,
            viewports: MOBILE,
            clickSelectors: [{ selector: TOGGLE, waitAfter: 600 }],
        },
    },
} satisfies IStoryParameters;

export const Themed = () => wrapWithTheme(<UiStackedDisclosureExamples />);
Themed.parameters = {
    kind: "themed",
    screenshot: READY,
} satisfies IStoryParameters;

export function Interface() {
    return (
        <div className="library-component" style={{ width: 480, padding: 16 }}>
            <Disclosure />
        </div>
    );
}
Interface.parameters = { kind: "interface" } satisfies IStoryParameters;
