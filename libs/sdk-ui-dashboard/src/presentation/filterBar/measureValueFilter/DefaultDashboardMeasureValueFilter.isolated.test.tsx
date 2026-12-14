// (C) 2026 GoodData Corporation

import { type ComponentProps } from "react";

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { RawIntlProvider } from "react-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
    type IDashboardMeasureValueFilter,
    type IMeasureValueFilter,
    type MeasureValueFilterCondition,
    idRef,
    localIdRef,
    newMeasureValueFilterWithOptions,
} from "@gooddata/sdk-model";

import { createInternalIntl } from "../../localization/createInternalIntl.js";

import { DefaultDashboardMeasureValueFilter } from "./DefaultDashboardMeasureValueFilter.js";

const MEASURE_LOCAL_ID = "mvf_activities";
const BUTTON_NAME = /# of Activities/;

const dashboardMvf: IDashboardMeasureValueFilter = {
    dashboardMeasureValueFilter: {
        localIdentifier: MEASURE_LOCAL_ID,
        measure: idRef("activities", "measure"),
        conditions: [{ comparison: { operator: "GREATER_THAN", value: 100 } }],
    },
};

const dropdownFilter: IMeasureValueFilter = newMeasureValueFilterWithOptions(localIdRef(MEASURE_LOCAL_ID), {
    operator: "GREATER_THAN",
    value: 100,
});

let mockConditionLabel = "> 100";

vi.mock("../../../model/react/DashboardStoreProvider.js", async () => {
    const [
        { selectIsInEditMode },
        { selectIsApplyFiltersAllAtOnceEnabledAndSet },
        { selectBackendCapabilities },
        { selectMeasureValueFilterConfigsModeMap },
    ] = await Promise.all([
        import("../../../model/store/renderMode/renderModeSelectors.js"),
        import("../../../model/store/config/configSelectors.js"),
        import("../../../model/store/backendCapabilities/backendCapabilitiesSelectors.js"),
        import("../../../model/store/tabs/measureValueFilterConfigs/measureValueFilterConfigsSelectors.js"),
    ]);
    return {
        useDashboardDispatch: () => vi.fn(),
        useDashboardSelector: (selector: unknown) => {
            if (selector === selectIsInEditMode || selector === selectIsApplyFiltersAllAtOnceEnabledAndSet) {
                return false;
            }
            if (selector === selectBackendCapabilities) {
                return {};
            }
            if (selector === selectMeasureValueFilterConfigsModeMap) {
                return new Map();
            }
            return undefined;
        },
    };
});

vi.mock("../../../model/react/useDashboardCommandProcessing.js", () => ({
    useDashboardCommandProcessing: () => ({ run: vi.fn() }),
}));

vi.mock("./useDashboardMeasureValueFilterData.js", async (importOriginal) => {
    const original = await importOriginal<typeof import("./useDashboardMeasureValueFilterData.js")>();
    return {
        ...original,
        useDashboardMeasureValueFilterData: () => ({
            measure: idRef("activities", "measure"),
            localIdentifier: MEASURE_LOCAL_ID,
            customTitle: undefined,
            catalogMetric: undefined,
            isMissingMetric: false,
            defaultMetricTitle: "# of Activities",
            metricTitle: "# of Activities",
            format: undefined,
            usePercentage: false,
            conditions: undefined,
            dimensionality: undefined,
            dimensionalityItems: [],
            catalogDimensionality: [],
            loadCatalogDimensionality: () => Promise.resolve([]),
            conditionLabel: mockConditionLabel,
            dropdownFilter,
            separators: { thousand: ",", decimal: "." },
            locale: "en-US",
        }),
    };
});

function Wrapper({
    onChanged,
}: {
    onChanged: ComponentProps<typeof DefaultDashboardMeasureValueFilter>["onMeasureValueFilterChanged"];
}) {
    return (
        <RawIntlProvider value={createInternalIntl()}>
            <DefaultDashboardMeasureValueFilter
                filter={dashboardMvf}
                filterIndex={0}
                readonly={false}
                onMeasureValueFilterChanged={onChanged}
            />
        </RawIntlProvider>
    );
}

describe("DefaultDashboardMeasureValueFilter focus return", () => {
    beforeEach(() => {
        mockConditionLabel = "> 100";
    });

    afterEach(() => {
        cleanup();
    });

    async function openWithKeyboard() {
        const user = userEvent.setup();
        const view = render(<Wrapper onChanged={() => {}} />);
        const button = screen.getByRole("button", { name: BUTTON_NAME });
        button.focus();
        expect(document.activeElement).toBe(button);
        await user.keyboard("{Enter}");
        await screen.findByRole("dialog");
        return { user, view, button };
    }

    it("returns focus to the filter button after Cancel", async () => {
        const { user, button } = await openWithKeyboard();

        const cancel = screen.getByRole("button", { name: "Cancel" });
        cancel.focus();
        await user.keyboard("{Enter}");

        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(document.activeElement).toBe(button);
    });

    it("returns focus to the filter button after Apply", async () => {
        const onChanged = vi.fn(
            (_filter: unknown, _conditions: MeasureValueFilterCondition[] | undefined) => {
                // mirrors the store update: applied conditions change the condition label on the button
                mockConditionLabel = "> 1000";
            },
        );
        const user = userEvent.setup();
        const view = render(<Wrapper onChanged={onChanged} />);
        const button = screen.getByRole("button", { name: BUTTON_NAME });
        button.focus();
        await user.keyboard("{Enter}");
        await screen.findByRole("dialog");

        fireEvent.change(screen.getByDisplayValue("100"), { target: { value: "1000" } });
        const apply = screen.getByRole("button", { name: "Apply" });
        apply.focus();
        await user.keyboard("{Enter}");

        expect(onChanged).toHaveBeenCalled();
        view.rerender(<Wrapper onChanged={onChanged} />);

        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(document.activeElement).toBe(screen.getByRole("button", { name: /# of Activities/ }));
    });

    it("keeps the same filter button element when the condition changes", () => {
        const view = render(<Wrapper onChanged={() => {}} />);
        const before = screen.getByRole("button", { name: BUTTON_NAME });

        mockConditionLabel = "> 1000";
        view.rerender(<Wrapper onChanged={() => {}} />);

        const after = screen.getByRole("button", { name: BUTTON_NAME });
        expect(after).toBe(before);
        expect(after).toHaveTextContent("> 1000");
    });

    it("returns focus to the filter button after Apply with Enter in the value input", async () => {
        const onChanged = vi.fn(
            (_filter: unknown, _conditions: MeasureValueFilterCondition[] | undefined) => {
                mockConditionLabel = "> 1000";
            },
        );
        const user = userEvent.setup();
        const view = render(<Wrapper onChanged={onChanged} />);
        const button = screen.getByRole("button", { name: BUTTON_NAME });
        button.focus();
        await user.keyboard("{Enter}");
        await screen.findByRole("dialog");

        const input = screen.getByDisplayValue("100");
        await user.clear(input);
        await user.type(input, "1000");
        // happy-dom user-event does not set keyCode, which InputPure reads
        fireEvent.keyDown(input, { key: "Enter", keyCode: 13 });

        expect(onChanged).toHaveBeenCalled();
        view.rerender(<Wrapper onChanged={onChanged} />);

        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(document.activeElement).toBe(screen.getByRole("button", { name: BUTTON_NAME }));
    });
});
