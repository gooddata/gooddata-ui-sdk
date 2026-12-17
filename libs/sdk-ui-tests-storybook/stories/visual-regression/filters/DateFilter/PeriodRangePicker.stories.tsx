// (C) 2026 GoodData Corporation

import { type ReactNode, useState } from "react";

import { type WeekStart } from "@gooddata/sdk-model";
import { IntlWrapper } from "@gooddata/sdk-ui";
import {
    type IPeriodRange,
    PeriodRangePicker,
    type PeriodRangePickerGranularity,
} from "@gooddata/sdk-ui-filters";

import { type IStoryParameters, State } from "../../../_infra/backstopScenario.js";
import { FixedNow } from "../../../_infra/FixedNow.js";
import { wrapWithTheme } from "../../themeWrapper.js";
import "@gooddata/sdk-ui-filters/styles/css/dateFilter.css";

const wrapperStyle = { width: 400, padding: "1em 1em" };

// The year grid's pages depend on the current year, so the year stories pin it.
const YEAR_STORY_NOW = new Date(2026, 2, 25);

const initialRangeByGranularity: Record<PeriodRangePickerGranularity, IPeriodRange> = {
    "GDC.time.date": { from: "2026-03-02", to: "2026-03-10" },
    "GDC.time.week": { from: "2026-10", to: "2026-10" },
    "GDC.time.month": { from: "2026-03", to: "2026-05" },
    "GDC.time.quarter": { from: "2026-1", to: "2026-2" },
    "GDC.time.year": { from: "2025", to: "2026" },
};

function PeriodRangePickerExample({
    granularity,
    weekStart,
    customRangeHint,
    dateFormat,
    initialRange,
    isTimeEnabled,
    isSecondsEnabled,
}: {
    granularity: PeriodRangePickerGranularity;
    weekStart?: WeekStart;
    customRangeHint?: ReactNode;
    dateFormat?: string;
    initialRange?: IPeriodRange;
    isTimeEnabled?: boolean;
    isSecondsEnabled?: boolean;
}) {
    const [range, setRange] = useState<IPeriodRange>(initialRange ?? initialRangeByGranularity[granularity]);
    return (
        <IntlWrapper locale="en-US">
            <div style={wrapperStyle} className="screenshot-target">
                {/* The active bar's width transitions/settles asynchronously, so a capture of it
                    can flake between runs. Hide it since it's not the subject under test. */}
                <style>{".screenshot-target .rc-picker-active-bar { display: none; }"}</style>
                <PeriodRangePicker
                    granularity={granularity}
                    range={range}
                    onRangeChange={setRange}
                    isMobile={false}
                    submitForm={() => {}}
                    weekStart={weekStart}
                    customRangeHint={customRangeHint}
                    dateFormat={dateFormat}
                    isTimeEnabled={isTimeEnabled}
                    isSecondsEnabled={isSecondsEnabled}
                />
            </div>
        </IntlWrapper>
    );
}

const openedScreenshot: IStoryParameters["screenshots"] = {
    closed: { readySelector: { selector: ".screenshot-target", state: State.Attached } },
    opened: {
        readySelector: { selector: ".screenshot-target", state: State.Attached },
        clickSelector: ".s-period-range-picker input",
        delay: { postOperation: 200 },
    },
};

// Same as openedScreenshot, plus an "opened-to" capture: clicking the "to" field must reliably (re)open the
// shared calendar too, not just the "from" field the plain `opened` capture above already exercises. Applied
// only to Day/DayThemed below to keep the visual-regression suite's runtime/baseline-review cost down.
const openedScreenshotWithEndField: IStoryParameters["screenshots"] = {
    ...openedScreenshot,
    "opened-to": {
        readySelector: { selector: ".screenshot-target", state: State.Attached },
        clickSelector: '.s-period-range-picker input[date-range="end"]',
        delay: { postOperation: 200 },
    },
};

// rc-picker's field isn't a masked input here (no `format={{ type: "mask" }}` is passed), so a stray
// character just lands in the text and fails the strict parse. A field shows its error only once it is
// left, so a click on the format hint below the fields moves focus out of it. The screenshotter waits for
// postInteractionWait before it clicks, so a fixed delay waits for the error instead (as in WeekRangeList).
// keyPressSelector only focuses the field, and the calendar opens on a click on a field alone, so the
// dropdown stays closed and the error row below the fields stays unobstructed.
const errorScreenshot: IStoryParameters["screenshots"] = {
    error: {
        readySelector: { selector: ".screenshot-target", state: State.Attached },
        keyPressSelector: {
            selector: '.s-period-range-picker input[date-range="start"]',
            keyPress: "x",
        },
        clickSelector: ".gd-period-range-picker__hint",
        delay: { postOperation: 300 },
    },
};

// With the error under the end field only, both field boxes still have to stay level.
const errorEndScreenshot: IStoryParameters["screenshots"] = {
    "error-end": {
        readySelector: { selector: ".screenshot-target", state: State.Attached },
        keyPressSelector: {
            selector: '.s-period-range-picker input[date-range="end"]',
            keyPress: "x",
        },
        clickSelector: ".gd-period-range-picker__hint",
        delay: { postOperation: 300 },
    },
};

