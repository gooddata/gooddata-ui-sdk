// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { idRef, newAbsoluteDateFilter, newRelativeDateFilter } from "@gooddata/sdk-model";

import { convertFilters } from "./FilterConverter.js";

const closed = idRef("closed", "dataSet");

describe("convertFilters with date filters that say how they treat empty date values", () => {
    it.each(["include", "exclude", "only"] as const)(
        "keeps '%s' of absolute and relative filters",
        (mode) => {
            const absolute = newAbsoluteDateFilter(closed, "2011-04-01", "2011-09-30", {
                emptyValueHandling: mode,
            });
            const relative = newRelativeDateFilter(
                closed,
                "GDC.time.month",
                0,
                0,
                undefined,
                undefined,
                mode,
            );

            const [convertedAbsolute, convertedRelative] = convertFilters([absolute, relative]);

            expect(convertedAbsolute).toMatchObject({ absoluteDateFilter: { emptyValueHandling: mode } });
            expect(convertedRelative).toMatchObject({ relativeDateFilter: { emptyValueHandling: mode } });
        },
    );

    it("leaves the property out when the filters do not say", () => {
        const [absolute, relative] = convertFilters([
            newAbsoluteDateFilter(closed, "2011-04-01", "2011-09-30"),
            newRelativeDateFilter(closed, "GDC.time.month", 0, 0),
        ]);

        expect(absolute).not.toHaveProperty("absoluteDateFilter.emptyValueHandling");
        expect(relative).not.toHaveProperty("relativeDateFilter.emptyValueHandling");
    });
});
