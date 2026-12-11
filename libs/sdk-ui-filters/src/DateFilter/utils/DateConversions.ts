// (C) 2019-2026 GoodData Corporation

import moment from "moment";

import { platformDateFormat, platformDateTimeFormatWithSeconds } from "../constants/Platform.js";

export const convertDateToPlatformDateString = (
    date: Date | undefined | null,
    dateFormat = platformDateFormat,
): string | undefined | null => {
    if (date instanceof Date && isNaN(date.getTime())) {
        return undefined;
    }
    if (date instanceof Date) {
        return moment(date).local().format(dateFormat);
    }
    return date;
};

/**
 * Splits a platform date string, "YYYY-MM-DD" with an optional " HH:mm" or " HH:mm:ss", into its day and its time.
 */
export const splitPlatformDateTime = (platformDate: string): { date: string; time?: string } => {
    const [date, time] = platformDate.split(" ");
    return time === undefined ? { date } : { date, time };
};

/**
 * Whether a platform date string carries a time.
 */
export const hasPlatformTime = (platformDate: string | undefined): boolean =>
    !!platformDate && splitPlatformDateTime(platformDate).time !== undefined;

/**
 * A time of day as "HH:mm", or "HH:mm:ss" with seconds, whether it came with seconds or not. Undefined when it is
 * not a time of day.
 */
export const normalizePlatformTime = (time: string | undefined, withSeconds: boolean): string | undefined => {
    const parts = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(time ?? "");
    if (!parts) {
        return undefined;
    }
    const [hours, minutes, seconds = 0] = parts
        .slice(1)
        .map((part) => (part === undefined ? 0 : Number(part)));
    if (hours > 23 || minutes > 59 || seconds > 59) {
        return undefined;
    }
    const pad = (value: number) => String(value).padStart(2, "0");
    return withSeconds ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(hours)}:${pad(minutes)}`;
};

export const convertPlatformDateStringToDate = (
    platformDate: string | Date | undefined | null,
): Date | undefined | null => {
    if (!(typeof platformDate === "string")) {
        return platformDate;
    }

    /**
     * Create date object with correct day from string
     * Example: "2019-11-28" with local time zone is GTM-0600
     *   local time is "2019-11-27T18:00:00 GTM-0600"
     *   after converting the local time will be "2019-11-28T00:00:00 GTM-0600"
     *
     * Example: "2019-11-28" with local time zone is GTM+0600
     *   local time is "2019-11-28T06:00:00 GTM+0600"
     *   after converting the local time will be "2019-11-28T00:00:00 GTM+0600"
     */

    // unfortunately moment does not correctly export date via toDate method (always uses system time)
    // therefore it needs to be created via standard Date object to satisfy unit tests
    // parse with the seconds-aware format; it is a superset that also parses minute- and date-only strings
    return new Date(moment(platformDate, platformDateTimeFormatWithSeconds).format());
};
