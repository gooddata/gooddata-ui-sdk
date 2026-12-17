// (C) 2026 GoodData Corporation

import { useState } from "react";

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { IntlDecorator } from "../DateRangePicker/IntlDecorators.js";

import { PeriodRangePickerImpl } from "./PeriodRangePickerImpl.js";
import { type IPeriodRange, type PeriodRangePickerGranularity } from "./types.js";

interface IHarnessOptions {
    granularity?: PeriodRangePickerGranularity;
    isTimeEnabled?: boolean;
    isSecondsEnabled?: boolean;
    ignoreEnter?: boolean;
}

// Holds the range the way the static period form does, so every change comes back as the `range` prop.
function renderTimePicker(
    initialRange: IPeriodRange,
    {
        granularity = "GDC.time.date",
        isTimeEnabled = true,
        isSecondsEnabled,
        ignoreEnter,
    }: IHarnessOptions = {},
) {
    const onRangeChange = vi.fn();
    const submitForm = vi.fn();
    const onValidityChange = vi.fn();
    let setParentRange: (range: IPeriodRange) => void = () => {};

    function Harness() {
        const [range, setRange] = useState(initialRange);
        setParentRange = setRange;
        return (
            <PeriodRangePickerImpl
                granularity={granularity}
                range={range}
                onRangeChange={(newRange) => {
                    onRangeChange(newRange);
                    setRange(newRange);
                }}
                isMobile={false}
                submitForm={submitForm}
                ignoreEnter={ignoreEnter}
                isTimeEnabled={isTimeEnabled}
                isSecondsEnabled={isSecondsEnabled}
                onValidityChange={onValidityChange}
            />
        );
    }

    render(IntlDecorator(<Harness />));
    return {
        onRangeChange,
        submitForm,
        onValidityChange,
        /** Hands a range down from outside, as the parent can. */
        replaceRange: (range: IPeriodRange) => act(() => setParentRange(range)),
    };
}

const getTimeFields = () => [screen.getByLabelText("Start time"), screen.getByLabelText("End time")];
const getTimeValues = () => getTimeFields().map((field) => (field as HTMLInputElement).value);
const getDateFields = () =>
    Array.from(document.querySelectorAll<HTMLInputElement>(".rc-picker input[date-range]"));
const hintText = () => document.querySelector(".gd-period-range-picker__hint")?.textContent;
const previewText = () => document.querySelector(".s-period-range-picker-preview")?.textContent;
const isCalendarOpen = () => {
    const calendar = document.querySelector(".rc-picker-dropdown");
    return !!calendar && !calendar.classList.contains("rc-picker-dropdown-hidden");
};

