// (C) 2026 GoodData Corporation

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { IntlDecorator } from "../DateRangePicker/IntlDecorators.js";
import { type IUiAbsoluteGranularityDateFilterForm } from "../interfaces/index.js";

import { AbsoluteDateFilterForm } from "./AbsoluteDateFilterForm.js";

const months: IUiAbsoluteGranularityDateFilterForm = {
    localIdentifier: "ABSOLUTE_FORM",
    type: "absoluteGranularityForm",
    name: "",
    visible: true,
    granularity: "GDC.time.month",
    from: "2026-03",
    to: "2026-05",
};

const weeks: IUiAbsoluteGranularityDateFilterForm = {
    ...months,
    granularity: "GDC.time.week",
    from: "2010-10",
    to: "2010-10",
};

function renderForm(withoutApply: boolean, selectedFilterOption = months) {
    const submitForm = vi.fn();
    render(
        IntlDecorator(
            <AbsoluteDateFilterForm
                dateFormat="MM/dd/yyyy"
                selectedFilterOption={selectedFilterOption}
                isMobile={false}
                onSelectedFilterOptionChange={vi.fn()}
                isTimeEnabled={false}
                withoutApply={withoutApply}
                submitForm={submitForm}
                isGranularityEnabled
                availableGranularities={["GDC.time.date", "GDC.time.week_us", "GDC.time.month"]}
            />,
        ),
    );
    return submitForm;
}

async function pressEnterInStartField() {
    const input = await waitFor(() => {
        const found = document.querySelector<HTMLInputElement>(".rc-picker input[date-range='start']");
        expect(found).not.toBeNull();
        return found!;
    });
    fireEvent.keyDown(input, { key: "Enter", code: "Enter" });
}

describe("AbsoluteDateFilterForm", () => {
    // The picker is lazy; loading it up front keeps the first render well inside waitFor's timeout.
    beforeAll(async () => {
        await import("../PeriodRangePicker/PeriodRangePickerImpl.js");
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it("applies a complete range on Enter when the filter has an Apply button", async () => {
        const submitForm = renderForm(false);
        await pressEnterInStartField();
        await waitFor(() => expect(submitForm).toHaveBeenCalledTimes(1));
    });

    it("leaves Enter alone when all filters are applied at once", async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const submitForm = renderForm(true);
        await pressEnterInStartField();
        // The submit is debounced, so run it out before checking.
        vi.runAllTimers();
        expect(submitForm).not.toHaveBeenCalled();
    });

    it.each([
        ["applies the weeks on Enter on one of them when the filter has an Apply button", false, 1],
        ["leaves the weeks unapplied on Enter when all filters are applied at once", true, 0],
    ])("%s", (_case, withoutApply, submitCount) => {
        vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});
        const submitForm = renderForm(withoutApply, weeks);

        fireEvent.mouseMove(document.querySelector<HTMLElement>('[role="option"][id$="-2010-03-07"]')!);
        fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter" });

        expect(submitForm).toHaveBeenCalledTimes(submitCount);
    });
});
