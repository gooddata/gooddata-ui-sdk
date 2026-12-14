// (C) 2023-2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    ContractExpired,
    UnexpectedResponseError,
    isPermissionEscalationRefused,
    isPreviousPeriodOpenRangeError,
    isProtectedDataError,
} from "@gooddata/sdk-backend-spi";

import { convertApiError } from "./errorHandling.js";

function forbiddenError(data: Record<string, unknown>) {
    return {
        message: "Forbidden",
        name: "API Error",
        response: {
            status: 403,
            data,
        },
    };
}

function badRequestError(data: Record<string, unknown>) {
    return {
        message: "Bad Request",
        name: "API Error",
        response: {
            status: 400,
            data,
        },
    };
}

describe("errorHandling", () => {
    describe("convertApiError", () => {
        // Captured verbatim from staging (dev-latest, 18 Aug 2026): a caller holding SHARE
        // on an object tried to grant EDIT. The classifier matches this response's `detail`,
        // so keep this payload as recorded — if a Tiger release changes the wording, this
        // test is what shows it, and the refusal would otherwise fall back to the generic
        // error in the UI. Replace with the error code once the API reports one.
        const REFUSED_OVER_GRANT_RESPONSE = {
            status: 400,
            detail: "Request modifies permissions with higher level than the current user's: [EDIT]",
            title: "Bad Request",
            type: "about:blank",
        };

        it("converts a refused over-grant into PermissionEscalationRefused", () => {
            const error = convertApiError({
                message: "Bad Request",
                name: "API Error",
                response: {
                    status: 400,
                    headers: {},
                    data: REFUSED_OVER_GRANT_RESPONSE,
                },
            } as Parameters<typeof convertApiError>[0]);

            expect(isPermissionEscalationRefused(error)).toBe(true);
        });

        it("leaves another 400 as an UnexpectedResponseError", () => {
            const error = convertApiError({
                message: "Bad Request",
                name: "API Error",
                response: {
                    status: 400,
                    headers: {},
                    data: { status: 400, detail: "Something else entirely" },
                },
            } as Parameters<typeof convertApiError>[0]);

            expect(isPermissionEscalationRefused(error)).toBe(false);
            expect(error instanceof UnexpectedResponseError).toBeTruthy();
        });

        it("converts a previous period over an open date range into PreviousPeriodOpenRangeError", () => {
            const data = {
                type: "about:blank",
                title: "Bad Request",
                status: 400,
                detail: "An open-ended range in AbsoluteGranularityDateFilter cannot be used for period-over-period (PoP) measure",
                errorCode: "OPEN_ENDED_RANGE_IN_POP_MEASURE",
                traceId: "trace-1",
            };
            const apiError = {
                ...badRequestError(data),
                isAxiosError: true,
                response: { status: 400, data, headers: { "x-gdc-trace-id": "trace-1" } },
            };

            const error = convertApiError(apiError);

            expect(isPreviousPeriodOpenRangeError(error)).toBe(true);
            expect(error).toMatchObject({ responseBody: data, traceId: "trace-1" });
        });

        it("leaves the open date range 400 without the error code as an UnexpectedResponseError", () => {
            const error = convertApiError(
                badRequestError({
                    status: 400,
                    detail: "An open-ended range in AbsoluteGranularityDateFilter cannot be used for period-over-period (PoP) measure",
                }),
            );

            expect(isPreviousPeriodOpenRangeError(error)).toBe(false);
            expect(error instanceof UnexpectedResponseError).toBeTruthy();
        });

        it("convert to UnexpectedResponseError correctly", () => {
            const traceId = "adi_MSLFlr0ipb_74FAYdvoR1";
            const status = 500;
            const data = {
                traceId,
                message: "Internal server error",
                status: 500,
                detail: "Contact your administrator for more information",
            };

            const apiError = {
                message: "Internal server error",
                name: "API Error",
                response: {
                    status,
                    headers: {
                        "x-gdc-trace-id": traceId,
                        "x-gdc-token": "token_MSLFlr0ipb_74FAYdvoR1",
                    },
                    data,
                },
            };
            const error = convertApiError(apiError);

            expect(error instanceof UnexpectedResponseError).toBeTruthy();
            const unexpectedResponseError = error as UnexpectedResponseError;

            expect(unexpectedResponseError.httpStatus).toBe(500);
            expect(unexpectedResponseError.traceId).toEqual(traceId);
            expect(unexpectedResponseError.responseBody).toEqual(data);
        });

        it("converts a legacy contract-expired detail to ContractExpired without a reason field", () => {
            const apiError = forbiddenError({ detail: "Contract expired.", tier: "growth" });

            const error = convertApiError(apiError);

            expect(error instanceof ContractExpired).toBeTruthy();
            expect(error.message).toBe("growth");
        });

        it("converts reason=contract_expired to ContractExpired even with a non-matching detail", () => {
            const apiError = forbiddenError({
                detail: "The deployment contract cannot be used.",
                reason: "contract_expired",
                tier: "growth",
            });

            const error = convertApiError(apiError);

            expect(error instanceof ContractExpired).toBeTruthy();
            expect(error.message).toBe("growth");
        });

        it("converts reason=license_expired to ContractExpired even without a matching detail", () => {
            const apiError = forbiddenError({
                detail: "The license for this deployment has expired.",
                reason: "license_expired",
            });

            const error = convertApiError(apiError);

            expect(error instanceof ContractExpired).toBeTruthy();
            expect(error.message).toBe("unspecified");
        });

        // Captured verbatim from staging (dev-latest, 5 Oct 2026): an execution of a readable label
        // of an attribute the caller may not read. The classifier matches the `detail`; replace it
        // with the error code once the API reports one.
        it("converts a restricted-data 403 into ProtectedDataError", () => {
            const apiError = forbiddenError({
                type: "about:blank",
                title: "Forbidden",
                status: 403,
                detail: "Some of the data referenced by the request is restricted. Please contact your workspace administrator.",
            });

            expect(isProtectedDataError(convertApiError(apiError))).toBe(true);
        });

        it("leaves an unrecognized deny reason as UnexpectedResponseError", () => {
            const apiError = forbiddenError({
                detail: "No valid contract was found for this organization.",
                reason: "contract_missing",
            });

            const error = convertApiError(apiError);

            expect(error instanceof UnexpectedResponseError).toBeTruthy();
        });
    });
});
