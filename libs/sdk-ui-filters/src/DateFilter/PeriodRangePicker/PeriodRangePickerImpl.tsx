// (C) 2026 GoodData Corporation

import { type MouseEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";

import cx from "classnames";
import { defineMessages, useIntl } from "react-intl";

import { UiIcon, useIdPrefixed } from "@gooddata/sdk-ui-kit";

import { AccessibleFieldInput } from "./AccessibleFieldInput.js";
import { CalendarOverlayHost } from "./CalendarOverlayHost.js";
import { DateFnsRangePicker } from "./dateFnsRangePicker.js";
import { PanelTabStopRemover } from "./PanelTabStopRemover.js";
import { GRANULARITY_TO_PICKER_MODE } from "./periodFieldFormats.js";
import { PeriodGridActiveCellContext, PeriodPickerModeContext } from "./PeriodGrid.js";
import { getPeriodCellId, isSamePeriod } from "./periodGridNavigation.js";
import { DayPeriodPanel, MonthPeriodPanel, QuarterPeriodPanel } from "./PeriodPanels.js";
import {
    GRANULARITY_TO_FIELD_LABELS,
    type IPeriodRangeAccessibility,
    PeriodRangeAccessibilityContext,
    type PeriodRangeSide,
    getDateErrorMessage,
    getTimeErrorMessage,
} from "./periodRangePickerAccessibility.js";
import { PeriodTimeField } from "./PeriodTimeField.js";
import { PreviewAnnouncer } from "./PreviewAnnouncer.js";
import { type IPeriodRangePickerProps } from "./types.js";
import { usePeriodFieldFormats } from "./usePeriodFieldFormats.js";
import { usePeriodGridNavigation } from "./usePeriodGridNavigation.js";
import { usePeriodRangeCommit } from "./usePeriodRangeCommit.js";
import { usePeriodRangeFields } from "./usePeriodRangeFields.js";
import { usePeriodRangePreview } from "./usePeriodRangePreview.js";
import { usePeriodRangeTimes } from "./usePeriodRangeTimes.js";
import { YearPageAnchorContext, YearRangePanel, useYearPageAnchor } from "./YearRangePanel.js";

const PANEL_COMPONENTS = {
    input: AccessibleFieldInput,
    date: DayPeriodPanel,
    month: MonthPeriodPanel,
    quarter: QuarterPeriodPanel,
    year: YearRangePanel,
};

// The month and quarter views move only with rc-picker's "super" buttons, so they get the same chevrons.
// The days view hides its "super" buttons in PeriodRangePicker.scss.
const PREV_ICON = <UiIcon type="navigateLeft" size={18} color="currentColor" layout="block" />;
const NEXT_ICON = <UiIcon type="navigateRight" size={18} color="currentColor" layout="block" />;

const messages = defineMessages({
    dateFormatLabel: { id: "filters.staticPeriod.dateFormatLabel" },
    timeFormatLabel: { id: "filters.staticPeriod.timeFormatLabel" },
    timeFormatLabelWithSeconds: { id: "filters.staticPeriod.timeFormatLabelWithSeconds" },
    startTime: { id: "filters.staticPeriod.timeFrom" },
    endTime: { id: "filters.staticPeriod.timeTo" },
});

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

    const rangeTimes = usePeriodRangeTimes({
        granularity,
        range: rangeWithTime,
        onRangeChange: onRangeWithTimeChange,
        isTimeEnabled,
        isSecondsEnabled,
    });
    const {
        isTimeMode,
        range,
        onRangeChange,
        times,
        reportedTimes,
        lastEditedTimeSide,
        noteDateEdit,
        typingTimes,
        invalidTimes,
        changeTime,
        commitTime,
        isTimeOrderReversed,
    } = rangeTimes;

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
    const fields = usePeriodRangeFields({
        granularity,
        weekStart,
        range,
        onRangeChange,
        onValidityChange,
        invalidTimes,
        onSideEdited: noteDateEdit,
    });
    const {
        value,
        isFieldReloading,
        liveValue,
        getFieldDate,
        handleCalendarChange: handleFieldsCalendarChange,
        handleFieldStateChange,
        handleFieldTyped,
        handleFieldBlur,
        handleFieldCleared,
        pickFieldDate,
        typingFields,
        fieldErrorKind,
        isDateOrderError,
        isRangeValid,
    } = fields;

    const {
        pickerValue: yearPickerValue,
        anchorYear: yearPageAnchorYear,
        anchorRef: yearPageAnchorRef,
        showDate: showYearPage,
        onCalendarChange: followYearPageEdit,
        onPickerValueChange: handleYearPickerValueChange,
    } = useYearPageAnchor();
    const isYear = granularity === "GDC.time.year";

    const handleCalendarChange = useCallback(
        (
            dates: [Date | null, Date | null],
            _dateStrings: [string, string],
            info: { range?: PeriodRangeSide },
        ) => {
            handleFieldsCalendarChange(dates, info);
            followYearPageEdit(dates, info);
        },
        [handleFieldsCalendarChange, followYearPageEdit],
    );

    const {
        open,
        gridType,
        panelsId,
        cellIdPrefix,
        isNavigationPanel,
        gridActiveCell,
        pickerValues,
        activeCellContext,
        openCalendar,
        closeCalendar,
        handleOpenChange,
        handleFieldFocus,
        handlePickerValueChange,
        handlePanelChange,
        handleActivateGrid,
        moveActiveCell,
        deactivateGrid,
        takeActiveCell,
    } = usePeriodGridNavigation({
        pickerMode,
        isYear,
        value,
        weekStart,
        idBase,
        wrapperRef,
        getFieldDate,
        yearPageAnchorRef,
        showYearPage,
        handleYearPickerValueChange,
    });

    const isTimeOrderError = isTimeOrderReversed(liveValue, times);
    // A time is checked once it is left, as a date is: typing "18" passes through "01".
    const isTimeBeingTyped = typingTimes[lastEditedTimeSide];

    const { displayFormat, fieldFormats, locale, checkNonexistentDate } = usePeriodFieldFormats({
        granularity,
        dateFormat,
        weekStart,
    });

    const { previewText, previewAnnouncement } = usePeriodRangePreview({
        granularity,
        weekStart,
        dateFormat,
        isTimeMode,
        isSecondsEnabled,
        liveValue,
        isRangeValid,
        isDateOrderError,
        isTimeOrderError,
        isTimeBeingTyped,
        isTimeOrderReversed,
        times,
        reportedTimes,
    });

    const { handleEnterCommit, handleTimeEnter, handleEscapeCommit, handleChange } = usePeriodRangeCommit({
        granularity,
        weekStart,
        ignoreEnter,
        submitForm,
        fields,
        rangeTimes,
    });

    // The time order error is shown on the time edited last once it is left or Enter is pressed in it, unless that
    // side already shows a date error. A date edited after it holds the error back the same way while it is typed.
    const timeErrorSide =
        isTimeOrderError &&
        !isTimeBeingTyped &&
        !typingFields[lastEditedTimeSide] &&
        fieldErrorKind[lastEditedTimeSide] === undefined
            ? lastEditedTimeSide
            : undefined;

    // Closes only after rc-picker has taken in a value set in the same render, as closing reports the values
    // it holds. The parent has to pass the new range back in that render.
    const [isCloseRequested, setCloseRequested] = useState(false);
    useEffect(() => {
        if (isFieldReloading) {
            return;
        }
        if (isCloseRequested) {
            setCloseRequested(false);
            closeCalendar();
        }
    }, [isFieldReloading, isCloseRequested, closeCalendar]);

    // Enter on the active cell picks its period into the field without applying. On the field's own period it
    // goes on as Enter without an active cell.
    const selectActiveCell = useCallback(
        (side: PeriodRangeSide): boolean => {
            const date = takeActiveCell(side);
            if (!date || !gridType) {
                return false;
            }
            const fieldDate = getFieldDate(side);
            if (fieldDate && isSamePeriod(gridType, date, fieldDate)) {
                return false;
            }

            pickFieldDate(side, date);
            setCloseRequested(true);
            return true;
        },
        [gridType, takeActiveCell, getFieldDate, pickFieldDate],
    );

    const renderPanels = useCallback(
        (panels: ReactNode) => <PanelTabStopRemover id={panelsId}>{panels}</PanelTabStopRemover>,
        [panelsId],
    );

    // A time left cleared or half-typed shows its error once it is left, as a date does, unless its row already
    // shows a date error.
    const timeErrorMessage = (side: PeriodRangeSide) =>
        getTimeErrorMessage(intl, {
            side,
            isInvalidTimeShown:
                invalidTimes[side] && !typingTimes[side] && fieldErrorKind[side] === undefined,
            hasTimeOrderError: timeErrorSide === side,
            isSecondsEnabled,
        });
    const startTimeErrorMessage = timeErrorMessage("start");
    const endTimeErrorMessage = timeErrorMessage("end");

    const dateErrorMessage = (side: PeriodRangeSide) =>
        getDateErrorMessage(intl, { side, kind: fieldErrorKind[side], granularity, displayFormat });
    const startDateErrorMessage = dateErrorMessage("start");
    const endDateErrorMessage = dateErrorMessage("end");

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
            isGridNavigable: gridType !== undefined,
            isNavigationPanel,
            activeCell:
                gridActiveCell && gridType
                    ? {
                          side: gridActiveCell.side,
                          id: getPeriodCellId(cellIdPrefix, gridType, gridActiveCell.date),
                      }
                    : undefined,
            panelsId,
            onActivateGrid: handleActivateGrid,
            onMoveActiveCell: moveActiveCell,
            onSelectActiveCell: selectActiveCell,
            onDeactivateGrid: deactivateGrid,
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
            gridType,
            isNavigationPanel,
            gridActiveCell,
            cellIdPrefix,
            panelsId,
            handleActivateGrid,
            moveActiveCell,
            selectActiveCell,
            deactivateGrid,
        ],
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
    // placeholder, though as the raw date-fns pattern.
    const placeholder = displayFormat;

    const rangePicker = (
        <PeriodRangeAccessibilityContext.Provider value={accessibility}>
            <YearPageAnchorContext.Provider value={isYear ? yearPageAnchorYear : undefined}>
                <PeriodPickerModeContext.Provider value={pickerMode}>
                    <PeriodGridActiveCellContext.Provider value={activeCellContext}>
                        <DateFnsRangePicker
                            picker={pickerMode}
                            id={inputIds}
                            value={value}
                            onChange={handleChange}
                            onCalendarChange={handleCalendarChange}
                            onFocus={handleFieldFocus}
                            onBlur={handleFieldBlur}
                            open={open}
                            onOpenChange={handleOpenChange}
                            onClick={openCalendar}
                            pickerValue={isYear ? yearPickerValue : gridType ? pickerValues : undefined}
                            onPickerValueChange={gridType ? handlePickerValueChange : undefined}
                            onPanelChange={handlePanelChange}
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
                            components={PANEL_COMPONENTS}
                            panelRender={renderPanels}
                            prevIcon={PREV_ICON}
                            nextIcon={NEXT_ICON}
                            superPrevIcon={PREV_ICON}
                            superNextIcon={NEXT_ICON}
                        />
                    </PeriodGridActiveCellContext.Provider>
                </PeriodPickerModeContext.Provider>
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
            {previewText === undefined ? null : (
                <div className="gd-period-range-picker__preview s-period-range-picker-preview">
                    {previewText}
                </div>
            )}
            <PreviewAnnouncer message={previewAnnouncement} />
            {shouldOverlayDatePicker ? <CalendarOverlayHost onHostChange={setOverlayHost} /> : null}
        </div>
    );
}
