// (C) 2026 GoodData Corporation

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import { type IFiscalCalendar } from "@gooddata/sdk-model";
import { DEFAULT_LANGUAGE, DEFAULT_MESSAGES } from "@gooddata/sdk-ui";

import {
    FISCAL_CALENDAR_GRANULARITY_ROWS,
    getFiscalCalendarGranularityPreview,
} from "./fiscalCalendarGranularities.js";
import {
    type IUiFiscalCalendarDialogCardProps,
    UiFiscalCalendarDialogCard,
} from "./UiFiscalCalendarDialogCard.js";

const dataSources = [
    { id: "demo", title: "Demo data" },
    { id: "prod", title: "Production data" },
];

const newCalendar: IFiscalCalendar = {
    id: "",
    name: "",
    enabledGranularities: [],
    definition: {
        type: "custom",
        dataSourceTables: { demo: { path: ["ecommerce", ""], version: "v1" } },
    },
};

const savedCalendar: IFiscalCalendar = {
    id: "calendar_5_4_4",
    name: "Calendar (5-4-4)",
    enabledGranularities: [
        { granularity: "FISCAL_YEAR", prefix: "FY" },
        { granularity: "FISCAL_QUARTER", prefix: "Q" },
    ],
    definition: {
        type: "custom",
        dataSourceTables: { demo: { path: ["ecommerce", "calendar_5_4_4"], version: "v1" } },
    },
};

function renderCard(props: Partial<IUiFiscalCalendarDialogCardProps> = {}) {
    const onSave = vi.fn();
    render(
        <IntlProvider locale={DEFAULT_LANGUAGE} messages={DEFAULT_MESSAGES[DEFAULT_LANGUAGE]}>
            <UiFiscalCalendarDialogCard
                mode="create"
                calendar={newCalendar}
                dataSources={dataSources}
                generateId={(name) => name.toLowerCase().replaceAll(" ", "_")}
                onSave={onSave}
                onCancel={() => {}}
                onClose={() => {}}
                {...props}
            />
        </IntlProvider>,
    );
    return { onSave };
}

describe("getFiscalCalendarGranularityPreview", () => {
    const preview = (granularity: string, prefix: string, year?: number) =>
        getFiscalCalendarGranularityPreview(
            FISCAL_CALENDAR_GRANULARITY_ROWS.find((row) => row.granularity === granularity)!,
            prefix,
            year,
        );

    it("shows the year for the year and for chronological granularities", () => {
        expect(preview("FISCAL_YEAR", "FY", 2031)).toBe("FY2031");
        expect(preview("FISCAL_QUARTER", "Q", 2031)).toBe("Q1 2031");
        expect(preview("FISCAL_WEEK", "W", 2031)).toBe("W1 2031");
    });

    it("shows the current year when no year is given", () => {
        vi.useFakeTimers({ now: new Date(2029, 5, 15) });
        try {
            expect(preview("FISCAL_YEAR", "Y")).toBe("Y2029");
            expect(preview("FISCAL_QUARTER", "Q")).toBe("Q1 2029");
        } finally {
            vi.useRealTimers();
        }
    });

    it("shows the range of values for cyclical granularities", () => {
        expect(preview("FISCAL_QUARTER_OF_FISCAL_YEAR", "YQ")).toBe("YQ1–YQ4");
        expect(preview("FISCAL_WEEK_OF_FISCAL_QUARTER", "QW")).toBe("QW1–QW13");
    });
});

