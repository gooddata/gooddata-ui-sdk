// (C) 2026 GoodData Corporation

import { useState } from "react";

import { action } from "storybook/actions";

import { UiIcon, UiTextInput } from "@gooddata/sdk-ui-kit";

import { type IStoryParameters, State } from "../../_infra/backstopScenario.js";
import { wrapWithTheme } from "../themeWrapper.js";

function UiTextInputExample() {
    const [search, setSearch] = useState("");
    const [name, setName] = useState("");
    return (
        <div
            className="screenshot-target"
            style={{ display: "flex", flexDirection: "column", gap: 16, width: 400, padding: 16 }}
        >
            <UiTextInput
                type="search"
                value={search}
                onChange={(next) => {
                    action("search change")(next);
                    setSearch(next);
                }}
                label="User or group"
                placeholder="Search"
            />
            <UiTextInput
                value={name}
                onChange={(next) => {
                    action("name change")(next);
                    setName(next);
                }}
                label="Name"
                placeholder="Jane Good"
            />
            <UiTextInput
                value="filled"
                onChange={action("ignored")}
                label="With trailing clear"
                onIconAfter={{ icon: "cross", onClick: action("clear"), ariaLabel: "Clear" }}
            />
            <UiTextInput value="cannot edit" onChange={action("ignored")} label="Disabled" disabled />
            <UiTextInput
                value=""
                onChange={action("ignored")}
                label="Large and required"
                placeholder="jane@example.com"
                size="large"
                isRequired
            />
            <UiTextInput
                value="jane@"
                onChange={action("ignored")}
                label="Large with an error message"
                size="large"
                errorMessage="Enter an email address in the format name@example.com."
            />
            <UiTextInput
                value="jane@"
                onChange={action("ignored")}
                label="Medium with an error message"
                errorMessage="Enter an email address."
            />
        </div>
    );
}

export default {
    title: "15 Ui/UiTextInput",
};

export function Default() {
    return <UiTextInputExample />;
}
Default.parameters = {
    kind: "default",
    screenshot: { readySelector: { selector: ".screenshot-target", state: State.Attached } },
} satisfies IStoryParameters;

export const Themed = () => wrapWithTheme(<UiTextInputExample />);
Themed.parameters = {
    kind: "themed",
    screenshot: { readySelector: { selector: ".screenshot-target", state: State.Attached } },
} satisfies IStoryParameters;

// A value with muted secondary text after it, read-only with a trailing chevron, and cut off in a narrow field
function UiTextInputSecondaryTextExample() {
    return (
        <div
            className="screenshot-target"
            style={{ display: "flex", flexDirection: "column", gap: 16, width: 400, padding: 16 }}
        >
            <UiTextInput
                value="Jane Good"
                onChange={action("ignored")}
                label="Read-only with secondary text"
                secondaryText="jane.good@example.com"
                readOnly
                onIconAfter={{ icon: "cross", onClick: action("clear"), ariaLabel: "Clear", tabIndex: -1 }}
                trailing={<UiIcon type="navigateDown" size={14} accessibilityConfig={{ ariaHidden: true }} />}
            />
            <div style={{ width: 260 }}>
                <UiTextInput
                    value="Jane Good with a name too long for the field"
                    onChange={action("name change")}
                    label="Cut off with secondary text"
                    size="small"
                    secondaryText="jane.good@example.com"
                />
            </div>
        </div>
    );
}

export function SecondaryText() {
    return <UiTextInputSecondaryTextExample />;
}
SecondaryText.parameters = {
    kind: "secondary text",
    screenshot: { readySelector: { selector: ".screenshot-target", state: State.Attached } },
} satisfies IStoryParameters;
