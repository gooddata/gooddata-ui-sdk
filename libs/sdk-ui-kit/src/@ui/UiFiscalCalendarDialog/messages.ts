// (C) 2026 GoodData Corporation

import { type MessageDescriptor, defineMessages } from "react-intl";

import { type DeclarativeDateGranularity } from "@gooddata/sdk-model";

export const fiscalCalendarDialogMessages = defineMessages({
    untitledName: { id: "fiscalCalendarDialog.untitledName" },
    nameLabel: { id: "fiscalCalendarDialog.nameLabel" },
    calendarId: { id: "fiscalCalendarDialog.calendarId" },
    granularitiesTitle: { id: "fiscalCalendarDialog.granularities.title" },
    granularitiesHelpLabel: { id: "fiscalCalendarDialog.granularities.helpLabel" },
    granularitiesHelp: { id: "fiscalCalendarDialog.granularities.help" },
    prefixLabel: { id: "fiscalCalendarDialog.granularities.prefixLabel" },
    mappingTitle: { id: "fiscalCalendarDialog.mapping.title" },
    mappingAdd: { id: "fiscalCalendarDialog.mapping.add" },
    mappingGroupLabel: { id: "fiscalCalendarDialog.mapping.groupLabel" },
    mappingRemove: { id: "fiscalCalendarDialog.mapping.remove" },
    dataSource: { id: "fiscalCalendarDialog.mapping.dataSource" },
    dataSourcePlaceholder: { id: "fiscalCalendarDialog.mapping.dataSource.placeholder" },
    schema: { id: "fiscalCalendarDialog.mapping.schema" },
    schemaRequired: { id: "fiscalCalendarDialog.mapping.schema.required" },
    schemaInvalid: { id: "fiscalCalendarDialog.mapping.schema.invalid" },
    table: { id: "fiscalCalendarDialog.mapping.table" },
    tableRequired: { id: "fiscalCalendarDialog.mapping.table.required" },
    helpLink: { id: "fiscalCalendarDialog.helpLink" },
    create: { id: "fiscalCalendarDialog.create" },
    saveChanges: { id: "fiscalCalendarDialog.saveChanges" },
});

export const fiscalCalendarGroupMessages = defineMessages({
    year: { id: "fiscalCalendarDialog.group.year" },
    semester: { id: "fiscalCalendarDialog.group.semester" },
    quarter: { id: "fiscalCalendarDialog.group.quarter" },
    period: { id: "fiscalCalendarDialog.group.period" },
    week: { id: "fiscalCalendarDialog.group.week" },
    day: { id: "fiscalCalendarDialog.group.day" },
});

const granularityMessages = defineMessages({
    FISCAL_YEAR: { id: "fiscalCalendarDialog.granularity.year" },
    FISCAL_SEMESTER: { id: "fiscalCalendarDialog.granularity.semester" },
    FISCAL_SEMESTER_OF_FISCAL_YEAR: { id: "fiscalCalendarDialog.granularity.semesterOfYear" },
    FISCAL_QUARTER: { id: "fiscalCalendarDialog.granularity.quarter" },
    FISCAL_QUARTER_OF_FISCAL_SEMESTER: { id: "fiscalCalendarDialog.granularity.quarterOfSemester" },
    FISCAL_QUARTER_OF_FISCAL_YEAR: { id: "fiscalCalendarDialog.granularity.quarterOfYear" },
    FISCAL_MONTH: { id: "fiscalCalendarDialog.granularity.period" },
    FISCAL_MONTH_OF_FISCAL_QUARTER: { id: "fiscalCalendarDialog.granularity.periodOfQuarter" },
    FISCAL_MONTH_OF_FISCAL_SEMESTER: { id: "fiscalCalendarDialog.granularity.periodOfSemester" },
    FISCAL_MONTH_OF_FISCAL_YEAR: { id: "fiscalCalendarDialog.granularity.periodOfYear" },
    FISCAL_WEEK: { id: "fiscalCalendarDialog.granularity.week" },
    FISCAL_WEEK_OF_FISCAL_MONTH: { id: "fiscalCalendarDialog.granularity.weekOfPeriod" },
    FISCAL_WEEK_OF_FISCAL_QUARTER: { id: "fiscalCalendarDialog.granularity.weekOfQuarter" },
    FISCAL_WEEK_OF_FISCAL_SEMESTER: { id: "fiscalCalendarDialog.granularity.weekOfSemester" },
    FISCAL_WEEK_OF_FISCAL_YEAR: { id: "fiscalCalendarDialog.granularity.weekOfYear" },
    FISCAL_DAY_OF_FISCAL_WEEK: { id: "fiscalCalendarDialog.granularity.dayOfWeek" },
    FISCAL_DAY_OF_FISCAL_MONTH: { id: "fiscalCalendarDialog.granularity.dayOfPeriod" },
    FISCAL_DAY_OF_FISCAL_QUARTER: { id: "fiscalCalendarDialog.granularity.dayOfQuarter" },
    FISCAL_DAY_OF_FISCAL_SEMESTER: { id: "fiscalCalendarDialog.granularity.dayOfSemester" },
    FISCAL_DAY_OF_FISCAL_YEAR: { id: "fiscalCalendarDialog.granularity.dayOfYear" },
});

/**
 * Message of the title of a granularity row.
 */
export function getFiscalCalendarGranularityMessage(
    granularity: DeclarativeDateGranularity,
): MessageDescriptor {
    return (granularityMessages as Record<string, MessageDescriptor>)[granularity];
}
