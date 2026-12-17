// (C) 2026 GoodData Corporation

import { type FocusEvent, type RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
    type IPeriodRangeFieldState,
    type PeriodRangeFieldErrorKind,
    type PeriodRangeSide,
    resolveFieldErrorKind,
} from "./periodRangePickerAccessibility.js";
import {
    type WeekStartSetting,
    isPeriodOrderReversed,
    parseRangeValue,
    toRangeEdge,
} from "./periodRangeValue.js";
import { type IPeriodRange, type PeriodRangePickerGranularity } from "./types.js";

interface IUsePeriodRangeFieldsParams {
    granularity: PeriodRangePickerGranularity;
    weekStart: WeekStartSetting;
    /** The days of the range, without their times. */
    range: IPeriodRange;
    onRangeChange: (range: IPeriodRange) => void;
    onValidityChange?: (isValid: boolean) => void;
    /** Time fields left cleared or half-typed, which make the range invalid. */
    invalidTimes: Record<PeriodRangeSide, boolean>;
    /** Invoked when the user edits the date of a side. */
    onSideEdited: (side: PeriodRangeSide) => void;
}

export interface IPeriodRangeFields {
    /** The dates rc-picker shows in the fields. */
    value: [Date | null, Date | null];
    /** Whether a field is being reloaded blank, before it gets the picked period. */
    isFieldReloading: boolean;
    /** The dates on screen, including those not committed yet. */
    liveValue: [Date | null, Date | null];
    /** The dates on screen for the handlers of the fields, which can run before the last change is rendered. */
    liveValueRef: RefObject<[Date | null, Date | null]>;
    /** The period in the field of a side, or null when the field is empty or unparsable. */
    getFieldDate: (side: PeriodRangeSide) => Date | null;
    /** The value the field of a side commits, or undefined when the field is empty or unparsable. */
    resolveSideValue: (side: PeriodRangeSide) => string | undefined;
    handleCalendarChange: (dates: [Date | null, Date | null], info: { range?: PeriodRangeSide }) => void;
    handleFieldStateChange: (side: PeriodRangeSide, raw: IPeriodRangeFieldState) => void;
    handleFieldTyped: (side: PeriodRangeSide) => void;
    /** Commits the text of a field and shows its error, as leaving the field does. */
    commitField: (side: PeriodRangeSide) => void;
    handleFieldBlur: (event: FocusEvent<HTMLElement>, info: { range?: PeriodRangeSide }) => void;
    handleFieldCleared: (side: PeriodRangeSide) => void;
    /** Puts a period picked from the calendar into the field and reloads the field with it. */
    pickFieldDate: (side: PeriodRangeSide, date: Date) => void;
    /** Fields typed into since the user last left them or pressed Enter in them. */
    typingFields: Record<PeriodRangeSide, boolean>;
    fieldErrorKind: Record<PeriodRangeSide, PeriodRangeFieldErrorKind>;
    /** Whether the start period comes after the end period on screen. */
    isDateOrderError: boolean;
    /** Whether both fields hold a parsable period and no time field is left without a time. */
    isRangeValid: boolean;
}

/**
 * Keeps the state of the period range picker's date fields: what they show, what is typed into them and the
 * errors they show.
 */
