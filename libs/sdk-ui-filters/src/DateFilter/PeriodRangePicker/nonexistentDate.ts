// (C) 2026 GoodData Corporation

import { parseStrict } from "./dateFnsRangePicker.js";

/**
 * Whether `text` has the shape of a date in `pattern` but names a day that is not on the calendar, such as
 * 2/29/2026 for "M/d/y", as opposed to text in the wrong format.
 *
 * @remarks
 * Parses like the field does (`parseStrict`), as typed and with every nonzero digit replaced by 1. That
 * always spells a real day (1/11/1011), so when only that second parse succeeds, the shape is right and the
 * numbers are not. Zeros are kept, so a padded "02/28/2026" still fails an unpadded pattern as a format
 * mistake rather than passing as "01/11/1011".
 */
export function isNonexistentDate(text: string, pattern: string, locale: string): boolean {
    return (
        parseStrict(text, pattern, locale) === null &&
        parseStrict(text.replace(/[1-9]/g, "1"), pattern, locale) !== null
    );
}
