// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { PreviousPeriodOpenRangeSdkError } from "@gooddata/sdk-ui";

import { isDataError, isNonExportableError } from "./errorPredicates.js";

describe("errorPredicates", () => {
    it("treats a previous period over an open date range as a data error that cannot be exported", () => {
        const error = new PreviousPeriodOpenRangeSdkError();

        expect(isNonExportableError(error)).toBe(true);
        expect(isDataError(error)).toBe(true);
    });
});
