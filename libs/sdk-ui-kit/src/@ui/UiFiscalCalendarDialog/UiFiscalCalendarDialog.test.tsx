// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { describe, expect, it } from "vitest";

import { type IFiscalCalendar } from "@gooddata/sdk-model";
import { DEFAULT_LANGUAGE, DEFAULT_MESSAGES } from "@gooddata/sdk-ui";

import { UiFiscalCalendarDialog } from "./UiFiscalCalendarDialog.js";

const dataSources = [{ id: "demo", title: "Demo data" }];

const savedCalendar: IFiscalCalendar = {
    id: "calendar_5_4_4",
    name: "Calendar (5-4-4)",
    enabledGranularities: [{ granularity: "FISCAL_YEAR", prefix: "FY" }],
    definition: {
        type: "custom",
        dataSourceTables: { demo: { path: ["ecommerce", "calendar_5_4_4"], version: "v1" } },
    },
};

describe("UiFiscalCalendarDialog", () => {
    it.each(["view", "edit"] as const)("is named by the calendar name in the %s mode", (mode) => {
        render(
            <IntlProvider locale={DEFAULT_LANGUAGE} messages={DEFAULT_MESSAGES[DEFAULT_LANGUAGE]}>
                <UiFiscalCalendarDialog
                    isOpen
                    mode={mode}
                    calendar={savedCalendar}
                    dataSources={dataSources}
                    generateId={(name) => name}
                    onSave={() => {}}
                    onCancel={() => {}}
                    onClose={() => {}}
                />
            </IntlProvider>,
        );
        expect(screen.getByRole("dialog")).toHaveAccessibleName("Calendar (5-4-4)");
    });
});