export function usePeriodRangeFields({
    granularity,
    weekStart,
    range,
    onRangeChange,
    onValidityChange,
    invalidTimes,
    onSideEdited,
}: IUsePeriodRangeFieldsParams): IPeriodRangeFields {
    // A new `value` makes rc-picker reload both fields from `range`; bumping this forces one while `range`
    // stays the same.
    const [valueReloadCount, setValueReloadCount] = useState(0);
    // rc-picker rewrites a field's text only when its formatted value changes, and keeps the last date it
    // parsed while the text does not parse. A period picked with the keyboard over such text is therefore
    // reloaded in two renders, the field first blank and then with the period.
    const [reloadBlankSide, setReloadBlankSide] = useState<PeriodRangeSide | null>(null);
    const value = useMemo((): [Date | null, Date | null] => {
        const [start, end] = parseRangeValue({ from: range.from, to: range.to }, granularity, weekStart);
        return [reloadBlankSide === "start" ? null : start, reloadBlankSide === "end" ? null : end];
        // oxlint-disable-next-line react-hooks/exhaustive-deps
    }, [range.from, range.to, granularity, weekStart, valueReloadCount, reloadBlankSide]);
    useEffect(() => {
        if (reloadBlankSide) {
            setReloadBlankSide(null);
        }
    }, [reloadBlankSide]);

    // Enter is handled in a DOM event handler several component layers down (AccessibleFieldInput),
    // and blur fires before the state from the last keystroke has been re-rendered here. Both need
    // the current values, so the two state pieces they read are mirrored into refs.
    const liveValueRef = useRef<[Date | null, Date | null]>(value);
    const fieldRawStateRef = useRef<Record<PeriodRangeSide, IPeriodRangeFieldState>>({
        start: { hasParseError: false, isNonexistentDate: false, isBlank: !range.from },
        end: { hasParseError: false, isNonexistentDate: false, isBlank: !range.to },
    });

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
        (dates: [Date | null, Date | null], info: { range?: PeriodRangeSide }) => {
            liveValueRef.current = dates;
            setLiveValue(dates);
            if (info.range) {
                setLastEditedSide(info.range);
                onSideEdited(info.range);
                // A picked date reaches the field's text one render after rc-picker moves focus to the other
                // field, so the blur of that move would otherwise still see the field blank.
                if (dates[info.range === "start" ? 0 : 1]) {
                    fieldRawStateRef.current = {
                        ...fieldRawStateRef.current,
                        [info.range]: { hasParseError: false, isNonexistentDate: false, isBlank: false },
                    };
                }
            }
        },
        [onSideEdited],
    );

    // An empty or unparsable field has no period, even though rc-picker still holds the last one it parsed.
    const getFieldDate = useCallback((side: PeriodRangeSide): Date | null => {
        const raw = fieldRawStateRef.current[side];
        return raw.hasParseError || raw.isBlank ? null : liveValueRef.current[side === "start" ? 0 : 1];
    }, []);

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

    const pickFieldDate = useCallback(
        (side: PeriodRangeSide, date: Date) => {
            const index = side === "start" ? 0 : 1;
            const wasUnparsable = fieldRawStateRef.current[side].hasParseError;
            const nextLiveValue: [Date | null, Date | null] = [...liveValueRef.current];
            nextLiveValue[index] = date;
            liveValueRef.current = nextLiveValue;
            fieldRawStateRef.current = {
                ...fieldRawStateRef.current,
                [side]: { hasParseError: false, isNonexistentDate: false, isBlank: false },
            };
            setCheckedFields((prev) => (prev[side] ? { ...prev, [side]: false } : prev));
            setTypingFields((prev) => (prev[side] ? { ...prev, [side]: false } : prev));
            setLastEditedSide(side);
            onSideEdited(side);
            onRangeChange({
                ...range,
                [side === "start" ? "from" : "to"]: toRangeEdge(granularity, date, side, weekStart),
            });
            setValueReloadCount((count) => count + 1);
            if (wasUnparsable) {
                setReloadBlankSide(side);
            }
        },
        [onSideEdited, onRangeChange, range, granularity, weekStart],
    );

    const isDateOrderError = Boolean(
        liveValue[0] &&
        liveValue[1] &&
        isPeriodOrderReversed(granularity, liveValue[0], liveValue[1], weekStart),
    );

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

    // rc-picker's own onChange only fires for a confirmed, complete range - never while a field is empty or
    // unparsable - so a caller gating submission on `range` alone stays stale for as long as a field is broken.
    useEffect(() => {
        onValidityChange?.(isRangeValid);
    }, [isRangeValid, onValidityChange]);

    return {
        value,
        isFieldReloading: reloadBlankSide !== null,
        liveValue,
        liveValueRef,
        getFieldDate,
        resolveSideValue,
        handleCalendarChange,
        handleFieldStateChange,
        handleFieldTyped,
        commitField,
        handleFieldBlur,
        handleFieldCleared,
        pickFieldDate,
        typingFields,
        fieldErrorKind,
        isDateOrderError,
        isRangeValid,
    };
}
