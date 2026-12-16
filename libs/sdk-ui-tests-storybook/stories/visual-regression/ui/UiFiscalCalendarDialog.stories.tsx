// (C) 2026 GoodData Corporation

import { IntlProvider } from "react-intl";
import { action } from "storybook/actions";

import { type IFiscalCalendar } from "@gooddata/sdk-model";
import { DEFAULT_LANGUAGE, DEFAULT_MESSAGES } from "@gooddata/sdk-ui";
import { type IUiFiscalCalendarDialogProps, UiFiscalCalendarDialog } from "@gooddata/sdk-ui-kit";

import { type IStoryParameters, State } from "../../_infra/backstopScenario.js";
import { FixedNow } from "../../_infra/FixedNow.js";

const dataSources = [
    { id: "snowflake_demo", title: "SF Demo data" },
    { id: "snowflake_prod", title: "SF Production data" },
    { id: "pg_local", title: "Postgres local" },
];

const newCalendar: IFiscalCalendar = {
    id: "untitled_calendar_1",
    name: "",
    enabledGranularities: [],
    definition: {
        type: "custom",
        dataSourceTables: { snowflake_demo: { path: ["ecommerce_schema", ""], version: "v1" } },
    },
};

const retailCalendar: IFiscalCalendar = {
    id: "calendar_5_4_4",
    name: "Calendar (5-4-4)",
    enabledGranularities: [
        { granularity: "FISCAL_YEAR", prefix: "FY" },
        { granularity: "FISCAL_QUARTER", prefix: "Q" },
        { granularity: "FISCAL_MONTH", prefix: "P" },
        { granularity: "FISCAL_WEEK", prefix: "W" },
        { granularity: "FISCAL_WEEK_OF_FISCAL_YEAR", prefix: "W" },
    ],
    definition: {
        type: "custom",
        dataSourceTables: {
            snowflake_demo: { path: ["ecommerce_schema", "calendar_5_4_4"], version: "v1" },
            snowflake_prod: { path: ["calendars", "calendar_5_4_4"], version: "v1" },
        },
    },
};

const toId = (name: string) =>
    name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "");

// The label previews show the current year; a set date keeps the screenshots the same every year.
const STORY_NOW = new Date(2026, 5, 15);

function Example(props: Pick<IUiFiscalCalendarDialogProps, "mode" | "calendar">) {
    return (
        <FixedNow now={STORY_NOW}>
            <IntlProvider locale={DEFAULT_LANGUAGE} messages={DEFAULT_MESSAGES[DEFAULT_LANGUAGE]}>
                {/* The apps size every box by its border; Storybook does not. */}
                <style>{"*, *::before, *::after { box-sizing: border-box; }"}</style>
                <div className="screenshot-target" style={{ minHeight: 900 }}>
                    <UiFiscalCalendarDialog
                        isOpen
                        dataSources={dataSources}
                        getSchemata={() => Promise.resolve(["ecommerce_schema", "calendars", "schema_2"])}
                        generateId={toId}
                        helpUrl="https://www.gooddata.ai/docs/cloud/"
                        onSave={action("save")}
                        onCancel={action("cancel")}
                        onClose={action("close")}
                        {...props}
                    />
                </div>
            </IntlProvider>
        </FixedNow>
    );
}

export default {
    title: "15 Ui/UiFiscalCalendarDialog",
};

const screenshotParams = {
    screenshot: { readySelector: { selector: ".screenshot-target", state: State.Attached } },
} as const;

export function Create() {
    return <Example mode="create" calendar={newCalendar} />;
}
Create.parameters = { kind: "create", ...screenshotParams } satisfies IStoryParameters;

export function Edit() {
    return <Example mode="edit" calendar={retailCalendar} />;
}
Edit.parameters = { kind: "edit", ...screenshotParams } satisfies IStoryParameters;

export function View() {
    return <Example mode="view" calendar={retailCalendar} />;
}
View.parameters = { kind: "view", ...screenshotParams } satisfies IStoryParameters;
