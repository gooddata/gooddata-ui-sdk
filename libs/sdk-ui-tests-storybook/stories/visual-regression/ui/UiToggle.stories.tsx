// (C) 2026 GoodData Corporation

import { ComponentTable, type IUiToggleProps, UiToggle, propCombinationsFor } from "@gooddata/sdk-ui-kit";

import { type IStoryParameters, State } from "../../_infra/backstopScenario.js";
import { wrapWithTheme } from "../themeWrapper.js";

export default {
    title: "15 Ui/UiToggle",
};

const propCombination = propCombinationsFor({} as IUiToggleProps);
const unlabelled = { accessibilityConfig: { ariaLabel: "Toggle" } };

const checked = propCombination("checked", [false, true], unlabelled);
const disabledOff = propCombination("disabled", [true], { ...unlabelled, checked: false });
const disabledOn = propCombination("disabled", [true], { ...unlabelled, checked: true });
const labelEnd = propCombination("label", ["Custom date format"], { checked: true });
const labelStart = propCombination("labelPosition", ["start"], {
    checked: false,
    label: "Custom date format",
});
const labelDisabled = propCombination("label", ["Custom date format"], { checked: true, disabled: true });

function UiToggleExample({ showCode }: { showCode?: boolean }) {
    return (
        <div className="screenshot-target">
            <ComponentTable
                rowsBy={[checked, disabledOff, disabledOn, labelEnd, labelStart, labelDisabled]}
                Component={UiToggle}
                codeSnippet={showCode ? "UiToggle" : undefined}
            />
        </div>
    );
}

export function Default() {
    return <UiToggleExample />;
}
Default.parameters = {
    kind: "default",
    screenshot: { readySelector: { selector: ".screenshot-target", state: State.Attached } },
} satisfies IStoryParameters;

export const Themed = () => wrapWithTheme(<UiToggleExample />);
Themed.parameters = {
    kind: "themed",
    screenshot: { readySelector: { selector: ".screenshot-target", state: State.Attached } },
} satisfies IStoryParameters;

export function Interface() {
    return <UiToggleExample showCode />;
}
Interface.parameters = { kind: "interface" } satisfies IStoryParameters;
