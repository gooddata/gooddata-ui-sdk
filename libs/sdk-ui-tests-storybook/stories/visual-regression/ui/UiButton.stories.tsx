// (C) 2020-2026 GoodData Corporation

import { IntlWrapper } from "@gooddata/sdk-ui";
import { ComponentTable, type IUiButtonProps, UiButton, propCombinationsFor } from "@gooddata/sdk-ui-kit";

import { type IStoryParameters, State } from "../../_infra/backstopScenario.js";
import { wrapWithTheme } from "../themeWrapper.js";

const propCombination = propCombinationsFor({ label: "Apply" } as IUiButtonProps);

const allSizes = propCombination("size", ["small", "medium", "large", "xlarge"]);
const allVariants = propCombination("variant", [
    "primary",
    "secondary",
    "tertiary",
    "popout",
    "link",
    "linkDimmed",
    "dropdownInline",
    "tooltip",
    "danger",
]);
const allIconLeft = propCombination("iconBefore", ["check", "plus", "sync"]);
const allIconRight = propCombination("iconAfter", ["check", "plus", "sync"]);
const disabled = propCombination("isDisabled", [true]);

const pendingPropCombination = propCombinationsFor({ label: "Apply", isPending: true } as IUiButtonProps);
const allPendingSizes = pendingPropCombination("size", ["small", "medium", "large", "xlarge"]);
const allPendingIconLeft = pendingPropCombination("iconBefore", ["check"]);
const allPendingIconRight = pendingPropCombination("iconAfter", ["check"]);

function UiButtonTest({ showCode }: { showCode?: boolean }) {
    return (
        <div className="screenshot-target">
            <ComponentTable
                columnsBy={allVariants}
                rowsBy={[allSizes, allIconLeft, allIconRight, disabled]}
                Component={UiButton}
                codeSnippet={showCode ? "UiButton" : undefined}
                align="center"
                cellWidth={200}
            />
        </div>
    );
}

export default {
    title: "15 Ui/UiButton",
};

export function FullFeaturedButton() {
    return <UiButtonTest />;
}
FullFeaturedButton.parameters = {
    kind: "full-featured button",
    screenshot: { readySelector: { selector: ".screenshot-target", state: State.Attached } },
} satisfies IStoryParameters;

export const Themed = () => wrapWithTheme(<UiButtonTest />);
Themed.parameters = {
    kind: "themed",
    screenshot: { readySelector: { selector: ".screenshot-target", state: State.Attached } },
} satisfies IStoryParameters;

export function Interface() {
    return <UiButtonTest showCode />;
}
Interface.parameters = { kind: "interface" } satisfies IStoryParameters;

export function Pending() {
    return (
        <IntlWrapper>
            <div className="screenshot-target no-animations">
                <ComponentTable
                    columnsBy={allVariants}
                    rowsBy={[allPendingSizes, allPendingIconLeft, allPendingIconRight]}
                    Component={UiButton}
                    align="center"
                    cellWidth={200}
                />
            </div>
        </IntlWrapper>
    );
}
Pending.parameters = {
    kind: "pending",
    screenshot: { readySelector: { selector: ".screenshot-target", state: State.Attached } },
} satisfies IStoryParameters;
