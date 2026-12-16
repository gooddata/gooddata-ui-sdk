// (C) 2026 GoodData Corporation

import {
    type ComponentProps,
    type FocusEvent,
    type MouseEvent,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import * as rcDeDE from "@rc-component/picker/locale/de_DE";
import * as rcEnGB from "@rc-component/picker/locale/en_GB";
import * as rcEnUS from "@rc-component/picker/locale/en_US";
import * as rcEsES from "@rc-component/picker/locale/es_ES";
import * as rcFiFI from "@rc-component/picker/locale/fi_FI";
import * as rcFrCA from "@rc-component/picker/locale/fr_CA";
import * as rcFrFR from "@rc-component/picker/locale/fr_FR";
import * as rcIdID from "@rc-component/picker/locale/id_ID";
import * as rcItIT from "@rc-component/picker/locale/it_IT";
import * as rcJaJP from "@rc-component/picker/locale/ja_JP";
import * as rcKoKR from "@rc-component/picker/locale/ko_KR";
import * as rcNlNL from "@rc-component/picker/locale/nl_NL";
import * as rcPlPL from "@rc-component/picker/locale/pl_PL";
import * as rcPtBR from "@rc-component/picker/locale/pt_BR";
import * as rcPtPT from "@rc-component/picker/locale/pt_PT";
import * as rcRuRU from "@rc-component/picker/locale/ru_RU";
import * as rcSlSI from "@rc-component/picker/locale/sl_SI";
import * as rcThTH from "@rc-component/picker/locale/th_TH";
import * as rcTrTR from "@rc-component/picker/locale/tr_TR";
import * as rcUkUA from "@rc-component/picker/locale/uk_UA";
import * as rcViVN from "@rc-component/picker/locale/vi_VN";
import * as rcZhCN from "@rc-component/picker/locale/zh_CN";
import * as rcZhTW from "@rc-component/picker/locale/zh_TW";
import cx from "classnames";
import { format, isValid, parse } from "date-fns";
import { defaultImport } from "default-import";
import { type MessageDescriptor, defineMessages, useIntl } from "react-intl";

import { type ILocale, useDebounce, useDebouncedState } from "@gooddata/sdk-ui";
import { useIdPrefixed } from "@gooddata/sdk-ui-kit";

import {
    DEFAULT_DATE_FORMAT,
    TIME_FORMAT_WITH_SECONDS_WITH_SEPARATOR,
    TIME_FORMAT_WITH_SEPARATOR,
    platformDateFnsFormat,
} from "../constants/Platform.js";
import { formatAbsoluteDateRange } from "../utils/FormattingUtils.js";
import { dateToPeriodLiteral, periodLiteralToFirstDate } from "../utils/periodLiterals.js";
import { type StaticPeriodGranularity, resolvePeriodBoundary } from "../utils/StaticPeriodConversions.js";
import { getWeekStartDateFnsLocale } from "../utils/weekStartDateFnsLocale.js";

import { AccessibleFieldInput } from "./AccessibleFieldInput.js";
import { CalendarOverlayHost } from "./CalendarOverlayHost.js";
import { DateFnsRangePicker } from "./dateFnsRangePicker.js";
import { toDisplayDateFormat } from "./displayDateFormat.js";
import { isNonexistentDate } from "./nonexistentDate.js";
import {
    EMPTY_MESSAGE_IDS,
    INVALID_MESSAGE_IDS,
    type IPeriodRangeAccessibility,
    type IPeriodRangeFieldState,
    NONEXISTENT_DATE_MESSAGE_IDS,
    ORDER_ERROR_MESSAGE_ID,
    PeriodRangeAccessibilityContext,
    type PeriodRangeFieldErrorKind,
    type PeriodRangeSide,
    isBlockingFieldError,
    resolveFieldErrorKind,
} from "./periodRangePickerAccessibility.js";
import { PeriodTimeField } from "./PeriodTimeField.js";
import { PreviewAnnouncer } from "./PreviewAnnouncer.js";
import {
    type IPeriodRange,
    type IPeriodRangePickerProps,
    type PeriodRangePickerGranularity,
} from "./types.js";
import { usePeriodRangeTimes } from "./usePeriodRangeTimes.js";
import { YearPageAnchorContext, YearRangePanel, useYearPageAnchor } from "./YearRangePanel.js";

type PickerLocale = NonNullable<ComponentProps<typeof DateFnsRangePicker>["locale"]>;

// rc-picker is date-library agnostic and keeps its own field/header/cell format defaults in moment
// notation (see its `fillLocale`, mirrored in the comment on the guard test in
// tests/PeriodRangePicker.test.tsx). Since some tokens (e.g. "D", "Y") are legal in both moment and
// date-fns notation with different meanings, no static rewrite of an arbitrary format string can safely
// tell which notation it's already in - so every field rc-picker would otherwise default is pinned here,
// in date-fns notation, making all of them unambiguously ours. Spread into every locale via
// getPickerLocale below.
//
// Deliberately also overrides the few values rc-picker's own locale files provide
// (ja/ko/zh `yearFormat: 'YYYY年'`/`'YYYY년'`, fr `dayFormat: 'DD'`): one predictable format set
// everywhere beats per-locale chrome, at the cost of the year-panel suffix and French zero-padding.
export const DATE_FNS_PICKER_FORMATS = {
    fieldDateFormat: "yyyy-MM-dd",
    // Week-numbering year, not the calendar "yyyy": date-fns throws when a week-of-year token is
    // combined with the calendar year, and needs its additional week-year tokens enabled for this one.
    // The year, not the period, is what stays zero-padded: a half-typed year would otherwise parse and get
    // re-spelled under the caret.
    fieldWeekFormat: "w/YYYY",
    fieldMonthFormat: "M/yyyy",
    fieldQuarterFormat: "QQQ/yyyy",
    fieldYearFormat: "yyyy",
    // Never rendered (no time picker mode) but pinned anyway for a clean sweep - see the guard test.
    fieldDateTimeFormat: "yyyy-MM-dd HH:mm",
    fieldTimeFormat: "HH:mm",
    yearFormat: "yyyy",
    cellYearFormat: "yyyy",
    cellQuarterFormat: "QQQ",
    cellDateFormat: "d",
    dayFormat: "d",
    cellMeridiemFormat: "a",
} as const;

// What each period field accepts when typed, handed to rc-picker as its `format` prop, which takes a
// list and outranks the locale's own per-granularity format. Only entry [0] is ever displayed - it is
// how a committed value is spelled and what the field snaps back to; the rest are parse-only
// alternates, tried in order.
//
// The displayed spelling is unpadded, the same way the backend spells these periods, so a field and a chart
// axis never name the same period differently. The alternates keep the padded spelling from being rejected
// outright; Quarter's runs the other way, accepting the bare quarter number. Quarter gets no "QQ/yyyy"
// alternate, so that a month typed into a quarter field errors instead of committing a different range.
//
// No alternate may pair a week-of-year token with a calendar year: date-fns throws on that combination
// and the parse loop has no try/catch, so one such entry would break parsing for that granularity's field.
const GRANULARITY_TO_FIELD_FORMATS: Record<
    Exclude<PeriodRangePickerGranularity, "GDC.time.date">,
    string[]
> = {
    "GDC.time.week": [DATE_FNS_PICKER_FORMATS.fieldWeekFormat, "ww/YYYY"],
    "GDC.time.month": [DATE_FNS_PICKER_FORMATS.fieldMonthFormat, "MM/yyyy"],
    "GDC.time.quarter": [DATE_FNS_PICKER_FORMATS.fieldQuarterFormat, "Q/yyyy"],
    "GDC.time.year": [DATE_FNS_PICKER_FORMATS.fieldYearFormat],
};

// The format shown to the user, in the hint panel, the fields' placeholder and the "invalid" error message,
// for granularities that have no user-configurable date format. These are the user-facing spellings from the
// MC-5452 design, not date-fns tokens - they must never reach `format`/`parse`. Some deliberately differ from
// what the field above actually parses: Quarter shows "Q" but the field spells "QQQ" (e.g. "Q1").
const GRANULARITY_TO_DISPLAY_FORMAT: Record<
    Exclude<PeriodRangePickerGranularity, "GDC.time.date">,
    string
> = {
    "GDC.time.week": "W/YYYY",
    "GDC.time.month": "M/YYYY",
    "GDC.time.quarter": "Q/YYYY",
    "GDC.time.year": "YYYY",
};

// How long typing has to stop before the resolved range is announced.
export const PREVIEW_ANNOUNCEMENT_DELAY = 1000;

const messages = defineMessages({
    dateFormatLabel: { id: "filters.staticPeriod.dateFormatLabel" },
    timeFormatLabel: { id: "filters.staticPeriod.timeFormatLabel" },
    timeFormatLabelWithSeconds: { id: "filters.staticPeriod.timeFormatLabelWithSeconds" },
    startTime: { id: "filters.staticPeriod.timeFrom" },
    endTime: { id: "filters.staticPeriod.timeTo" },
    startTimeAfterEndTime: { id: "filters.staticPeriod.errors.startTimeAfterEndTime" },
    endTimeBeforeStartTime: { id: "filters.staticPeriod.errors.endTimeBeforeStartTime" },
    invalidStartTime: { id: "filters.staticPeriod.errors.invalidStartTime" },
    invalidEndTime: { id: "filters.staticPeriod.errors.invalidEndTime" },
});

// rc-picker's locale files carry the same ESM-`export default`-without-`"type": "module"` packaging quirk as
// its `generate/dateFns` module (see dateFnsRangePicker.tsx), so the default export is unwrapped via
// `defaultImport`, which tolerates both interop shapes these modules can be loaded through.
const pickerLocale = (localeModule: unknown): PickerLocale =>
    defaultImport(localeModule as { default: PickerLocale });

type RcPickerLocales = {
    [locale in ILocale]: PickerLocale;
};

// Mirrors DatePicker.tsx's `convertedLocales`, narrowed to whichever rc-picker bundles under sdk-ui-filters's
// supported intl locale list. rc-picker has no dedicated zh_HK date-picker locale or
// en_AU — both fall back to their closest sibling (zh_TW, en_GB respectively).
const RC_PICKER_LOCALES: RcPickerLocales = {
    "en-US": pickerLocale(rcEnUS),
    "en-US-x-24h": pickerLocale(rcEnUS),
    "de-DE": pickerLocale(rcDeDE),
    "es-ES": pickerLocale(rcEsES),
    "fr-FR": pickerLocale(rcFrFR),
    "ja-JP": pickerLocale(rcJaJP),
    "nl-NL": pickerLocale(rcNlNL),
    "pt-BR": pickerLocale(rcPtBR),
    "pt-PT": pickerLocale(rcPtPT),
    "zh-Hans": pickerLocale(rcZhCN),
    "ru-RU": pickerLocale(rcRuRU),
    "it-IT": pickerLocale(rcItIT),
    "es-419": pickerLocale(rcEsES),
    "en-GB": pickerLocale(rcEnGB),
    "fr-CA": pickerLocale(rcFrCA),
    "zh-Hant": pickerLocale(rcZhTW),
    "en-AU": pickerLocale(rcEnGB),
    "fi-FI": pickerLocale(rcFiFI),
    "zh-HK": pickerLocale(rcZhTW),
    "tr-TR": pickerLocale(rcTrTR),
    "pl-PL": pickerLocale(rcPlPL),
    "ko-KR": pickerLocale(rcKoKR),
    "sl-SI": pickerLocale(rcSlSI),
    "id-ID": pickerLocale(rcIdID),
    "th-TH": pickerLocale(rcThTH),
    "uk-UA": pickerLocale(rcUkUA),
    "vi-VN": pickerLocale(rcViVN),
};

function getPickerLocale(intlLocale: ILocale): PickerLocale {
    return {
        ...(RC_PICKER_LOCALES[intlLocale] ?? RC_PICKER_LOCALES["en-US"]),
        ...DATE_FNS_PICKER_FORMATS,
    };
}

const GRANULARITY_TO_PICKER_MODE: Record<
    PeriodRangePickerGranularity,
    "date" | "week" | "month" | "quarter" | "year"
> = {
    "GDC.time.date": "date",
    "GDC.time.week": "week",
    "GDC.time.month": "month",
    "GDC.time.quarter": "quarter",
    "GDC.time.year": "year",
};

// Registered through `defineMessages` because the message extractor cannot follow ids read through a lookup.
const fieldLabelMessages = defineMessages({
    dateFrom: { id: "filters.staticPeriod.dateFrom" },
    dateTo: { id: "filters.staticPeriod.dateTo" },
    weekFrom: { id: "filters.staticPeriod.weekFrom" },
    weekTo: { id: "filters.staticPeriod.weekTo" },
    monthFrom: { id: "filters.staticPeriod.monthFrom" },
    monthTo: { id: "filters.staticPeriod.monthTo" },
    quarterFrom: { id: "filters.staticPeriod.quarterFrom" },
    quarterTo: { id: "filters.staticPeriod.quarterTo" },
    yearFrom: { id: "filters.staticPeriod.yearFrom" },
    yearTo: { id: "filters.staticPeriod.yearTo" },
});

const GRANULARITY_TO_FIELD_LABELS: Record<
    PeriodRangePickerGranularity,
    Record<PeriodRangeSide, MessageDescriptor>
> = {
    "GDC.time.date": { start: fieldLabelMessages.dateFrom, end: fieldLabelMessages.dateTo },
    "GDC.time.week": { start: fieldLabelMessages.weekFrom, end: fieldLabelMessages.weekTo },
    "GDC.time.month": { start: fieldLabelMessages.monthFrom, end: fieldLabelMessages.monthTo },
    "GDC.time.quarter": { start: fieldLabelMessages.quarterFrom, end: fieldLabelMessages.quarterTo },
    "GDC.time.year": { start: fieldLabelMessages.yearFrom, end: fieldLabelMessages.yearTo },
};

type WeekStartSetting = NonNullable<IPeriodRangePickerProps["weekStart"]>;

// The day boundaries are resolved with the week of the configured week start.
const toStaticPeriodGranularity = (granularity: PeriodRangePickerGranularity): StaticPeriodGranularity =>
    granularity === "GDC.time.week" ? "GDC.time.week_us" : granularity;

function parsePeriodBoundary(
    value: string | undefined,
    granularity: PeriodRangePickerGranularity,
    weekStart: WeekStartSetting,
): Date | null {
    if (!value) {
        return null;
    }
    if (granularity !== "GDC.time.date") {
        return periodLiteralToFirstDate(granularity, value, weekStart) ?? null;
    }
    const date = parse(value, platformDateFnsFormat, new Date());
    // date-fns returns an Invalid Date rather than throwing; handing that to rc-picker renders a
    // broken field instead of an empty one.
    return isValid(date) ? date : null;
}

/**
 * Parses each side of the range independently, so a range with only one side filled still hands
 * rc-picker the side it does have.
 *
 * @remarks
 * Collapsing a half-filled range to `null` would blank BOTH fields: rc-picker maps a `null` value to
 * its `EMPTY_VALUE` and `useCalendarValue`'s effect then resets the rendered calendar value to `[]`.
 * A `[Date, null]` tuple is kept verbatim and clears only the field whose entry is `null`.
 */
function parseRangeValue(
    range: IPeriodRange,
    granularity: PeriodRangePickerGranularity,
    weekStart: WeekStartSetting,
): [Date | null, Date | null] {
    return [
        parsePeriodBoundary(range.from, granularity, weekStart),
        parsePeriodBoundary(range.to, granularity, weekStart),
    ];
}

/**
 * Expands a picked date to the first or last day of its period.
 */
export function resolveSelectedBoundary(
    granularity: PeriodRangePickerGranularity,
    date: Date,
    side: PeriodRangeSide,
    weekStart: WeekStartSetting,
): string {
    return resolvePeriodBoundary(
        toStaticPeriodGranularity(granularity),
        format(date, platformDateFnsFormat),
        side,
        weekStart,
    );
}

/**
 * The value the picker reports for one side: the day for the "GDC.time.date" granularity, the period literal
 * for the others.
 */
function toRangeEdge(
    granularity: PeriodRangePickerGranularity,
    date: Date,
    side: PeriodRangeSide,
    weekStart: WeekStartSetting,
): string {
    return granularity === "GDC.time.date"
        ? resolveSelectedBoundary(granularity, date, side, weekStart)
        : dateToPeriodLiteral(granularity, date, weekStart);
}

/**
 * Whether the start period comes after the end period. Compares the periods' first days, because a date
 * picked from the grid can fall anywhere in its period, while a typed one is the period's first day.
 */
function isPeriodOrderReversed(
    granularity: PeriodRangePickerGranularity,
    start: Date,
    end: Date,
    weekStart: WeekStartSetting,
): boolean {
    return (
        resolveSelectedBoundary(granularity, start, "start", weekStart) >
        resolveSelectedBoundary(granularity, end, "start", weekStart)
    );
}

/**
 * A grid picker for selecting a Week/Month/Quarter/Year period range. Renders the rc-picker panel matching
 * {@link IPeriodRangePickerProps.granularity} and reports the selected range via `onRangeChange`.
 *
 * @remarks
 * Loaded lazily by `PeriodRangePicker`, which is the public entry point - this module has to stay out of the
 * package's eager module graph, see the note in PeriodRangePicker.tsx. Import it directly only from tests.
 */
export function PeriodRangePickerImpl({
    granularity,
    range: rangeWithTime,
    onRangeChange: onRangeWithTimeChange,
    isMobile,
    weekStart = "Sunday",
    ignoreEnter: ignoreEnterProp,
    withoutApply = false,
    submitForm,
    dateFormat,
    customRangeHint,
    onValidityChange,
    shouldOverlayDatePicker = false,
    isTimeEnabled = false,
    isSecondsEnabled = false,
}: IPeriodRangePickerProps) {
    const ignoreEnter = ignoreEnterProp ?? withoutApply;
    const intl = useIntl();
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const [overlayHost, setOverlayHost] = useState<HTMLDivElement | null>(null);
    const debouncedSubmitForm = useDebounce(submitForm, 0);

    const {
        isTimeMode,
        range,
        onRangeChange,
        times,
        reportedTimes,
        timesRef,
        lastEditedTimeSide,
        noteDateEdit,
        typingTimes,
        invalidTimes,
        hasInvalidTime,
        changeTime,
        commitTime,
        isTimeOrderReversed,
    } = usePeriodRangeTimes({
        granularity,
        range: rangeWithTime,
        onRangeChange: onRangeWithTimeChange,
        isTimeEnabled,
        isSecondsEnabled,
    });

    const idBase = useIdPrefixed("gd-period-range-picker");
    const hintId = `${idBase}-hint`;
    const startErrorId = `${idBase}-start-error`;
    const endErrorId = `${idBase}-end-error`;
    const startTimeErrorId = `${idBase}-start-time-error`;
    const endTimeErrorId = `${idBase}-end-time-error`;
    const startInputId = `${idBase}-start-input`;
    const endInputId = `${idBase}-end-input`;
    const inputIds = useMemo(() => ({ start: startInputId, end: endInputId }), [startInputId, endInputId]);
    const startTimeId = `${idBase}-start-time`;
    const endTimeId = `${idBase}-end-time`;

    const pickerMode = GRANULARITY_TO_PICKER_MODE[granularity];
    // A new `value` makes rc-picker reload both fields from `range`; bumping this forces one while `range`
    // stays the same.
    const [valueReloadCount, setValueReloadCount] = useState(0);
    const value = useMemo(
        () => parseRangeValue({ from: range.from, to: range.to }, granularity, weekStart),
        // oxlint-disable-next-line react-hooks/exhaustive-deps
        [range.from, range.to, granularity, weekStart, valueReloadCount],
    );

    // Enter is handled in a DOM event handler several component layers down (AccessibleFieldInput),
    // and blur fires before the state from the last keystroke has been re-rendered here. Both need
    // the current values, so the two state pieces they read are mirrored into refs.
    const liveValueRef = useRef<[Date | null, Date | null]>(value);
    const fieldRawStateRef = useRef<Record<PeriodRangeSide, IPeriodRangeFieldState>>({
        start: { hasParseError: false, isNonexistentDate: false, isBlank: !range.from },
        end: { hasParseError: false, isNonexistentDate: false, isBlank: !range.to },
    });

    const {
        pickerValue: yearPickerValue,
        anchorYear: yearPageAnchorYear,
        onFocus: handleYearPageFocus,
        onOpen: openYearPage,
        onCalendarChange: followYearPageEdit,
        onPickerValueChange: handleYearPickerValueChange,
    } = useYearPageAnchor(liveValueRef);
    const isYear = granularity === "GDC.time.year";

    // `value` only carries what the parent has actually committed, which lags a field being typed into:
    // rc-picker reports intermediate dates through onCalendarChange long before the round that would
    // commit them. liveValue mirrors those intermediate dates so the date-order check and the Enter
    // commit see what is on screen, and is reset whenever the parent hands down a new range.
    const [liveValue, setLiveValue] = useState<[Date | null, Date | null]>(() => value);
    useEffect(() => {
        liveValueRef.current = value;
        setLiveValue(value);
    }, [value]);

    // Tracks which side was most recently edited, so a date-order error (see isDateOrderError below) can be
    // flagged on just that field - matching the classic DateRangePicker's single-field behavior - rather than
    // both sides at once.
    const [lastEditedSide, setLastEditedSide] = useState<PeriodRangeSide | undefined>(undefined);
    const handleCalendarChange = useCallback(
        (
            dates: [Date | null, Date | null],
            _dateStrings: [string, string],
            info: { range?: PeriodRangeSide },
        ) => {
            liveValueRef.current = dates;
            setLiveValue(dates);
            if (info.range) {
                setLastEditedSide(info.range);
                noteDateEdit(info.range);
                // A picked date reaches the field's text one render after rc-picker moves focus to the other
                // field, so the blur of that move would otherwise still see the field blank.
                if (dates[info.range === "start" ? 0 : 1]) {
                    fieldRawStateRef.current = {
                        ...fieldRawStateRef.current,
                        [info.range]: { hasParseError: false, isNonexistentDate: false, isBlank: false },
                    };
                }
            }
            followYearPageEdit(dates, info);
        },
        [followYearPageEdit, noteDateEdit],
    );

    // Opening the calendar is fully controlled by us, not rc-picker: rc-picker also asks to open on every
    // keystroke that edits the masked input, but we ignore those requests and only open in response to an
    // actual click on the field or an explicit "open" key (see AccessibleFieldInput.tsx's handleKeyDown).
    // Requests to close - Escape, an outside click, or a confirmed selection - are still honored normally.
    const [open, setOpen] = useState(false);
    const handleOpenChange = useCallback((nextOpen: boolean) => {
        if (!nextOpen) {
            setOpen(false);
        }
    }, []);
    const openCalendar = useCallback(() => {
        if (!open) {
            openYearPage();
        }
        setOpen(true);
    }, [open, openYearPage]);

    // Whether a field shows its empty or invalid error. A field is checked only when the user leaves it or
    // presses Enter in it, and the error goes away as soon as its text is valid again.
    const [checkedFields, setCheckedFields] = useState<Record<PeriodRangeSide, boolean>>({
        start: false,
        end: false,
    });

    // Fields typed into since the user last left them or pressed Enter; their errors wait until then.
    const [typingFields, setTypingFields] = useState<Record<PeriodRangeSide, boolean>>({
        start: false,
        end: false,
    });
    const handleFieldTyped = useCallback((side: PeriodRangeSide) => {
        setTypingFields((prev) => (prev[side] ? prev : { ...prev, [side]: true }));
    }, []);

    // Raw facts only each field's own input can observe (see IPeriodRangeFieldState). Unlike `liveValue`,
    // isBlank also catches clearing a field that held a valid value, before it's blurred. Lazily initialized
    // from the incoming range so the very first render/report already agrees.
    const [fieldRawState, setFieldRawState] = useState<Record<PeriodRangeSide, IPeriodRangeFieldState>>(
        () => ({
            start: { hasParseError: false, isNonexistentDate: false, isBlank: !range.from },
            end: { hasParseError: false, isNonexistentDate: false, isBlank: !range.to },
        }),
    );

    const handleFieldStateChange = useCallback((side: PeriodRangeSide, raw: IPeriodRangeFieldState) => {
        fieldRawStateRef.current = { ...fieldRawStateRef.current, [side]: raw };
        setFieldRawState((prev) =>
            prev[side].hasParseError === raw.hasParseError &&
            prev[side].isNonexistentDate === raw.isNonexistentDate &&
            prev[side].isBlank === raw.isBlank
                ? prev
                : { ...prev, [side]: raw },
        );
        if (!raw.hasParseError && !raw.isBlank) {
            setCheckedFields((prev) => (prev[side] ? { ...prev, [side]: false } : prev));
        }
    }, []);

    // Shared by blur and Enter - both commit a single field's typed text the same way: an empty or
    // unparsable field resolves to `undefined`, mirroring the classic picker's DateInput.tsx.
    const resolveSideValue = useCallback(
        (side: PeriodRangeSide): string | undefined => {
            const raw = fieldRawStateRef.current[side];
            const date = liveValueRef.current[side === "start" ? 0 : 1];
            return raw.hasParseError || raw.isBlank || !date
                ? undefined
                : toRangeEdge(granularity, date, side, weekStart);
        },
        [granularity, weekStart],
    );

    const commitField = useCallback(
        (side: PeriodRangeSide) => {
            // Only a field that has an error now is marked checked; a valid one would otherwise show the
            // error of whatever is typed into it next, before the user leaves it again.
            const raw = fieldRawStateRef.current[side];
            const isChecked = raw.hasParseError || raw.isBlank;
            setCheckedFields((prev) => (prev[side] === isChecked ? prev : { ...prev, [side]: isChecked }));
            setTypingFields((prev) => (prev[side] ? { ...prev, [side]: false } : prev));
            if (raw.hasParseError) {
                // Leaving `range` untouched keeps rc-picker's own controlled `value` prop untouched too, so
                // it never resyncs and overwrites the garbled text still sitting in the field - a Date-shaped
                // `value` has no way to carry that text through anyway, only a real parsed date or blank.
                return;
            }
            const rangeKey = side === "start" ? "from" : "to";
            onRangeChange({ ...range, [rangeKey]: resolveSideValue(side) });
        },
        [range, onRangeChange, resolveSideValue],
    );

    // rc-picker's `onChange` fires once per completed round, not per field (see `submitField` in its
    // useRangeValueChange), so tabbing out of the start field would otherwise commit nothing. Blur is
    // the per-field commit point, mirroring the classic DateRangePicker's onDateInputBlur.
    const handleFieldBlur = useCallback(
        (_event: FocusEvent<HTMLElement>, info: { range?: PeriodRangeSide }) => {
            if (info.range) {
                commitField(info.range);
            }
        },
        [commitField],
    );

    // rc-picker keeps a field's date after its text is emptied, so picking that date again is no change and
    // the text stays empty. Committing the emptied field and reloading rc-picker from `range` drops that date.
    const handleFieldCleared = useCallback(
        (side: PeriodRangeSide) => {
            onRangeChange({ ...range, [side === "start" ? "from" : "to"]: undefined });
            setValueReloadCount((count) => count + 1);
        },
        [range, onRangeChange],
    );

    const isDateOrderError = Boolean(
        liveValue[0] &&
        liveValue[1] &&
        isPeriodOrderReversed(granularity, liveValue[0], liveValue[1], weekStart),
    );
    const isTimeOrderError = isTimeOrderReversed(liveValue, times);
    // A time is checked once it is left, as a date is: typing "18" passes through "01".
    const isTimeBeingTyped = typingTimes[lastEditedTimeSide];

    // Plain render-time derivations, not state - the empty and invalid messages are gated on `checkedFields`
    // and sourced from `fieldRawState` (see handleFieldStateChange above) so they agree with the same signals
    // isRangeValid/onValidityChange use, rather than `liveValue`, which only updates once a field has actually
    // participated in a round. `liveValue` is still used below for the date-order check, which only applies to
    // a field currently holding a parsed date. The date-order error is only ever flagged on the side most
    // recently edited (mirroring the classic DateRangePicker's setStartAfterEndDateError), not on both sides
    // at once.
    const fieldErrorKind: Record<PeriodRangeSide, PeriodRangeFieldErrorKind> = {
        start: resolveFieldErrorKind({
            hasParseError: fieldRawState.start.hasParseError,
            isNonexistentDate: fieldRawState.start.isNonexistentDate,
            isEmpty: fieldRawState.start.isBlank,
            isChecked: checkedFields.start,
            isTyping: typingFields.start,
            isDateOrderError: isDateOrderError && lastEditedSide === "start",
        }),
        end: resolveFieldErrorKind({
            hasParseError: fieldRawState.end.hasParseError,
            isNonexistentDate: fieldRawState.end.isNonexistentDate,
            isEmpty: fieldRawState.end.isBlank,
            isChecked: checkedFields.end,
            isTyping: typingFields.end,
            isDateOrderError: isDateOrderError && lastEditedSide === "end",
        }),
    };

    const isRangeValid =
        !fieldRawState.start.hasParseError &&
        !fieldRawState.start.isBlank &&
        !fieldRawState.end.hasParseError &&
        !fieldRawState.end.isBlank &&
        !invalidTimes.start &&
        !invalidTimes.end;

    // A field can only be broken for as long as the component rendering it exists - whatever the caller
    // gates on this signal shouldn't stay blocked forever just because this picker went away.
    useEffect(() => {
        return () => onValidityChange?.(true);
    }, [onValidityChange]);

    // rc-picker's own onChange (handleChange, below) only fires for a confirmed, complete range - never while
    // a field is empty or unparsable - so a caller gating submission on `range` alone stays stale for as long
    // as a field is broken.
    useEffect(() => {
        onValidityChange?.(isRangeValid);
    }, [isRangeValid, onValidityChange]);

    // When no per-workspace dateFormat is set, fall back to the same format the picker itself uses by
    // default, so the hint text always matches what the picker actually expects. Once time granularity is
    // supported, this fallback will need to switch too. Day shows the account's pattern in its display
    // spelling, the other granularities a fixed one.
    const dayFieldFormat = dateFormat ?? DATE_FNS_PICKER_FORMATS.fieldDateFormat;
    const displayFormat: string =
        granularity === "GDC.time.date"
            ? toDisplayDateFormat(dayFieldFormat)
            : GRANULARITY_TO_DISPLAY_FORMAT[granularity];

    // Day is left to the locale, which already carries the account's own date format.
    const fieldFormats =
        granularity === "GDC.time.date" ? undefined : GRANULARITY_TO_FIELD_FORMATS[granularity];

    // Independent of the `locale` useMemo below - also needed for the nonexistent-date check below.
    const weekStartLocaleKey = useMemo(
        () => getWeekStartDateFnsLocale(intl.locale, weekStart),
        [intl.locale, weekStart],
    );

    // Day fields only, as they hold calendar dates; same format and locale the field parses with.
    const checkNonexistentDate = useMemo(
        () =>
            granularity === "GDC.time.date"
                ? (text: string) => isNonexistentDate(text, dayFieldFormat, weekStartLocaleKey)
                : undefined,
        [granularity, dayFieldFormat, weekStartLocaleKey],
    );

    // Day fields already spell out exact days, so a preview would just repeat them, unless their times are in
    // fields of their own. Every other granularity shows a period token that hides which days it covers.
    const showRangePreview = granularity !== "GDC.time.date" || isTimeMode;

    // Derived from `liveValue`, not from the committed `range` prop: after the first calendar cell click the
    // committed range is still the previous one while the field already shows the new period, so a preview
    // sourced from it would contradict the fields on screen. It carries period anchors, hence the same
    // per-side boundary expansion the blur commit does.
    //
    // Undefined when there is no valid range to show, which hides the preview row.
    //
    // `liveValue` only holds the last successfully parsed dates, so a blank or unparsable field leaves stale
    // ones behind. Without the validity guard the preview would contradict the error shown right above it;
    // reversed ends are excluded for the same reason, since that range can never be applied.
    const previewRange = useMemo(() => {
        const [start, end] = liveValue;
        // While the time being typed reverses the range, the preview keeps the times the range was reported with.
        const previewTimes = isTimeOrderError && isTimeBeingTyped ? reportedTimes : times;
        if (
            !isRangeValid ||
            isDateOrderError ||
            isTimeOrderReversed(liveValue, previewTimes) ||
            !start ||
            !end
        ) {
            return undefined;
        }
        // Formatted like the filter button's own title, so it falls back to the same format that does.
        const previewDateFormat = dateFormat ?? DEFAULT_DATE_FORMAT;
        if (isTimeMode) {
            return formatAbsoluteDateRange(
                `${format(start, platformDateFnsFormat)} ${previewTimes.start}`,
                `${format(end, platformDateFnsFormat)} ${previewTimes.end}`,
                previewDateFormat +
                    (isSecondsEnabled ? TIME_FORMAT_WITH_SECONDS_WITH_SEPARATOR : TIME_FORMAT_WITH_SEPARATOR),
            );
        }
        return formatAbsoluteDateRange(
            resolveSelectedBoundary(granularity, start, "start", weekStart),
            resolveSelectedBoundary(granularity, end, "end", weekStart),
            previewDateFormat,
        );
    }, [
        isRangeValid,
        isDateOrderError,
        isTimeOrderError,
        isTimeBeingTyped,
        isTimeOrderReversed,
        liveValue,
        isTimeMode,
        times,
        reportedTimes,
        isSecondsEnabled,
        granularity,
        weekStart,
        dateFormat,
    ]);

    // Announced from its own region rather than from the preview, which changes on every keystroke and would
    // be read over the characters still being typed. Debouncing holds the announcement until typing stops.
    const [, setPreviewAnnouncement, previewAnnouncement] = useDebouncedState<string | null>(
        null,
        PREVIEW_ANNOUNCEMENT_DELAY,
    );

    useEffect(() => {
        setPreviewAnnouncement(
            showRangePreview && previewRange !== undefined
                ? intl.formatMessage({ id: "filters.staticPeriod.rangePreview" }, { range: previewRange })
                : null,
        );
    }, [showRangePreview, previewRange, intl, setPreviewAnnouncement]);

    // Enter applies the whole range immediately unless `ignoreEnter` is set. With `ignoreEnter`, while either side is
    // empty or unparsable, the periods are reversed or a time field holds no time, it applies nothing and commits only
    // its own field, the way blur does.
    // Reads the refs rather than state because it runs from a DOM handler.
    const handleEnterCommit = useCallback(
        (side: PeriodRangeSide) => {
            if (ignoreEnter) {
                commitField(side);
                return;
            }

            const from = resolveSideValue("start");
            const to = resolveSideValue("end");
            const [start, end] = liveValueRef.current;
            const orderKind: PeriodRangeFieldErrorKind =
                start && end && isPeriodOrderReversed(granularity, start, end, weekStart)
                    ? "order"
                    : undefined;
            if (
                from === undefined ||
                to === undefined ||
                isBlockingFieldError(orderKind) ||
                isTimeOrderReversed(liveValueRef.current, timesRef.current) ||
                hasInvalidTime()
            ) {
                commitField(side);
                return;
            }

            onRangeChange({ from, to });
            debouncedSubmitForm();
        },
        [
            ignoreEnter,
            resolveSideValue,
            granularity,
            weekStart,
            isTimeOrderReversed,
            timesRef,
            hasInvalidTime,
            commitField,
            onRangeChange,
            debouncedSubmitForm,
        ],
    );

    // Enter in a time field applies a complete, valid range, as in a date field, unless `ignoreEnter` is set. The
    // field reports its time just before (onCommit). A missing or unparsable date gets its error shown instead.
    const handleTimeEnter = useCallback(() => {
        if (ignoreEnter) {
            return;
        }
        const from = resolveSideValue("start");
        const to = resolveSideValue("end");
        if (from === undefined) {
            commitField("start");
        }
        if (to === undefined) {
            commitField("end");
        }
        const [start, end] = liveValueRef.current;
        if (
            from === undefined ||
            to === undefined ||
            (start && end && isPeriodOrderReversed(granularity, start, end, weekStart)) ||
            isTimeOrderReversed(liveValueRef.current, timesRef.current) ||
            hasInvalidTime()
        ) {
            return;
        }
        onRangeChange({ from, to });
        debouncedSubmitForm();
    }, [
        ignoreEnter,
        resolveSideValue,
        commitField,
        granularity,
        weekStart,
        isTimeOrderReversed,
        timesRef,
        hasInvalidTime,
        onRangeChange,
        debouncedSubmitForm,
    ]);

    // rc-picker resets every value not committed yet when Escape closes the calendar, so a valid typed value is
    // committed first, as blur would. Unparsable text is not committed, as on blur.
    const handleEscapeCommit = useCallback(
        (side: PeriodRangeSide) => {
            const rangeKey = side === "start" ? "from" : "to";
            const sideValue = resolveSideValue(side);
            if (sideValue !== undefined && sideValue !== range[rangeKey]) {
                onRangeChange({ ...range, [rangeKey]: sideValue });
            }
        },
        [range, onRangeChange, resolveSideValue],
    );

    // The time order error is shown on the time edited last once it is left or Enter is pressed in it, unless that
    // side already shows a date error. A date edited after it holds the error back the same way while it is typed.
    const timeErrorSide =
        isTimeOrderError &&
        !isTimeBeingTyped &&
        !typingFields[lastEditedTimeSide] &&
        fieldErrorKind[lastEditedTimeSide] === undefined
            ? lastEditedTimeSide
            : undefined;

    // A time left cleared or half-typed shows its error once it is left, as a date does, unless its row already
    // shows a date error.
    const isStartTimeErrorShown =
        invalidTimes.start && !typingTimes.start && fieldErrorKind.start === undefined;
    const isEndTimeErrorShown = invalidTimes.end && !typingTimes.end && fieldErrorKind.end === undefined;

    const getDateErrorMessage = (side: PeriodRangeSide): string | undefined => {
        const kind = fieldErrorKind[side];
        switch (kind) {
            case undefined:
                return undefined;
            case "order":
                return intl.formatMessage({ id: ORDER_ERROR_MESSAGE_ID });
            case "empty":
                return intl.formatMessage({ id: EMPTY_MESSAGE_IDS[granularity][side] });
            case "nonexistent":
                return intl.formatMessage({ id: NONEXISTENT_DATE_MESSAGE_IDS[side] });
            case "invalid":
                return intl.formatMessage(
                    { id: INVALID_MESSAGE_IDS[granularity][side] },
                    { format: displayFormat },
                );
        }
    };
    const startDateErrorMessage = getDateErrorMessage("start");
    const endDateErrorMessage = getDateErrorMessage("end");

    const getTimeErrorMessage = (side: PeriodRangeSide): string | undefined => {
        if (side === "start" ? isStartTimeErrorShown : isEndTimeErrorShown) {
            return intl.formatMessage(
                side === "start" ? messages.invalidStartTime : messages.invalidEndTime,
                { format: isSecondsEnabled ? "HH:MM:SS" : "HH:MM" },
            );
        }
        if (side !== timeErrorSide) {
            return undefined;
        }
        return intl.formatMessage(
            side === "start" ? messages.startTimeAfterEndTime : messages.endTimeBeforeStartTime,
        );
    };
    const startTimeErrorMessage = getTimeErrorMessage("start");
    const endTimeErrorMessage = getTimeErrorMessage("end");

    const closeCalendar = useCallback(() => setOpen(false), []);

    const renderTimeField = useCallback(
        (side: PeriodRangeSide) => (
            <PeriodTimeField
                id={side === "start" ? startTimeId : endTimeId}
                label={intl.formatMessage(side === "start" ? messages.startTime : messages.endTime)}
                value={times[side]}
                withSeconds={isSecondsEnabled}
                hintId={hintId}
                errorId={side === "start" ? startTimeErrorId : endTimeErrorId}
                errorText={side === "start" ? startTimeErrorMessage : endTimeErrorMessage}
                onFocus={closeCalendar}
                onChange={(time) => changeTime(side, time)}
                onCommit={() => commitTime(side)}
                onEnter={handleTimeEnter}
            />
        ),
        [
            startTimeId,
            endTimeId,
            intl,
            times,
            isSecondsEnabled,
            hintId,
            startTimeErrorId,
            endTimeErrorId,
            startTimeErrorMessage,
            endTimeErrorMessage,
            closeCalendar,
            changeTime,
            commitTime,
            handleTimeEnter,
        ],
    );

    const accessibility = useMemo<IPeriodRangeAccessibility>(
        () => ({
            start: {
                label: intl.formatMessage(GRANULARITY_TO_FIELD_LABELS[granularity].start),
                errorKind: fieldErrorKind.start,
                errorMessage: startDateErrorMessage,
                errorId: startErrorId,
                hintId,
            },
            end: {
                label: intl.formatMessage(GRANULARITY_TO_FIELD_LABELS[granularity].end),
                errorKind: fieldErrorKind.end,
                errorMessage: endDateErrorMessage,
                errorId: endErrorId,
                hintId,
            },
            onFieldStateChange: handleFieldStateChange,
            onFieldTyped: handleFieldTyped,
            isNonexistentDate: checkNonexistentDate,
            onFieldCleared: handleFieldCleared,
            isCalendarOpen: open,
            onRequestOpen: openCalendar,
            onEnterCommit: handleEnterCommit,
            onEscapeCommit: handleEscapeCommit,
            renderTimeField: isTimeMode ? renderTimeField : undefined,
        }),
        [
            intl,
            granularity,
            fieldErrorKind.start,
            fieldErrorKind.end,
            startDateErrorMessage,
            endDateErrorMessage,
            handleFieldStateChange,
            handleFieldTyped,
            checkNonexistentDate,
            handleFieldCleared,
            hintId,
            startErrorId,
            endErrorId,
            open,
            openCalendar,
            handleEnterCommit,
            handleEscapeCommit,
            isTimeMode,
            renderTimeField,
        ],
    );

    // weekStart and dateFormat are workspace settings independent of display language, so Week/Day override the
    // locale's own defaults for them (see weekStartDateFnsLocale.ts); Month/Quarter/Year need no override.
    const locale = useMemo((): PickerLocale => {
        const baseLocale = getPickerLocale(intl.locale as ILocale);
        if (granularity !== "GDC.time.date" && granularity !== "GDC.time.week") {
            return baseLocale;
        }
        return dateFormat && granularity === "GDC.time.date"
            ? { ...baseLocale, locale: weekStartLocaleKey, fieldDateFormat: dateFormat }
            : { ...baseLocale, locale: weekStartLocaleKey };
    }, [intl.locale, granularity, weekStartLocaleKey, dateFormat]);

    const handleChange = useCallback(
        (dates: [Date | null, Date | null] | null) => {
            if (!dates?.[0] || !dates[1]) {
                // A partial range reaches onChange once `allowEmpty` lets it past rc-picker's
                // validateEmptyDateRange. rc-picker then resets both fields to `range`, so a side filled
                // without being left yet (End picked after Start was visited) is committed here, the way
                // blur would. An empty side is left as it is: the blur handler owns clearing a side, and
                // wiping it would discard the value blur had just committed.
                const from = dates?.[0] ? resolveSideValue("start") : undefined;
                const to = dates?.[1] ? resolveSideValue("end") : undefined;
                if ((from !== undefined && from !== range.from) || (to !== undefined && to !== range.to)) {
                    onRangeChange({ from: from ?? range.from, to: to ?? range.to });
                }
                return;
            }
            onRangeChange({
                from: toRangeEdge(granularity, dates[0], "start", weekStart),
                to: toRangeEdge(granularity, dates[1], "end", weekStart),
            });
        },
        [granularity, weekStart, range, onRangeChange, resolveSideValue],
    );

    // The calendar sits inside the picker, where the stylesheet scopes it, unless it has to escape a clipping
    // ancestor - then in the overlay host, which carries the same scope.
    const getPopupContainer = useCallback(
        () => overlayHost ?? wrapperRef.current ?? document.body,
        [overlayHost],
    );

    // The calendar can take focus. Pressing it would blur the field before the picked period reaches it, which
    // commits the field's previous value, and the calendar's own blur would then be reported for the other field.
    const handleMouseDown = useCallback((event: MouseEvent<HTMLDivElement>) => {
        if ((event.target as Element).closest(".rc-picker-dropdown")) {
            event.preventDefault();
        }
    }, []);

    // The format to type, spelled as in the hint. The classic DateInput also shows its format as the
    // placeholder, though as the raw date-fns pattern. A keyboard user cannot pick a period from the
    // calendar, so a "Type or select" placeholder would mislead them.
    const placeholder = displayFormat;

    const rangePicker = (
        <PeriodRangeAccessibilityContext.Provider value={accessibility}>
            <YearPageAnchorContext.Provider value={isYear ? yearPageAnchorYear : undefined}>
                <DateFnsRangePicker
                    picker={pickerMode}
                    id={inputIds}
                    value={value}
                    onChange={handleChange}
                    onCalendarChange={handleCalendarChange}
                    onFocus={handleYearPageFocus}
                    onBlur={handleFieldBlur}
                    open={open}
                    onOpenChange={handleOpenChange}
                    onClick={openCalendar}
                    pickerValue={isYear ? yearPickerValue : undefined}
                    onPickerValueChange={isYear ? handleYearPickerValueChange : undefined}
                    getPopupContainer={getPopupContainer}
                    locale={locale}
                    format={fieldFormats}
                    placeholder={[placeholder, placeholder]}
                    allowClear={false}
                    order={false}
                    allowEmpty={[true, true]}
                    // Without this the picker overwrites a field's text with the
                    // formatted committed value the moment the field goes inactive - so text that
                    // failed to parse vanishes on blur and its "invalid format" error is replaced by
                    // "empty".
                    preserveInvalidOnBlur
                    components={{ input: AccessibleFieldInput, year: YearRangePanel }}
                />
            </YearPageAnchorContext.Provider>
        </PeriodRangeAccessibilityContext.Provider>
    );

    return (
        <div
            className={cx("gd-period-range-picker", "s-period-range-picker", {
                "gd-period-range-picker-mobile": isMobile,
                "gd-period-range-picker--with-time": isTimeMode,
            })}
            ref={wrapperRef}
            onMouseDown={handleMouseDown}
        >
            {rangePicker}
            <div id={hintId} className="gd-period-range-picker__hint">
                {intl.formatMessage(messages.dateFormatLabel, { format: displayFormat })}
                {isTimeMode ? (
                    <div>
                        {intl.formatMessage(
                            isSecondsEnabled ? messages.timeFormatLabelWithSeconds : messages.timeFormatLabel,
                        )}
                    </div>
                ) : null}
                {customRangeHint}
            </div>
            {showRangePreview && previewRange !== undefined ? (
                <div className="gd-period-range-picker__preview s-period-range-picker-preview">
                    {intl.formatMessage({ id: "filters.staticPeriod.rangePreview" }, { range: previewRange })}
                </div>
            ) : null}
            <PreviewAnnouncer message={previewAnnouncement} />
            {shouldOverlayDatePicker ? <CalendarOverlayHost onHostChange={setOverlayHost} /> : null}
        </div>
    );
}