export default {
    title: "10 Filters/DateFilter/PeriodRangePicker",
};

export function Day() {
    return <PeriodRangePickerExample granularity="GDC.time.date" />;
}
Day.parameters = {
    kind: "day",
    screenshots: { ...openedScreenshotWithEndField, ...errorScreenshot, ...errorEndScreenshot },
} satisfies IStoryParameters;

export function DayWithCustomHint() {
    return (
        <PeriodRangePickerExample
            granularity="GDC.time.date"
            customRangeHint={<span className="s-custom-range-hint">Custom hint content</span>}
        />
    );
}
DayWithCustomHint.parameters = {
    kind: "day with custom hint",
    screenshots: openedScreenshot,
} satisfies IStoryParameters;

export function Week() {
    return <PeriodRangePickerExample granularity="GDC.time.week" />;
}
Week.parameters = { kind: "week", screenshots: openedScreenshot } satisfies IStoryParameters;

export function WeekMondayStart() {
    return <PeriodRangePickerExample granularity="GDC.time.week" weekStart="Monday" />;
}
WeekMondayStart.parameters = {
    kind: "week monday start",
    screenshots: openedScreenshot,
} satisfies IStoryParameters;

// Opens the calendar from the keyboard, with the active cell on the end field's period.
const keyboardScreenshot: IStoryParameters["screenshots"] = {
    "opened-keyboard": {
        readySelector: { selector: ".screenshot-target", state: State.Attached },
        keyPressSelector: {
            selector: '.s-period-range-picker input[date-range="end"]',
            keyPress: "Alt+ArrowDown",
        },
        delay: { postOperation: 200 },
    },
};

export function Month() {
    return <PeriodRangePickerExample granularity="GDC.time.month" />;
}
Month.parameters = {
    kind: "month",
    screenshots: { ...openedScreenshot, ...keyboardScreenshot },
} satisfies IStoryParameters;

export function Quarter() {
    return <PeriodRangePickerExample granularity="GDC.time.quarter" />;
}
Quarter.parameters = { kind: "quarter", screenshots: openedScreenshot } satisfies IStoryParameters;

export function Year() {
    return (
        <FixedNow now={YEAR_STORY_NOW}>
            <PeriodRangePickerExample granularity="GDC.time.year" />
        </FixedNow>
    );
}
Year.parameters = { kind: "year", screenshots: openedScreenshot } satisfies IStoryParameters;

export const DayThemed = () => wrapWithTheme(<PeriodRangePickerExample granularity="GDC.time.date" />);
DayThemed.parameters = {
    kind: "day themed",
    screenshots: { ...openedScreenshotWithEndField, ...errorScreenshot },
} satisfies IStoryParameters;

export const WeekThemed = () => wrapWithTheme(<PeriodRangePickerExample granularity="GDC.time.week" />);
WeekThemed.parameters = { kind: "week themed", screenshots: openedScreenshot } satisfies IStoryParameters;

export const WeekMondayStartThemed = () =>
    wrapWithTheme(<PeriodRangePickerExample granularity="GDC.time.week" weekStart="Monday" />);
WeekMondayStartThemed.parameters = {
    kind: "week monday start themed",
    screenshots: openedScreenshot,
} satisfies IStoryParameters;

export const MonthThemed = () => wrapWithTheme(<PeriodRangePickerExample granularity="GDC.time.month" />);
MonthThemed.parameters = { kind: "month themed", screenshots: openedScreenshot } satisfies IStoryParameters;

export const QuarterThemed = () => wrapWithTheme(<PeriodRangePickerExample granularity="GDC.time.quarter" />);
QuarterThemed.parameters = {
    kind: "quarter themed",
    screenshots: openedScreenshot,
} satisfies IStoryParameters;

export const YearThemed = () =>
    wrapWithTheme(
        <FixedNow now={YEAR_STORY_NOW}>
            <PeriodRangePickerExample granularity="GDC.time.year" />
        </FixedNow>,
    );
YearThemed.parameters = { kind: "year themed", screenshots: openedScreenshot } satisfies IStoryParameters;

export function DayWithCustomFormat() {
    return <PeriodRangePickerExample granularity="GDC.time.date" dateFormat="dd/MM/yyyy" />;
}
DayWithCustomFormat.parameters = {
    kind: "day with custom format",
    screenshots: openedScreenshot,
} satisfies IStoryParameters;

export function DayWithTime() {
    return (
        <PeriodRangePickerExample
            granularity="GDC.time.date"
            initialRange={{ from: "2026-03-02 09:00", to: "2026-03-10 17:30" }}
            isTimeEnabled
        />
    );
}
DayWithTime.parameters = {
    kind: "day with time",
    screenshots: openedScreenshot,
} satisfies IStoryParameters;

export function DayWithSeconds() {
    return (
        <PeriodRangePickerExample
            granularity="GDC.time.date"
            initialRange={{ from: "2026-03-02 09:00:00", to: "2026-03-10 17:30:45" }}
            isTimeEnabled
            isSecondsEnabled
        />
    );
}
DayWithSeconds.parameters = {
    kind: "day with seconds",
    screenshots: { closed: openedScreenshot["closed"] },
} satisfies IStoryParameters;
