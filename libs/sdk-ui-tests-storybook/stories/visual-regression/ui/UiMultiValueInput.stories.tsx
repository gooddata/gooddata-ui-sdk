// (C) 2026 GoodData Corporation

import { type ReactNode, useState } from "react";

import { IntlWrapper } from "@gooddata/sdk-ui";
import { type IUiMultiValueInputProps, UiMultiValueInput } from "@gooddata/sdk-ui-kit";

import { type IStoryParameters, State } from "../../_infra/backstopScenario.js";
import { wrapWithTheme } from "../themeWrapper.js";

function Example({ title, children }: { title: string; children: ReactNode }) {
    return (
        <>
            <h4>{title}</h4>
            <div style={{ width: 300 }}>{children}</div>
        </>
    );
}

function StatefulInput({
    initialValues,
    ...rest
}: { initialValues: Array<string | null> } & Partial<IUiMultiValueInputProps>) {
    const [values, setValues] = useState(initialValues);
    return (
        <UiMultiValueInput
            values={values}
            onValuesChange={setValues}
            placeholder="Enter values ..."
            {...rest}
        />
    );
}

const MANY_VALUES = Array.from({ length: 30 }, (_, index) => `merchant__value_${index + 1}`);

function UiMultiValueInputExamples() {
    return (
        <IntlWrapper>
            <div className="library-component screenshot-target">
                <Example title="Empty">
                    <StatefulInput initialValues={[]} />
                </Example>
                <Example title="With values">
                    <StatefulInput initialValues={["merchant__bigboxretailer", "Berlin", "Prague"]} />
                </Example>
                <Example title="With an empty value">
                    <StatefulInput initialValues={["Berlin", null]} emptyValueLabel="(empty value)" />
                </Example>
                <Example title="Many values, scrolls">
                    <StatefulInput initialValues={MANY_VALUES} />
                </Example>
                <Example title="Disabled">
                    <StatefulInput initialValues={["Berlin", "Prague"]} isDisabled />
                </Example>
                <Example title="Error, empty">
                    <StatefulInput initialValues={[]} hasError />
                </Example>
                <Example title="Error, with values">
                    <StatefulInput initialValues={["Berlin", "Prague"]} hasError />
                </Example>
                <Example title="Warning, with values">
                    <StatefulInput initialValues={["Berlin", "Prague"]} hasWarning />
                </Example>
            </div>
        </IntlWrapper>
    );
}

export default {
    title: "15 Ui/UiMultiValueInput",
};

export function Default() {
    return <UiMultiValueInputExamples />;
}
Default.parameters = {
    kind: "default",
    screenshot: { readySelector: { selector: ".screenshot-target", state: State.Attached } },
} satisfies IStoryParameters;

export const Themed = () => wrapWithTheme(<UiMultiValueInputExamples />);
Themed.parameters = {
    kind: "themed",
    screenshot: { readySelector: { selector: ".screenshot-target", state: State.Attached } },
} satisfies IStoryParameters;
