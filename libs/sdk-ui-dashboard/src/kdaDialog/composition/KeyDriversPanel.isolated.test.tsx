// (C) 2026 GoodData Corporation

import { act, fireEvent, render, screen } from "@testing-library/react";
import { RawIntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import { createInternalIntl } from "../../presentation/localization/createInternalIntl.js";
import { type IKdaState } from "../internalTypes.js";
import { KdaStateProvider } from "../providers/KdaState.js";

import { KeyDriversPanel } from "./KeyDriversPanel.js";

vi.mock("../hooks/useDriversList.js", () => ({
    useSignificantDrives: () => ({
        maximum: 0,
        list: [],
        trendUp: [{}, {}],
        trendDown: [],
        trends: [
            { type: "interactive", id: "all", stringTitle: "All", data: { trend: "all", driver: 2 } },
            { type: "interactive", id: "up", stringTitle: "Increase", data: { trend: "up", driver: 2 } },
            {
                type: "interactive",
                id: "down",
                stringTitle: "Decrease",
                data: { trend: "down", driver: 0 },
                isDisabled: true,
            },
        ],
    }),
}));

const state = {
    selectedTrend: "all",
    trendDropdownOpen: true,
} as unknown as Partial<IKdaState>;

function renderPanel() {
    return render(
        <RawIntlProvider value={createInternalIntl()}>
            <KdaStateProvider value={state}>
                <KeyDriversPanel detailsId="details" />
            </KdaStateProvider>
        </RawIntlProvider>,
    );
}

async function focusListbox(listbox: HTMLElement) {
    act(() => listbox.focus());
    await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));
}

function getActiveOption(listbox: HTMLElement) {
    const id = listbox.getAttribute("aria-activedescendant");
    return id ? document.getElementById(id) : null;
}

describe("KeyDriversPanel", () => {
    it("names the trend list box by the panel title only once", () => {
        renderPanel();

        // The overlay is not positioned in jsdom, so its content counts as hidden for role queries.
        const listbox = screen.getByRole("listbox", { hidden: true });

        const labelIds = listbox.getAttribute("aria-labelledby")?.split(/\s+/) ?? [];
        expect(labelIds).toHaveLength(1);

        const labelElement = document.getElementById(labelIds[0]);
        expect(labelElement).toHaveTextContent(/^Key drivers$/);
        // The help button next to the title is named "Key drivers" too; it must not be part of the label,
        // otherwise screen readers announce "Key drivers Key drivers".
        expect(labelElement?.querySelector("button, [aria-label]")).toBeNull();
        expect(listbox).toHaveAccessibleName("Key drivers");
    });

    it("lets the keyboard reach disabled trends without selecting them", async () => {
        renderPanel();

        const listbox = screen.getByRole("listbox", { hidden: true });
        await focusListbox(listbox);
        expect(getActiveOption(listbox)).toHaveTextContent("All");

        fireEvent.keyDown(listbox, { code: "ArrowDown" });
        expect(getActiveOption(listbox)).toHaveTextContent("Increase");

        fireEvent.keyDown(listbox, { code: "ArrowDown" });
        const decrease = getActiveOption(listbox);
        expect(decrease).toHaveTextContent("Decrease");
        expect(decrease).toHaveAttribute("aria-disabled", "true");

        fireEvent.keyDown(listbox, { code: "Home" });
        expect(getActiveOption(listbox)).toHaveTextContent("All");

        fireEvent.keyDown(listbox, { code: "End" });
        expect(getActiveOption(listbox)).toHaveTextContent("Decrease");

        // Enter on the disabled trend neither selects it nor closes the list
        fireEvent.keyDown(listbox, { code: "Enter" });
        expect(screen.getByRole("listbox", { hidden: true })).toBe(listbox);
        expect(getActiveOption(listbox)).toHaveTextContent("Decrease");
        expect(
            screen.getAllByRole("option", { hidden: true }).find((o) => o.textContent?.includes("All")),
        ).toHaveAttribute("aria-selected", "true");
    });
});