describe("PeriodRangePicker with time", () => {
    it("shows the times of the days and the time format", () => {
        renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-10 17:30" });

        expect(getDateFields().map((field) => field.value)).toEqual(["2026-03-02", "2026-03-10"]);
        expect(getTimeValues()).toEqual(["09:00", "17:30"]);
        expect(hintText()).toContain("Time format: HH:MM, max. value 23:59");
    });

    it("puts each time right after the date of its side, in the order of the rows on screen", () => {
        renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-10 17:30" });

        const labels = Array.from(
            document.querySelectorAll<HTMLInputElement>(".gd-period-range-picker input"),
        ).map((input) => document.querySelector(`label[for='${input.id}']`)?.textContent);

        expect(labels).toEqual(["Start date", "Start time", "End date", "End time"]);
    });

    it("lets a time field take a click without opening the calendar, and closes the calendar for it", async () => {
        renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-10 17:30" });
        const [startDate] = getDateFields();
        const [startTime] = getTimeFields();

        expect(fireEvent.mouseDown(startTime)).toBe(true);
        fireEvent.click(startTime);
        expect(isCalendarOpen()).toBe(false);

        fireEvent.click(startDate);
        await waitFor(() => expect(isCalendarOpen()).toBe(true));
        fireEvent.focus(startTime);
        await waitFor(() => expect(isCalendarOpen()).toBe(false));
    });

    it("closes the calendar on Tab to a time field and opens it on Tab to the next date field", async () => {
        renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-10 17:30" });
        const [startDate, endDate] = getDateFields();
        const [startTime] = getTimeFields();

        fireEvent.click(startDate);
        await waitFor(() => expect(isCalendarOpen()).toBe(true));
        fireEvent.keyDown(startDate, { key: "Tab", code: "Tab" });
        act(() => startTime.focus());
        await waitFor(() => expect(isCalendarOpen()).toBe(false));
        fireEvent.keyDown(startTime, { key: "Tab", code: "Tab" });
        act(() => endDate.focus());
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 50));
        });
        expect(isCalendarOpen()).toBe(true);
        expect(endDate).toHaveAttribute("aria-expanded", "true");
    });

    it("shows seconds when they are enabled", () => {
        renderTimePicker(
            { from: "2026-03-02 09:00:15", to: "2026-03-10 17:30:45" },
            { isSecondsEnabled: true },
        );

        expect(getTimeValues()).toEqual(["09:00:15", "17:30:45"]);
        expect(hintText()).toContain("Time format: HH:MM:SS, max. value 23:59:59");
    });

    it("starts days without a time at the start and end of the day", () => {
        renderTimePicker({ from: "2026-03-02", to: "2026-03-10" });

        expect(getTimeValues()).toEqual(["00:00", "23:59"]);
    });

    it.each([
        ["without time", { isTimeEnabled: false }],
        ["for another granularity", { granularity: "GDC.time.month" as const }],
    ])("shows no time fields %s", (_, options) => {
        renderTimePicker({ from: "2026-03", to: "2026-05" }, options);

        expect(screen.queryByLabelText("Start time")).not.toBeInTheDocument();
        expect(hintText()).not.toContain("Time format");
    });

    it("reports the days with the time typed once the field is left", () => {
        const { onRangeChange } = renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-10 17:30" });
        const [, endTime] = getTimeFields();

        fireEvent.change(endTime, { target: { value: "18:15" } });
        expect(onRangeChange).not.toHaveBeenCalled();
        fireEvent.blur(endTime);

        expect(onRangeChange).toHaveBeenLastCalledWith({ from: "2026-03-02 09:00", to: "2026-03-10 18:15" });
    });

    it("does not check a time still being typed, as typing 18 passes through 01", () => {
        const { onRangeChange } = renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-02 17:30" });
        const [, endTime] = getTimeFields();

        fireEvent.change(endTime, { target: { value: "01:30" } });

        expect(screen.queryByText(/Invalid end time/)).not.toBeInTheDocument();
        expect(endTime).not.toHaveAttribute("aria-invalid", "true");
        expect(previewText()).toBe("Preview: 03/02/2026, 09:00 – 17:30");
        expect(onRangeChange).not.toHaveBeenCalled();

        fireEvent.change(endTime, { target: { value: "18:30" } });
        fireEvent.blur(endTime);

        expect(previewText()).toBe("Preview: 03/02/2026, 09:00 – 18:30");
        expect(onRangeChange).toHaveBeenLastCalledWith({ from: "2026-03-02 09:00", to: "2026-03-02 18:30" });
    });

    it("compares the times as times, whatever their padding", () => {
        renderTimePicker({ from: "2026-03-02 9:00", to: "2026-03-02 17:30" });

        expect(getTimeValues()).toEqual(["09:00", "17:30"]);
        expect(screen.queryByText(/Invalid/)).not.toBeInTheDocument();
    });

    it("treats a time that is not a time of day as none", () => {
        const { onRangeChange } = renderTimePicker({ from: "2026-03-02 09", to: "2026-03-10 17:30" });
        const [, endTime] = getTimeFields();

        fireEvent.change(endTime, { target: { value: "18:00" } });
        fireEvent.blur(endTime);

        expect(onRangeChange).toHaveBeenLastCalledWith({ from: "2026-03-02 00:00", to: "2026-03-10 18:00" });
    });

    it("keeps the times when a day is changed", () => {
        const { onRangeChange } = renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-10 17:30" });
        const [startDate] = getDateFields();

        fireEvent.focus(startDate);
        fireEvent.change(startDate, { target: { value: "2026-03-05" } });
        fireEvent.blur(startDate);

        expect(onRangeChange).toHaveBeenLastCalledWith({ from: "2026-03-05 09:00", to: "2026-03-10 17:30" });
    });

    it("keeps the time of a side whose day is cleared and typed again", () => {
        const { onRangeChange } = renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-10 17:30" });
        const [, endDate] = getDateFields();

        fireEvent.focus(endDate);
        fireEvent.change(endDate, { target: { value: "" } });
        fireEvent.blur(endDate);
        expect(getTimeValues()).toEqual(["09:00", "17:30"]);

        fireEvent.focus(endDate);
        fireEvent.change(endDate, { target: { value: "2026-03-12" } });
        fireEvent.blur(endDate);

        expect(onRangeChange).toHaveBeenLastCalledWith({ from: "2026-03-02 09:00", to: "2026-03-12 17:30" });
    });

    it("keeps the times typed before the days", () => {
        const { onRangeChange } = renderTimePicker({});
        const [startTime, endTime] = getTimeFields();
        const [startDate] = getDateFields();

        fireEvent.change(startTime, { target: { value: "09:00" } });
        fireEvent.change(endTime, { target: { value: "17:30" } });
        fireEvent.focus(startDate);
        fireEvent.change(startDate, { target: { value: "2026-03-02" } });
        fireEvent.blur(startDate);

        expect(onRangeChange).toHaveBeenLastCalledWith({ from: "2026-03-02 09:00", to: undefined });
        expect(getTimeValues()).toEqual(["09:00", "17:30"]);
    });

    it("fits a time kept without its day to seconds becoming available", () => {
        const onRangeChange = vi.fn();
        function Harness({ isSecondsEnabled }: { isSecondsEnabled: boolean }) {
            const [range, setRange] = useState<IPeriodRange>({ to: "2026-03-10 17:30" });
            return (
                <PeriodRangePickerImpl
                    granularity="GDC.time.date"
                    range={range}
                    onRangeChange={(newRange) => {
                        onRangeChange(newRange);
                        setRange(newRange);
                    }}
                    isMobile={false}
                    submitForm={vi.fn()}
                    isTimeEnabled
                    isSecondsEnabled={isSecondsEnabled}
                />
            );
        }
        const { rerender } = render(IntlDecorator(<Harness isSecondsEnabled={false} />));
        const [startTime] = getTimeFields();
        const [startDate] = getDateFields();

        fireEvent.change(startTime, { target: { value: "09:00" } });
        fireEvent.blur(startTime);
        rerender(IntlDecorator(<Harness isSecondsEnabled />));

        fireEvent.focus(startDate);
        fireEvent.change(startDate, { target: { value: "2026-03-02" } });
        fireEvent.blur(startDate);

        expect(onRangeChange).toHaveBeenLastCalledWith({
            from: "2026-03-02 09:00:00",
            to: "2026-03-10 17:30:00",
        });
    });

    describe("a time left cleared or half-typed", () => {
        const startTimeError = "Error: Invalid start time — use HH:MM format.";
        const clearStartTime = () => {
            const [startTime] = getTimeFields();
            fireEvent.change(startTime, { target: { value: "" } });
            return startTime;
        };

        it("stays empty with an error once the field is left, and reports nothing", () => {
            const { onRangeChange, onValidityChange } = renderTimePicker({
                from: "2026-03-02 09:00",
                to: "2026-03-10 17:30",
            });

            fireEvent.blur(clearStartTime());

            expect(getTimeValues()).toEqual(["", "17:30"]);
            expect(screen.getByText(startTimeError)).toBeInTheDocument();
            expect(getTimeFields()[0]).toHaveAttribute("aria-invalid", "true");
            expect(onRangeChange).not.toHaveBeenCalled();
            expect(onValidityChange).toHaveBeenLastCalledWith(false);
            expect(previewText()).toBeUndefined();
        });

        it("shows no error while the field is still being typed", () => {
            const { onValidityChange } = renderTimePicker({
                from: "2026-03-02 09:00",
                to: "2026-03-10 17:30",
            });

            clearStartTime();

            expect(screen.queryByText(startTimeError)).not.toBeInTheDocument();
            expect(onValidityChange).toHaveBeenLastCalledWith(false);
        });

        it("shows its error on Enter and applies nothing", async () => {
            const { submitForm } = renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-10 17:30" });

            fireEvent.keyDown(clearStartTime(), { key: "Enter", code: "Enter" });

            expect(screen.getByText(startTimeError)).toBeInTheDocument();
            await new Promise((resolve) => setTimeout(resolve, 10));
            expect(submitForm).not.toHaveBeenCalled();
        });

        it("names the format with seconds when they are enabled", () => {
            renderTimePicker(
                { from: "2026-03-02 09:00:00", to: "2026-03-10 17:30:00" },
                { isSecondsEnabled: true },
            );

            fireEvent.blur(clearStartTime());

            expect(screen.getByText("Error: Invalid start time — use HH:MM:SS format.")).toBeInTheDocument();
        });

        it("goes away with the error once a full time is typed", () => {
            const { onRangeChange, onValidityChange } = renderTimePicker({
                from: "2026-03-02 09:00",
                to: "2026-03-10 17:30",
            });
            const startTime = clearStartTime();
            fireEvent.blur(startTime);

            fireEvent.change(startTime, { target: { value: "10:15" } });
            fireEvent.blur(startTime);

            expect(screen.queryByText(startTimeError)).not.toBeInTheDocument();
            expect(onRangeChange).toHaveBeenLastCalledWith({
                from: "2026-03-02 10:15",
                to: "2026-03-10 17:30",
            });
            expect(onValidityChange).toHaveBeenLastCalledWith(true);
        });

        it.each([
            ["the other time field", () => getTimeFields()[1]],
            ["a date field", () => getDateFields()[1]],
        ])("keeps Enter in %s from applying the range", async (_, field) => {
            const { submitForm } = renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-10 17:30" });
            fireEvent.blur(clearStartTime());

            fireEvent.focus(field());
            fireEvent.keyDown(field(), { key: "Enter", code: "Enter" });

            await new Promise((resolve) => setTimeout(resolve, 10));
            expect(submitForm).not.toHaveBeenCalled();
        });

        it("waits with its error while the date of its row shows one", () => {
            renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-10 17:30" });
            const [startDate] = getDateFields();
            fireEvent.focus(startDate);
            fireEvent.change(startDate, { target: { value: "" } });
            fireEvent.blur(startDate);

            fireEvent.blur(clearStartTime());

            expect(
                screen.getByText("Error: Start date is empty — enter a valid date to continue."),
            ).toBeInTheDocument();
            expect(screen.queryByText(startTimeError)).not.toBeInTheDocument();
            expect(getTimeFields()[0]).not.toHaveAttribute("aria-invalid", "true");
        });

        it("takes the time of a range handed down with another time", () => {
            const { replaceRange } = renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-10 17:30" });
            fireEvent.blur(clearStartTime());

            replaceRange({ from: "2026-03-02 11:00", to: "2026-03-10 17:30" });

            expect(getTimeValues()).toEqual(["11:00", "17:30"]);
            expect(screen.queryByText(startTimeError)).not.toBeInTheDocument();
        });

        it("stays empty when a date is changed, which keeps the time the range has", () => {
            const { onRangeChange } = renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-10 17:30" });
            fireEvent.blur(clearStartTime());
            const [, endDate] = getDateFields();

            fireEvent.focus(endDate);
            fireEvent.change(endDate, { target: { value: "2026-03-12" } });
            fireEvent.blur(endDate);

            expect(onRangeChange).toHaveBeenLastCalledWith({
                from: "2026-03-02 09:00",
                to: "2026-03-12 17:30",
            });
            expect(getTimeValues()).toEqual(["", "17:30"]);
            expect(screen.getByText(startTimeError)).toBeInTheDocument();
        });
    });

    it("shows the time order error on the edited time when one day ends before it starts", () => {
        renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-02 17:30" });
        const [, endTime] = getTimeFields();

        fireEvent.change(endTime, { target: { value: "08:00" } });
        fireEvent.blur(endTime);

        expect(
            screen.getByText("Error: Invalid end time — set a time after the start time."),
        ).toBeInTheDocument();
        expect(endTime).toHaveAttribute("aria-invalid", "true");
    });

    it("shows the time order error under the time field, apart from the error of its date", () => {
        renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-02 17:30" });
        const [, endDate] = getDateFields();
        const [, endTime] = getTimeFields();

        fireEvent.change(endTime, { target: { value: "08:00" } });
        fireEvent.blur(endTime);

        const timeError = document.getElementById(endTime.getAttribute("aria-describedby")!);
        expect(timeError).toHaveTextContent("Invalid end time");
        expect(endTime.closest(".gd-period-range-picker__time")).toContainElement(timeError);
        expect(endDate.getAttribute("aria-describedby")).not.toBe(endTime.getAttribute("aria-describedby"));
    });

    it("keeps the focus and the calendar closed on a press on the time order error", () => {
        renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-02 17:30" });
        const [, endTime] = getTimeFields();
        fireEvent.change(endTime, { target: { value: "08:00" } });
        fireEvent.blur(endTime);
        const errorWrapper = endTime
            .closest(".gd-period-range-picker__time")!
            .querySelector(".gd-period-range-picker__error")!;

        expect(fireEvent.mouseDown(errorWrapper)).toBe(false);
        fireEvent.click(errorWrapper);
        expect(isCalendarOpen()).toBe(false);
    });

    it("shows the time order error in the row of a date edit that reverses the times", () => {
        renderTimePicker({ from: "2026-03-02 18:00", to: "2026-03-05 09:00" });
        const [startDate] = getDateFields();
        const [startTime, endTime] = getTimeFields();

        fireEvent.focus(startDate);
        fireEvent.change(startDate, { target: { value: "2026-03-05" } });
        fireEvent.blur(startDate);

        expect(startTime).toHaveAttribute("aria-invalid", "true");
        expect(endTime).not.toHaveAttribute("aria-invalid", "true");
    });

    it("holds the time order error back while the date that causes it is typed", () => {
        renderTimePicker({ from: "2026-03-01 18:00", to: "2026-03-20 09:00" });
        const [, endDate] = getDateFields();
        const [, endTime] = getTimeFields();

        // On the way from 20 to 15, the text passes through the start day.
        fireEvent.focus(endDate);
        fireEvent.change(endDate, { target: { value: "2026-03-01" } });
        expect(endTime).not.toHaveAttribute("aria-invalid", "true");

        fireEvent.blur(endDate);
        expect(endTime).toHaveAttribute("aria-invalid", "true");
    });

    it("applies nothing on Enter in a date field while the times are reversed within one day", async () => {
        const { submitForm } = renderTimePicker({ from: "2026-03-02 18:00", to: "2026-03-02 09:00" });
        const [, endDate] = getDateFields();

        fireEvent.focus(endDate);
        fireEvent.keyDown(endDate, { key: "Enter", code: "Enter" });

        await new Promise((resolve) => setTimeout(resolve, 10));
        expect(submitForm).not.toHaveBeenCalled();
    });

    it("applies a complete range on Enter in a time field", async () => {
        const { submitForm } = renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-10 17:30" });

        fireEvent.keyDown(getTimeFields()[0], { key: "Enter", code: "Enter" });

        await waitFor(() => expect(submitForm).toHaveBeenCalledTimes(1));
    });

    it("shows the error of a missing date on Enter in a time field", async () => {
        const { submitForm } = renderTimePicker({ from: "2026-03-02 09:00" });
        const [, endDate] = getDateFields();
        const [, endTime] = getTimeFields();

        fireEvent.change(endTime, { target: { value: "17:30" } });
        fireEvent.keyDown(endTime, { key: "Enter", code: "Enter" });

        expect(endDate).toHaveAttribute("aria-invalid", "true");
        await new Promise((resolve) => setTimeout(resolve, 10));
        expect(submitForm).not.toHaveBeenCalled();
    });

    it("applies nothing on Enter in a cleared time field", async () => {
        const { submitForm } = renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-10 17:30" });
        const [startTime] = getTimeFields();

        fireEvent.change(startTime, { target: { value: "" } });
        fireEvent.keyDown(startTime, { key: "Enter", code: "Enter" });

        await new Promise((resolve) => setTimeout(resolve, 10));
        expect(submitForm).not.toHaveBeenCalled();
    });

    it.each([
        [
            "the times are reversed within one day",
            { from: "2026-03-02 18:00", to: "2026-03-02 09:00" },
            false,
        ],
        ["Enter is ignored", { from: "2026-03-02 09:00", to: "2026-03-10 17:30" }, true],
    ])("applies nothing on Enter in a time field when %s", async (_, range, ignoreEnter) => {
        const { submitForm } = renderTimePicker(range, { ignoreEnter });

        fireEvent.keyDown(getTimeFields()[1], { key: "Enter", code: "Enter" });

        await new Promise((resolve) => setTimeout(resolve, 10));
        expect(submitForm).not.toHaveBeenCalled();
    });

    describe("preview", () => {
        it("shows the days with their times, like the filter button", () => {
            renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-10 17:30" });

            expect(previewText()).toBe("Preview: 03/02/2026, 09:00 – 03/10/2026, 17:30");
        });

        it("shows the days alone for whole days", () => {
            renderTimePicker({ from: "2026-03-02 00:00", to: "2026-03-10 23:59" });

            expect(previewText()).toBe("Preview: 03/02/2026 – 03/10/2026");
        });

        it("follows a changed time", () => {
            renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-10 17:30" });

            fireEvent.change(getTimeFields()[1], { target: { value: "18:15" } });

            expect(previewText()).toBe("Preview: 03/02/2026, 09:00 – 03/10/2026, 18:15");
        });

        it("is hidden while the times are reversed within one day", () => {
            renderTimePicker({ from: "2026-03-02 18:00", to: "2026-03-02 09:00" });

            expect(previewText()).toBeUndefined();
        });

        it("is not shown for days without time", () => {
            renderTimePicker({ from: "2026-03-02", to: "2026-03-10" }, { isTimeEnabled: false });

            expect(previewText()).toBeUndefined();
        });
    });

    it("picks a day from the calendar with the keyboard and keeps its time", async () => {
        const { onRangeChange } = renderTimePicker({ from: "2026-03-02 09:00", to: "2026-03-10 17:30" });
        const [startDate] = getDateFields();

        act(() => startDate.focus());
        fireEvent.keyDown(startDate, { key: "ArrowDown", altKey: true });
        fireEvent.keyDown(startDate, { key: "ArrowRight" });
        fireEvent.keyDown(startDate, { key: "Enter" });

        await waitFor(() => expect(isCalendarOpen()).toBe(false));
        expect(startDate.value).toBe("2026-03-03");
        expect(getTimeValues()).toEqual(["09:00", "17:30"]);
        expect(document.activeElement).toBe(startDate);
        expect(onRangeChange).toHaveBeenLastCalledWith({ from: "2026-03-03 09:00", to: "2026-03-10 17:30" });
    });
});
