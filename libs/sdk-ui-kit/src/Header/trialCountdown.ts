// (C) 2026 GoodData Corporation

import { differenceInCalendarDays, differenceInMonths, parseISO, startOfDay } from "date-fns";

export type TrialCountdown =
    | { unit: "lastDay" }
    | { unit: "days"; count: number }
    | { unit: "months"; count: number };

const DAYS_IN_COUNTDOWN_MONTH = 30;
const MAX_COUNTDOWN_DAYS = 91;

// The expiration date is the last day on which the user can use the service.
export function getTrialCountdown(expiredDate: string, now: Date): TrialCountdown | undefined {
    // parseISO reads a date without a time as local midnight. The Date constructor reads it as UTC.
    const lastDay = parseISO(expiredDate);
    const daysLeft = differenceInCalendarDays(lastDay, now) + 1;
    if (daysLeft === 1) {
        return { unit: "lastDay" };
    }
    if (daysLeft > 1 && daysLeft < DAYS_IN_COUNTDOWN_MONTH) {
        return { unit: "days", count: daysLeft };
    }
    if (daysLeft === DAYS_IN_COUNTDOWN_MONTH) {
        return { unit: "months", count: 1 };
    }
    if (daysLeft > DAYS_IN_COUNTDOWN_MONTH && daysLeft <= MAX_COUNTDOWN_DAYS) {
        return { unit: "months", count: differenceInMonths(lastDay, startOfDay(now)) + 1 };
    }
    return undefined;
}
