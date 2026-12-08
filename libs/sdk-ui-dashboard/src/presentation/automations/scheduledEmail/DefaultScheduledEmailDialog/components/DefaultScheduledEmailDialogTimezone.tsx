// (C) 2026 GoodData Corporation

import { type ReactElement, useId } from "react";

import { FormattedMessage, useIntl } from "react-intl";

import { TimezoneSelect, getCurrentTimeByTimezoneId, getTimezoneDisplayLabel } from "@gooddata/sdk-ui-kit";

import { type IScheduledEmailDialogTimezoneProps } from "../../types.js";

/**
 * The "Time zone" section of the scheduled-email dialog's General tab. Unlike the
 * dashboard-settings timezone picker, the dropdown offers no browser-detected option — the
 * schedule runs without a browser. Dashboard schedules offer a Default option (the backend
 * derives the persisted dashboard/settings timezone at run time); widget schedules always show
 * a concrete timezone.
 *
 * Default render of that section; its props are the slot contract
 * ({@link IScheduledEmailDialogTimezoneProps}). Props-driven — reads no scheduled-email dialog state. The default dialog
 * and {@link ScheduledEmailDialogTimezone} render it with {@link useScheduledEmailDialogTimezoneProps};
 * a `slots.Timezone` slot receives it as `Default`.
 *
 * @beta
 */
export function DefaultScheduledEmailDialogTimezone({
    isWidget,
    selection,
    defaultResolvedTimezone,
    onTimezoneChange,
}: IScheduledEmailDialogTimezoneProps): ReactElement {
    const intl = useIntl();

    const selectId = useId();
    const labelId = useId();
    const currentTimeId = useId();
    const usageNoteId = useId();

    const isDefaultSelected = selection.id === undefined;
    const currentTimezoneId = selection.id ?? defaultResolvedTimezone;
    const currentTime = currentTimezoneId ? getCurrentTimeByTimezoneId(currentTimezoneId) : "";

    // "Now: 14:45" preview of the current time in the effective selection; the Default option
    // additionally prints out the concrete timezone it resolves to right now.
    const currentTimeCaption = currentTime
        ? isDefaultSelected
            ? intl.formatMessage(
                  { id: "dialogs.automation.timezone.defaultNow" },
                  { timezone: getTimezoneDisplayLabel(currentTimezoneId!), time: currentTime },
              )
            : intl.formatMessage({ id: "dialogs.automation.timezone.now" }, { time: currentTime })
        : null;

    // the current-time caption and the usage note describe the trigger for assistive tech
    const describedBy = [currentTimeCaption ? currentTimeId : undefined, usageNoteId]
        .filter(Boolean)
        .join(" ");

    return (
        <div className="gd-input-component gd-schedule-timezone-field s-gd-schedule-timezone">
            <label id={labelId} htmlFor={selectId} className="gd-label">
                <FormattedMessage id="dialogs.schedule.email.timezone" />
            </label>
            <div className="gd-schedule-timezone-field__content">
                <div className="gd-schedule-timezone-field__row">
                    <TimezoneSelect
                        value={selection.id}
                        onChange={onTimezoneChange}
                        id={selectId}
                        showTooltip
                        specialItems={
                            isWidget
                                ? []
                                : [
                                      {
                                          id: undefined,
                                          label: intl.formatMessage({
                                              id: "dialogs.automation.timezone.default",
                                          }),
                                          tooltip: intl.formatMessage({
                                              id: "dialogs.automation.timezone.default.tooltip",
                                          }),
                                      },
                                  ]
                        }
                        searchPlaceholder={intl.formatMessage({
                            id: "dialogs.automation.timezone.select.searchPlaceholder",
                        })}
                        accessibilityConfig={{ ariaLabelledBy: labelId, ariaDescribedBy: describedBy }}
                        noMatchLabel={intl.formatMessage({
                            id: "dialogs.automation.timezone.select.noMatch",
                        })}
                    />
                    {currentTimeCaption ? (
                        <div
                            id={currentTimeId}
                            className="gd-schedule-timezone-field__current-time s-gd-schedule-timezone-current-time"
                        >
                            {currentTimeCaption}
                        </div>
                    ) : null}
                </div>
                <div
                    id={usageNoteId}
                    className="gd-schedule-timezone-field__message s-gd-schedule-timezone-note"
                >
                    <FormattedMessage id="dialogs.automation.timezone.usage" />
                </div>
            </div>
        </div>
    );
}
