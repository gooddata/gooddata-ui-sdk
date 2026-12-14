// (C) 2007-2026 GoodData Corporation

// @vitest-environment node

import { createIntl } from "react-intl";
import { describe, expect, it } from "vitest";

import {
    AbortError,
    ContractExpired,
    DataTooLargeError,
    NoDataError,
    NotAuthenticated,
    PreviousPeriodOpenRangeError,
    ProtectedDataError,
    UnexpectedResponseError,
} from "@gooddata/sdk-backend-spi";

import { DEFAULT_MESSAGES } from "../localization/messagesMap.js";

import { convertError, newErrorMapping } from "./errorHandling.js";
import {
    CancelledSdkError,
    type ContractExpiredSdkError,
    ErrorCodes,
    UnexpectedSdkError,
    isContractExpiredSdkError,
    isPreviousPeriodOpenRangeSdkError,
} from "./GoodDataSdkError.js";

describe("convertErrors", () => {
    const Scenarios: Array<[string, any, string]> = [
        ["unexpected 400 response", new UnexpectedResponseError("test", 400, {}), ErrorCodes.BAD_REQUEST],
        ["unexpected 404 response", new UnexpectedResponseError("test", 404, {}), ErrorCodes.NOT_FOUND],
        ["unexpected 501", new UnexpectedResponseError("test", 501, {}), ErrorCodes.UNKNOWN_ERROR],
        ["no data", new NoDataError("no data"), ErrorCodes.NO_DATA],
        [
            "data too large",
            new DataTooLargeError("data view too large"),
            ErrorCodes.DATA_TOO_LARGE_TO_COMPUTE,
        ],
        ["protected data", new ProtectedDataError("access denied"), ErrorCodes.PROTECTED_REPORT],
        [
            "previous period over an open date range",
            new PreviousPeriodOpenRangeError("open range"),
            ErrorCodes.PREVIOUS_PERIOD_OPEN_RANGE,
        ],
        ["unauthenticated", new NotAuthenticated("access denied"), ErrorCodes.UNAUTHORIZED],
        ["contract expired", new ContractExpired("TRIAL"), ErrorCodes.CONTRACT_EXPIRED],
        ["abort", new AbortError("canceled"), ErrorCodes.CANCELLED],
        ["bogus object", {}, ErrorCodes.UNKNOWN_ERROR],
        ["bogus string", "fun times", ErrorCodes.UNKNOWN_ERROR],
    ];

    it.each(Scenarios)("should convert %s", (_desc, input, output) => {
        expect(convertError(input).message).toBe(output);
    });

    it("moves the contract tier off the message and onto the error", () => {
        const converted = convertError(new ContractExpired("TRIAL"));

        expect(isContractExpiredSdkError(converted)).toBe(true);
        expect((converted as ContractExpiredSdkError).tier).toBe("TRIAL");
    });

    it("converts a previous period over an open date range to PreviousPeriodOpenRangeSdkError", () => {
        expect(
            isPreviousPeriodOpenRangeSdkError(convertError(new PreviousPeriodOpenRangeError("open range"))),
        ).toBe(true);
    });

    it("does not take another bad request for a previous period over an open date range", () => {
        expect(
            isPreviousPeriodOpenRangeSdkError(convertError(new UnexpectedResponseError("test", 400, {}))),
        ).toBe(false);
    });

    it("converts abort to CancelledSdkError", () => {
        expect(convertError(new AbortError("canceled"))).toBeInstanceOf(CancelledSdkError);
    });

    it("leaves GoodDataSdkError as is", () => {
        const error = new UnexpectedSdkError("test");

        expect(convertError(error)).toBe(error);
    });
});

describe("newErrorMapping", () => {
    it("describes protected data without displaying the internal error code", () => {
        const intl = createIntl({ locale: "en-US", messages: DEFAULT_MESSAGES["en-US"] });
        const error = convertError(new ProtectedDataError("access denied"));

        expect(newErrorMapping(intl)[error.getMessage()]).toEqual({
            icon: "gd-icon-lock",
            message: "You don't have access",
            description: "Contact your administrator to request access.",
        });
    });

    it("explains that the previous period needs a date range with a start and an end", () => {
        const intl = createIntl({ locale: "en-US", messages: DEFAULT_MESSAGES["en-US"] });
        const error = convertError(new PreviousPeriodOpenRangeError("open range"));

        expect(newErrorMapping(intl)[error.getMessage()]).toEqual({
            icon: "gd-icon-filter",
            message: "Comparison with the previous period isn't available",
            description: "It needs a date range with a start and an end.",
        });
    });
});
