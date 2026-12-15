// (C) 2025-2026 GoodData Corporation

import { type ReactNode, useState } from "react";

import { screen, userEvent } from "storybook/test";

import {
    type IUiComboboxOption,
    UiCombobox,
    UiComboboxInput,
    UiComboboxList,
    UiComboboxPopup,
} from "@gooddata/sdk-ui-kit";
import "@gooddata/sdk-ui-kit/styles/css/main.css";

import {
    type INeobackstopScenarioConfig,
    type IStoryParameters,
    State,
} from "../../_infra/backstopScenario.js";
import { wrapWithTheme } from "../themeWrapper.js";

// Mock options for the combobox

const fruits = [
    "Apple",
    "Banana",
    "Orange",
    "Pineapple",
    "Grape",
    "Mango",
    "Strawberry",
    "Blueberry",
    "Raspberry",
    "Blackberry",
    "Cherry",
    "Peach",
    "Pear",
    "Plum",
    "Kiwi",
    "Watermelon",
    "Cantaloupe",
    "Honeydew",
    "Papaya",
    "Guava",
    "Lychee",
    "Pomegranate",
    "Apricot",
    "Grapefruit",
];

const basicOptions: IUiComboboxOption[] = fruits.map((fruit, index) => ({
    id: `${index + 1}`,
    label: fruit,
}));

function UiComboboxExamples() {
    return (
        <div className="library-component">
            <Example title="Uncontrolled combobox">
                <UiCombobox options={basicOptions} creatable>
                    <UiComboboxInput placeholder="Search options..." />
                    <UiComboboxPopup>
                        <UiComboboxList />
                    </UiComboboxPopup>
                </UiCombobox>
            </Example>
            <Example title="Controlled combobox">
                <ControlledCombobox />
            </Example>
            <Example title="Uncontrolled non creatable combobox">
                <UiCombobox options={basicOptions}>
                    <UiComboboxInput placeholder="Search options..." />
                    <UiComboboxPopup>
                        <UiComboboxList />
                    </UiComboboxPopup>
                </UiCombobox>
            </Example>
        </div>
    );
}

function Example({ title, children }: { title: string; children: ReactNode }) {
    return (
        <>
            <h4>{title}</h4>
            <div style={{ width: 300, marginBottom: 20 }}>{children}</div>
        </>
    );
}

function ControlledCombobox() {
    const [value, setValue] = useState("");

    return (
        <UiCombobox options={basicOptions} value={value} onValueChange={setValue} creatable>
            <UiComboboxInput name="controlled-combobox" placeholder="Search options..." />
            <UiComboboxPopup>
                <UiComboboxList />
            </UiComboboxPopup>
        </UiCombobox>
    );
}

export default {
    title: "15 Ui/UiCombobox",
};

export function Default() {
    return <UiComboboxExamples />;
}
Default.parameters = { kind: "default" } satisfies IStoryParameters;

export const Themed = () => wrapWithTheme(<UiComboboxExamples />);
Themed.parameters = { kind: "themed" } satisfies IStoryParameters;

const groupedOptions: IUiComboboxOption[] = [
    { id: "apple", label: "Apple", secondaryText: "red", group: "Fruits" },
    { id: "banana", label: "Banana", secondaryText: "yellow", group: "Fruits" },
    { id: "cherry", label: "Cherry", secondaryText: "dark red", group: "Fruits" },
    { id: "carrot", label: "Carrot", secondaryText: "orange", group: "Vegetables" },
    { id: "potato", label: "Potato", secondaryText: "brown", group: "Vegetables" },
];

const closedScreenshot = {
    readySelector: { selector: ".screenshot-target", state: State.Attached },
} satisfies INeobackstopScenarioConfig;

// The play function opens the popup, which is placed next to the field once it is in the page
const openedScreenshot = (selector: string) =>
    ({
        readySelector: { selector, state: State.Visible },
        delay: { postReady: 200 },
    }) satisfies INeobackstopScenarioConfig;

// Picks an option like a select: the field shows the picked option with its secondary text
function SelectLikeCombobox({
    initialOption,
    initialText = "",
    size,
}: {
    initialOption?: IUiComboboxOption;
    initialText?: string;
    size?: "small" | "medium";
}) {
    const [value, setValue] = useState(initialOption?.label ?? initialText);
    const [selectedOption, setSelectedOption] = useState(initialOption);

    return (
        <div className="screenshot-target library-component-light" style={{ width: 300, padding: 20 }}>
            <label htmlFor="food" style={{ display: "block", marginBottom: 5 }}>
                Food
            </label>
            <UiCombobox
                options={groupedOptions}
                value={value}
                onValueChange={setValue}
                selectedOptionId={selectedOption?.id ?? null}
                onSelectedOptionChange={setSelectedOption}
                autoHighlight
            >
                <UiComboboxInput
                    id="food"
                    size={size}
                    placeholder="Search food..."
                    showSelectedOption
                    clearButtonLabel="Clear food"
                    showChevron
                    dataTestId="s-food"
                />
                <UiComboboxPopup emptyMessage={`Nothing matches “${value}”.`}>
                    <UiComboboxList />
                </UiComboboxPopup>
            </UiCombobox>
        </div>
    );
}

// ↓ opens the popup in every state of the field, as a click into it opens and closes the popup in turn
async function openPopup() {
    (await screen.findByRole("combobox", { name: "Food" })).focus();
    await userEvent.keyboard("{ArrowDown}");
}

export function GroupsOpened() {
    return <SelectLikeCombobox initialOption={groupedOptions[1]} />;
}
GroupsOpened.parameters = {
    kind: "groups opened",
    screenshot: openedScreenshot('[role="listbox"]'),
} satisfies IStoryParameters;
GroupsOpened.play = openPopup;

export function NoMatch() {
    return <SelectLikeCombobox initialText="Kiwi" />;
}
NoMatch.parameters = {
    kind: "no match",
    screenshot: openedScreenshot(".gd-ui-kit-combobox__empty-message"),
} satisfies IStoryParameters;
NoMatch.play = openPopup;

export function Small() {
    return <SelectLikeCombobox initialOption={groupedOptions[3]} size="small" />;
}
Small.parameters = { kind: "small", screenshot: closedScreenshot } satisfies IStoryParameters;