describe("UiFiscalCalendarDialogCard", () => {
    it("names a new calendar 'Untitled calendar' until the user types a name", () => {
        renderCard();
        expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Untitled calendar");
        expect(screen.getByText("ID: untitled_calendar")).toBeInTheDocument();

        // The name is a label until it is activated; then it is a field.
        expect(screen.queryByRole("textbox", { name: "Calendar name" })).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Calendar name" }));
        const field = screen.getByRole("textbox", { name: "Calendar name" });
        fireEvent.change(field, { target: { value: "Retail" } });
        expect(screen.getByText("ID: retail")).toBeInTheDocument();

        fireEvent.blur(field);
        expect(screen.queryByRole("textbox", { name: "Calendar name" })).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Calendar name" })).toHaveTextContent("Retail");
        expect(screen.getByText("ID: retail")).toBeInTheDocument();
    });

    it("drops the typed name when editing is cancelled with Escape", () => {
        renderCard();
        fireEvent.click(screen.getByRole("button", { name: "Calendar name" }));
        const field = screen.getByRole("textbox", { name: "Calendar name" });
        fireEvent.change(field, { target: { value: "Retail" } });
        fireEvent.keyDown(field, { key: "Escape", keyCode: 27 });
        expect(screen.getByRole("button", { name: "Calendar name" })).toHaveTextContent("Untitled calendar");
        expect(screen.getByText("ID: untitled_calendar")).toBeInTheDocument();
    });

    it("keeps Create disabled until the mapping is complete and then saves the whole calendar", () => {
        const { onSave } = renderCard();
        const create = screen.getByRole("button", { name: "Create" });
        expect(create).toHaveAttribute("aria-disabled", "true");

        fireEvent.change(screen.getByRole("combobox", { name: "Table" }), { target: { value: "cal" } });
        fireEvent.click(screen.getByRole("checkbox", { name: "Semester" }));
        fireEvent.click(create);

        const saved: IFiscalCalendar = onSave.mock.calls[0][0];
        expect(saved.id).toBe("untitled_calendar");
        expect(saved.name).toBe("Untitled calendar");
        expect(saved.definition).toEqual({
            type: "custom",
            dataSourceTables: { demo: { path: ["ecommerce", "cal"], version: "v1" } },
        });
        expect(saved.enabledGranularities).toHaveLength(FISCAL_CALENDAR_GRANULARITY_ROWS.length - 1);
        expect(saved.enabledGranularities).toContainEqual({ granularity: "FISCAL_YEAR", prefix: "Y" });
        expect(saved.enabledGranularities.map((g) => g.granularity)).not.toContain("FISCAL_SEMESTER");
    });

    it("hides the prefix of an unchecked granularity and offers no checkbox for the year", () => {
        renderCard({ mode: "edit", calendar: savedCalendar });
        expect(screen.queryByRole("checkbox", { name: "Year" })).not.toBeInTheDocument();
        expect(screen.getByRole("textbox", { name: "Quarter prefix" })).toHaveValue("Q");
        expect(screen.queryByRole("textbox", { name: "Semester prefix" })).not.toBeInTheDocument();
    });

    it("shows a required-field error once an empty mapping field loses focus", () => {
        renderCard();
        expect(screen.queryByText(/enter a valid table or view name/)).not.toBeInTheDocument();
        fireEvent.blur(screen.getByRole("combobox", { name: "Table" }));
        expect(screen.getByText(/enter a valid table or view name/)).toBeInTheDocument();
    });

    it("keeps the identifier of a saved calendar when it is renamed", () => {
        const { onSave } = renderCard({ mode: "edit", calendar: savedCalendar });
        fireEvent.click(screen.getByRole("button", { name: "Calendar name" }));
        const field = screen.getByRole("textbox", { name: "Calendar name" });
        fireEvent.change(field, { target: { value: "Renamed" } });
        fireEvent.blur(field);
        fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
        expect(onSave.mock.calls[0][0]).toMatchObject({ id: "calendar_5_4_4", name: "Renamed" });
    });

    it("keeps Save changes disabled until something in the calendar is changed", () => {
        const { onSave } = renderCard({ mode: "edit", calendar: savedCalendar });
        const save = screen.getByRole("button", { name: "Save changes" });
        expect(save).toHaveAttribute("aria-disabled", "true");

        const quarter = screen.getByRole("checkbox", { name: "Quarter" });
        fireEvent.click(quarter);
        expect(save).not.toHaveAttribute("aria-disabled", "true");
        expect(save).toBeEnabled();

        // putting it back leaves nothing to save
        fireEvent.click(quarter);
        expect(save).toHaveAttribute("aria-disabled", "true");

        fireEvent.change(screen.getByRole("textbox", { name: "Year prefix" }), { target: { value: "F" } });
        expect(save).not.toHaveAttribute("aria-disabled", "true");
        expect(save).toBeEnabled();
        fireEvent.click(save);
        expect(onSave).toHaveBeenCalledTimes(1);
    });

    it("offers Create, enabled once the mapping is complete, when creating", () => {
        renderCard();
        expect(screen.getByRole("button", { name: "Create" })).toHaveAttribute("aria-disabled", "true");
        expect(screen.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument();
    });

    it("is read-only when viewing: no adding or removing of mappings and only Close", () => {
        renderCard({ mode: "view", calendar: savedCalendar });
        expect(screen.queryByRole("button", { name: "Add" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Create" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Calendar name" })).not.toBeInTheDocument();
        expect(screen.getByRole("textbox", { name: "Schema" })).toBeDisabled();
        expect(screen.getByRole("checkbox", { name: "Quarter" })).toBeDisabled();
    });

    it("lists only the enabled granularities when viewing", () => {
        renderCard({ mode: "view", calendar: savedCalendar });
        expect(screen.getByRole("checkbox", { name: "Quarter" })).toBeChecked();
        expect(screen.queryByRole("checkbox", { name: "Semester" })).not.toBeInTheDocument();
        expect(screen.queryByRole("group", { name: "Period (month)" })).not.toBeInTheDocument();
    });

    describe("saving an existing calendar", () => {
        const withDottedSchema: IFiscalCalendar = {
            ...savedCalendar,
            definition: {
                type: "custom",
                dataSourceTables: { demo: { path: ["sales.eu", "calendar"], version: "v1" } },
            },
        };

        it("keeps the schema segments it was opened with, even when one contains a dot", () => {
            const { onSave } = renderCard({ mode: "edit", calendar: withDottedSchema });
            fireEvent.click(screen.getByRole("button", { name: "Calendar name" }));
            const field = screen.getByRole("textbox", { name: "Calendar name" });
            fireEvent.change(field, { target: { value: "Renamed" } });
            fireEvent.keyDown(field, { key: "Enter" });
            fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
            expect(onSave.mock.calls[0][0].definition).toEqual({
                type: "custom",
                dataSourceTables: { demo: { path: ["sales.eu", "calendar"], version: "v1" } },
            });
        });

        it("splits a schema the user typed at its dots", () => {
            const { onSave } = renderCard({ mode: "edit", calendar: withDottedSchema });
            fireEvent.change(screen.getByRole("combobox", { name: "Schema" }), {
                target: { value: "catalog.public" },
            });
            fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
            expect(onSave.mock.calls[0][0].definition).toEqual({
                type: "custom",
                dataSourceTables: { demo: { path: ["catalog", "public", "calendar"], version: "v1" } },
            });
        });

        it("rejects a schema with an empty part", () => {
            renderCard({ mode: "edit", calendar: savedCalendar });
            const schema = screen.getByRole("combobox", { name: "Schema" });
            fireEvent.change(schema, { target: { value: "a..b" } });
            fireEvent.blur(schema);
            expect(screen.getByText(/empty part/)).toBeInTheDocument();
            expect(screen.getByRole("button", { name: "Save changes" })).toHaveAttribute(
                "aria-disabled",
                "true",
            );
        });

        it("keeps a stored granularity the dialog has no row for", () => {
            const { onSave } = renderCard({
                mode: "edit",
                calendar: {
                    ...savedCalendar,
                    enabledGranularities: [
                        ...savedCalendar.enabledGranularities,
                        { granularity: "FISCAL_DAY_OF_FISCAL_YEAR", prefix: "D" },
                    ],
                },
                granularities: ["FISCAL_YEAR", "FISCAL_QUARTER"],
            });
            fireEvent.click(screen.getByRole("checkbox", { name: "Quarter" }));
            fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
            expect(onSave.mock.calls[0][0].enabledGranularities).toEqual([
                { granularity: "FISCAL_YEAR", prefix: "FY" },
                { granularity: "FISCAL_DAY_OF_FISCAL_YEAR", prefix: "D" },
            ]);
        });

        it("saves a mapping stored without a schema segment", () => {
            const { onSave } = renderCard({
                mode: "edit",
                calendar: {
                    ...savedCalendar,
                    definition: {
                        type: "custom",
                        dataSourceTables: { demo: { path: ["calendar"], version: "v1" } },
                    },
                },
            });
            fireEvent.click(screen.getByRole("checkbox", { name: "Quarter" }));
            fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
            expect(onSave.mock.calls[0][0].definition).toEqual({
                type: "custom",
                dataSourceTables: { demo: { path: ["calendar"], version: "v1" } },
            });
        });

        it("starts with no granularity checked for a stored calendar that has none enabled", () => {
            renderCard({ mode: "edit", calendar: { ...savedCalendar, enabledGranularities: [] } });
            expect(screen.getByRole("checkbox", { name: "Quarter" })).not.toBeChecked();
        });

        it("shows a data source the list lacks by its id", () => {
            renderCard({
                mode: "edit",
                calendar: {
                    ...savedCalendar,
                    definition: {
                        type: "custom",
                        dataSourceTables: { gone: { path: ["s", "t"], version: "v1" } },
                    },
                },
            });
            expect(screen.getByRole("button", { name: /gone/ })).toBeInTheDocument();
        });
    });

    describe("changing the data source", () => {
        it("splits a schema typed after the change even when it equals the old stored one", () => {
            const { onSave } = renderCard({
                mode: "edit",
                calendar: {
                    ...savedCalendar,
                    definition: {
                        type: "custom",
                        dataSourceTables: { demo: { path: ["my.schema", "t"], version: "v1" } },
                    },
                },
            });
            fireEvent.click(screen.getByRole("button", { name: /Demo data/ }));
            fireEvent.click(screen.getByRole("option", { name: "Production data" }));
            fireEvent.change(screen.getByRole("combobox", { name: "Schema" }), {
                target: { value: "my.schema" },
            });
            fireEvent.change(screen.getByRole("combobox", { name: "Table" }), { target: { value: "t" } });
            fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
            expect(onSave.mock.calls[0][0].definition).toEqual({
                type: "custom",
                dataSourceTables: { prod: { path: ["my", "schema", "t"], version: "v1" } },
            });
        });

        it("clears the schema and the table that belonged to the previous one", () => {
            renderCard({ mode: "edit", calendar: savedCalendar });
            fireEvent.click(screen.getByRole("button", { name: /Demo data/ }));
            fireEvent.click(screen.getByRole("option", { name: "Production data" }));
            expect(screen.getByRole("combobox", { name: "Schema" })).toHaveValue("");
            expect(screen.getByRole("combobox", { name: "Table" })).toHaveValue("");
        });
    });

    it("loads no suggestions in the view mode", async () => {
        const getSchemata = vi.fn().mockResolvedValue([]);
        const getTables = vi.fn().mockResolvedValue([]);
        renderCard({ mode: "view", calendar: savedCalendar, getSchemata, getTables });
        await new Promise((resolve) => setTimeout(resolve, 500));
        expect(getSchemata).not.toHaveBeenCalled();
        expect(getTables).not.toHaveBeenCalled();
    });

    it("tries a failed table lookup again when the schema is retyped", async () => {
        const getTables = vi
            .fn<(dataSourceId: string, schema: string) => Promise<string[]>>()
            .mockRejectedValueOnce(new Error("unavailable"))
            .mockResolvedValue(["calendar_445"]);
        renderCard({ getTables });
        const schema = screen.getByRole("combobox", { name: "Schema" });
        fireEvent.change(schema, { target: { value: "calendars" } });
        await waitFor(() => expect(getTables).toHaveBeenCalledTimes(1));
        fireEvent.change(schema, { target: { value: "calendar" } });
        fireEvent.change(schema, { target: { value: "calendars" } });
        await waitFor(() => expect(getTables).toHaveBeenCalledTimes(2));
    });

    describe("suggestions", () => {
        const getSchemata = vi.fn((dataSourceId: string) =>
            Promise.resolve(dataSourceId === "demo" ? ["ecommerce", "calendars"] : ["other"]),
        );
        const getTables = vi.fn(() => Promise.resolve(["calendar_445", "orders"]));

        it("suggests schemata and tables but keeps what the user typed", async () => {
            getSchemata.mockClear();
            getTables.mockClear();
            const { onSave } = renderCard({ getSchemata, getTables });
            await waitFor(() => expect(getSchemata).toHaveBeenCalledWith("demo"));

            const schema = screen.getByRole("combobox", { name: "Schema" });
            fireEvent.change(schema, { target: { value: "cal" } });
            fireEvent.click(await screen.findByRole("option", { name: "calendars" }));
            expect(schema).toHaveValue("calendars");
            await waitFor(() => expect(getTables).toHaveBeenCalledWith("demo", "calendars"));

            const table = screen.getByRole("combobox", { name: "Table" });
            fireEvent.change(table, { target: { value: "cal" } });
            fireEvent.click(await screen.findByRole("option", { name: "calendar_445" }));
            fireEvent.click(screen.getByRole("button", { name: "Create" }));
            expect(onSave.mock.calls[0][0].definition.dataSourceTables.demo.path).toEqual([
                "calendars",
                "calendar_445",
            ]);
        });

        it("accepts a schema and a table that nothing suggests", async () => {
            const { onSave } = renderCard({ getSchemata, getTables });
            await waitFor(() => expect(getSchemata).toHaveBeenCalled());
            fireEvent.change(screen.getByRole("combobox", { name: "Schema" }), {
                target: { value: "my_schema" },
            });
            fireEvent.change(screen.getByRole("combobox", { name: "Table" }), {
                target: { value: "my_table" },
            });
            fireEvent.click(screen.getByRole("button", { name: "Create" }));
            expect(onSave.mock.calls[0][0].definition.dataSourceTables.demo.path).toEqual([
                "my_schema",
                "my_table",
            ]);
        });

        it("still lets the user type when the suggestions cannot be loaded", async () => {
            const failing = vi.fn(() => Promise.reject(new Error("no")));
            renderCard({ getSchemata: failing, getTables: failing });
            await waitFor(() => expect(failing).toHaveBeenCalled());
            fireEvent.change(screen.getByRole("combobox", { name: "Schema" }), { target: { value: "x" } });
            expect(screen.getByRole("combobox", { name: "Schema" })).toHaveValue("x");
        });
    });
});
