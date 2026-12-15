// (C) 2026 GoodData Corporation

import { type ComponentProps } from "react";

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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
const MISSING_METRIC_TOOLTIP = /metric used in this filter no longer exists/;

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
let mockIsMissingMetric = false;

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
            isMissingMetric: mockIsMissingMetric,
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

type WrapperOnChanged = ComponentProps<
    typeof DefaultDashboardMeasureValueFilter
>["onMeasureValueFilterChanged"];

function queryMissingMetricBubble() {
    return document.querySelector(".bubble-negative");
}

function Wrapper({ onChanged }: { onChanged: WrapperOnChanged }) {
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
        mockIsMissingMetric = false;
    });

    afterEach(() => {
        cleanup();
    });

    async function openWithKeyboard(onChanged: WrapperOnChanged = () => {}) {
        const user = userEvent.setup();
        const view = render(<Wrapper onChanged={onChanged} />);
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

    it("keeps the same filter button element when the metric becomes missing", () => {
        const view = render(<Wrapper onChanged={() => {}} />);
        const before = screen.getByRole("button", { name: BUTTON_NAME });
        before.focus();

        mockIsMissingMetric = true;
        view.rerender(<Wrapper onChanged={() => {}} />);

        const after = screen.getByRole("button", { name: BUTTON_NAME });
        expect(after).toBe(before);
        expect(after).toHaveClass("s-mvf-missing-metric");
        expect(document.activeElement).toBe(after);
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

    describe("with a missing metric", () => {
        beforeEach(() => {
            mockIsMissingMetric = true;
        });

        it("shows the missing metric tooltip on hover while the dropdown is closed", async () => {
            const user = userEvent.setup();
            render(<Wrapper onChanged={() => {}} />);

            await user.hover(screen.getByRole("button", { name: BUTTON_NAME }));

            await waitFor(() => expect(queryMissingMetricBubble()).toHaveTextContent(MISSING_METRIC_TOOLTIP));
        });

        it("keeps the same filter button element while the dropdown is open", async () => {
            const { button } = await openWithKeyboard();

            expect(button).toBeInTheDocument();
            expect(screen.getByRole("button", { name: BUTTON_NAME })).toBe(button);
        });

        it("returns focus to the same filter button element after Escape", async () => {
            const { user, button } = await openWithKeyboard();

            await user.keyboard("{Escape}");

            await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
            expect(button).toBeInTheDocument();
            expect(document.activeElement).toBe(button);
        });

        it("does not show the missing metric tooltip again after the dropdown closes", () => {
            vi.useFakeTimers();
            try {
                render(<Wrapper onChanged={() => {}} />);
                const button = screen.getByRole("button", { name: BUTTON_NAME });

                fireEvent.mouseEnter(button);
                act(() => {
                    vi.advanceTimersByTime(200);
                });
                expect(queryMissingMetricBubble()).toHaveTextContent(MISSING_METRIC_TOOLTIP);

                fireEvent.click(button);
                act(() => {
                    vi.runOnlyPendingTimers();
                });
                expect(screen.getByRole("dialog")).toBeInTheDocument();
                expect(queryMissingMetricBubble()).not.toBeInTheDocument();

                fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
                act(() => {
                    vi.runOnlyPendingTimers();
                });
                expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
                expect(queryMissingMetricBubble()).not.toBeInTheDocument();
            } finally {
                vi.useRealTimers();
            }
        });

        it("describes the filter button with the missing metric reason", () => {
            render(<Wrapper onChanged={() => {}} />);

            expect(screen.getByRole("button", { name: BUTTON_NAME })).toHaveAccessibleDescription(
                MISSING_METRIC_TOOLTIP,
            );
        });

        it("returns focus to the same filter button element after Apply", async () => {
            const onChanged = vi.fn<WrapperOnChanged>();
            const { user, button } = await openWithKeyboard(onChanged);

            fireEvent.change(screen.getByDisplayValue("100"), { target: { value: "1000" } });
            screen.getByRole("button", { name: "Apply" }).focus();
            await user.keyboard("{Enter}");

            await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
            expect(onChanged).toHaveBeenCalled();
            expect(document.activeElement).toBe(button);
        });

        it("returns focus to the same filter button element after Cancel", async () => {
            const { user, button } = await openWithKeyboard();

            screen.getByRole("button", { name: "Cancel" }).focus();
            await user.keyboard("{Enter}");

            await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
            expect(document.activeElement).toBe(button);
        });
    });
});
