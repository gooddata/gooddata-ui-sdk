// (C) 2026 GoodData Corporation

import { useState } from "react";

import { type Decorator } from "@storybook/react-vite";
import { action } from "storybook/actions";
import { screen, userEvent } from "storybook/test";

import { IntlWrapper } from "@gooddata/sdk-ui";
import { type IUiAwsRegionComboboxProps, UiAwsRegionCombobox } from "@gooddata/sdk-ui-kit";

import {
    type INeobackstopScenarioConfig,
    type IStoryParameters,
    State,
} from "../../_infra/backstopScenario.js";

const closedScreenshot = {
    readySelector: { selector: ".screenshot-target", state: State.Attached },
} satisfies INeobackstopScenarioConfig;

// The play function opens the list, which is placed next to the field once it is in the page
const openedScreenshot = {
    readySelector: { selector: '[role="listbox"]', state: State.Visible },
    delay: { postReady: 200 },
} satisfies INeobackstopScenarioConfig;

const ERROR_ID = "aws-region-error";

function RegionField({
    initialValue = "",
    size,
    isError = false,
}: { initialValue?: string } & Pick<IUiAwsRegionComboboxProps, "size" | "isError">) {
    const [value, setValue] = useState(initialValue);
    return (
        <div className="screenshot-target library-component-light" style={{ width: 360, padding: 20 }}>
            <label htmlFor="aws-region" style={{ display: "block", marginBottom: 5 }}>
                Region
            </label>
            <UiAwsRegionCombobox
                id="aws-region"
                value={value}
                onChange={(next) => {
                    action("onChange")(next);
                    setValue(next);
                }}
                size={size}
                isError={isError}
                accessibilityConfig={{
                    ariaRequired: true,
                    ariaDescribedBy: isError ? ERROR_ID : undefined,
                }}
                dataTestId="s-aws-region"
            />
            {isError ? (
                <div
                    id={ERROR_ID}
                    style={{ marginTop: 5, fontSize: 12, color: "var(--gd-palette-error-base)" }}
                >
                    Select a region or enter a region code.
                </div>
            ) : null}
        </div>
    );
}

// ↓ opens the list in every state of the field, as a click opens it only on a picked region
async function openList() {
    (await screen.findByRole("combobox", { name: "Region" })).focus();
    await userEvent.keyboard("{ArrowDown}");
}

export default {
    title: "15 Ui/UiAwsRegionCombobox",
    decorators: [
        (Story) => (
            <IntlWrapper>
                <Story />
            </IntlWrapper>
        ),
    ] satisfies Decorator[],
};

// The whole list is too long to show both groups, so a typed part of a code keeps regions of both in it
export function Opened() {
    return <RegionField initialValue="east-1" />;
}
Opened.parameters = { kind: "opened", screenshot: openedScreenshot } satisfies IStoryParameters;
Opened.play = openList;

export function Selected() {
    return <RegionField initialValue="eu-central-1" />;
}
Selected.parameters = { kind: "selected", screenshot: closedScreenshot } satisfies IStoryParameters;

export function SovereignCloud() {
    return <RegionField initialValue="eusc-de-east-1" />;
}
SovereignCloud.parameters = {
    kind: "sovereign cloud",
    screenshot: closedScreenshot,
} satisfies IStoryParameters;

export function Small() {
    return <RegionField initialValue="eu-central-1" size="small" />;
}
Small.parameters = { kind: "small", screenshot: closedScreenshot } satisfies IStoryParameters;

export function WithError() {
    return <RegionField isError />;
}
WithError.parameters = { kind: "error", screenshot: closedScreenshot } satisfies IStoryParameters;
