// (C) 2007-2026 GoodData Corporation

import { type AuthenticationFlow } from "@gooddata/sdk-backend-spi";
import { _isEmpty } from "@gooddata/util";

/**
 * Error codes recognized by the SDK.
 *
 * @public
 */
export const ErrorCodes = {
    BAD_REQUEST: "BAD_REQUEST",
    UNAUTHORIZED: "UNAUTHORIZED",
    GEO_LOCATION_MISSING: "GEO_LOCATION_MISSING",
    GEO_AREA_MISSING: "GEO_AREA_MISSING",
    GEO_MAPBOX_TOKEN_MISSING: "GEO_MAPBOX_TOKEN_MISSING",
    DATA_TOO_LARGE_TO_DISPLAY: "DATA_TOO_LARGE_TO_DISPLAY",
    DATA_TOO_LARGE_TO_COMPUTE: "DATA_TOO_LARGE_TO_COMPUTE",
    HEADERS_TOO_LARGE: "HEADERS_TOO_LARGE",
    NEGATIVE_VALUES: "NEGATIVE_VALUES",
    NO_DATA: "NO_DATA",
    NOT_FOUND: "NOT_FOUND",
    PROTECTED_REPORT: "PROTECTED_REPORT",
    UNKNOWN_ERROR: "UNKNOWN_ERROR",
    CANCELLED: "CANCELLED",
    DYNAMIC_SCRIPT_LOAD_ERROR: "DYNAMIC_SCRIPT_LOAD_ERROR",
    TIMEOUT_ERROR: "TIMEOUT_ERROR",
    VISUALIZATION_CLASS_UNKNOWN: "VISUALIZATION_CLASS_UNKNOWN",
    FORECAST_NOT_RECEIVED: "FORECAST_NOT_RECEIVED",
    CLUSTERING_NOT_RECEIVED: "CLUSTERING_NOT_RECEIVED",
    RESULT_CACHE_MISSING: "RESULT_CACHE_MISSING",
    CONTRACT_EXPIRED: "CONTRACT_EXPIRED",
    PREVIOUS_PERIOD_OPEN_RANGE: "PREVIOUS_PERIOD_OPEN_RANGE",
};

/**
 * @public
 */
export type SdkErrorType = keyof typeof ErrorCodes;

/**
 * Base class for all anticipated GoodData.UI SDK errors.
 *
 * @public
 */
export abstract class GoodDataSdkError extends Error {
    protected constructor(
        public readonly seType: SdkErrorType,
        message?: string,
        public override readonly cause?: any,
    ) {
        /**
         * This is here to keep exception handling in client code initially backward compatible. Previosly
         * GoodDataSdkError had the error code inside the message itself. Keeping it that way.
         *
         * Note: using || instead of ?? so that code falls back to use error type even on empty message
         */
        super(message || seType);

        Object.setPrototypeOf(this, new.target.prototype); // restore prototype chain
    }

    /**
     * Provides description of the problem or one of {@link ErrorCodes}.
     */
    public getMessage(): string {
        return this.message;
    }

    /**
     * Underlying cause of this error (if any).
     */
    public getCause(): any {
        return this.cause;
    }

    /**
     * Error code for this exception.
     *
     * @remarks
     * This can be used to identify exact type of exception.
     */
    public getErrorCode(): string {
        return this.seType;
    }
}

/**
 * This error means that server could not understand the request due to invalid syntax.
 *
 * @public
 */
export class BadRequestSdkError extends GoodDataSdkError {
    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.BAD_REQUEST as SdkErrorType, message, cause);
    }
}

/**
 * This error means that you are not authorized.
 *
 * @public
 */
export class UnauthorizedSdkError extends GoodDataSdkError {
    public authenticationFlow?: AuthenticationFlow;

    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.UNAUTHORIZED as SdkErrorType, message, cause);
    }
}

/**
 * This error means that location bucket is missing
 *
 * @public
 */
export class GeoLocationMissingSdkError extends GoodDataSdkError {
    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.GEO_LOCATION_MISSING as SdkErrorType, message, cause);
    }
}

/**
 * This error means that area bucket is missing
 *
 * @public
 */
export class GeoAreaMissingSdkError extends GoodDataSdkError {
    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.GEO_AREA_MISSING as SdkErrorType, message, cause);
    }
}

/**
 * This error means that mapbox token of GeoChart is missing
 *
 * @public
 */
export class GeoTokenMissingSdkError extends GoodDataSdkError {
    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.GEO_MAPBOX_TOKEN_MISSING as SdkErrorType, message, cause);
    }
}

/**
 * This error means that executed data were too large to be displayed by GoodData.UI.
 *
 * @public
 */
export class DataTooLargeToDisplaySdkError extends GoodDataSdkError {
    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.DATA_TOO_LARGE_TO_DISPLAY as SdkErrorType, message, cause);
    }
}

/**
 * This error means that execution of forecast ended with error.
 *
 * @public
 */
export class ForecastNotReceivedSdkError extends GoodDataSdkError {
    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.FORECAST_NOT_RECEIVED as SdkErrorType, message, cause);
    }
}

/**
 * This error means that execution of forecast ended with error.
 *
 * @public
 */
export class ClusteringNotReceivedSdkError extends GoodDataSdkError {
    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.CLUSTERING_NOT_RECEIVED as SdkErrorType, message, cause);
    }
}

/**
 * This error means that processed request would generate a result too large to be processed
 * by the backend.
 *
 * @public
 */
export class DataTooLargeToComputeSdkError extends GoodDataSdkError {
    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.DATA_TOO_LARGE_TO_COMPUTE as SdkErrorType, message, cause);
    }
}

/**
 * This error means that processed result contains negative values which does not make
 * sense within the given visualization (e.g. pie chart with negative values).
 *
 * @public
 */
export class NegativeValuesSdkError extends GoodDataSdkError {
    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.NEGATIVE_VALUES as SdkErrorType, message, cause);
    }
}

/**
 * This error means that the processed result does not contain any data.
 *
 * @public
 */
export class NoDataSdkError extends GoodDataSdkError {
    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.NO_DATA as SdkErrorType, message, cause);
    }
}

/**
 * This error means that requested entity (e.g. a visualization) was not found on the server.
 *
 * @public
 */
export class NotFoundSdkError extends GoodDataSdkError {
    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.NOT_FOUND as SdkErrorType, message, cause);
    }
}

/**
 * This error means that requested visualization is restricted by access rules.
 * Please contact your administrator.
 *
 * @public
 */
export class ProtectedReportSdkError extends GoodDataSdkError {
    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.PROTECTED_REPORT as SdkErrorType, message, cause);
    }
}

/**
 * This error means that GoodData.UI does not know how to handle such error.
 *
 * @public
 */
export class UnexpectedSdkError extends GoodDataSdkError {
    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.UNKNOWN_ERROR as SdkErrorType, message, cause);
    }
}

/**
 * This error means that request has been cancelled usually after component has been unmounted.
 *
 * @public
 */
export class CancelledSdkError extends GoodDataSdkError {
    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.CANCELLED as SdkErrorType, message, cause);
    }
}

/**
 * This error means that loading of dynamic script/plugin failed.
 *
 * @public
 */
export class DynamicScriptLoadSdkError extends GoodDataSdkError {
    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.DYNAMIC_SCRIPT_LOAD_ERROR as SdkErrorType, message, cause);
    }
}

/**
 * This error means that result cache is missing.
 *
 * @public
 */
export class ResultCacheMissingSdkError extends GoodDataSdkError {
    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.RESULT_CACHE_MISSING as SdkErrorType, message, cause);
    }
}

/**
 * This error means that a metric compared with its previous period is filtered by a date range
 * without a start or an end.
 *
 * @alpha
 */
export class PreviousPeriodOpenRangeSdkError extends GoodDataSdkError {
    constructor(message?: string, cause?: Error) {
        super(ErrorCodes.PREVIOUS_PERIOD_OPEN_RANGE as SdkErrorType, message, cause);
    }
}

/**
 * This error means that the organization's contract or the deployment license has expired.
 *
 * @public
 */
export class ContractExpiredSdkError extends GoodDataSdkError {
    constructor(
        message?: string,
        cause?: Error,
        /**
         * Tier of the expired contract as the backend reported it, for example `TRIAL`.
         */
        public readonly tier?: string,
    ) {
        super(ErrorCodes.CONTRACT_EXPIRED as SdkErrorType, message, cause);
    }
}

//
//
//

/**
 * Typeguard checking whether input is an instance of {@link GoodDataSdkError};
 *
 * @public
 */
export function isGoodDataSdkError(obj: unknown): obj is GoodDataSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType !== undefined;
}

/**
 * Typeguard checking whether input is an instance of {@link BadRequestSdkError};
 *
 * @public
 */
export function isBadRequest(obj: unknown): obj is BadRequestSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "BAD_REQUEST";
}

/**
 * Typeguard checking whether input is an instance of {@link UnauthorizedSdkError};
 *
 * @public
 */
export function isUnauthorized(obj: unknown): obj is UnauthorizedSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "UNAUTHORIZED";
}

/**
 * Typeguard checking whether input is an instance of {@link GeoLocationMissingSdkError};
 *
 * @public
 */
export function isGeoLocationMissing(obj: unknown): obj is GeoLocationMissingSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "GEO_LOCATION_MISSING";
}

/**
 * Typeguard checking whether input is an instance of {@link GeoAreaMissingSdkError};
 *
 * @public
 */
export function isGeoAreaMissing(obj: unknown): obj is GeoAreaMissingSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "GEO_AREA_MISSING";
}

/**
 * Typeguard checking whether input is an instance of {@link GeoTokenMissingSdkError};
 *
 * @public
 */
export function isGeoTokenMissing(obj: unknown): obj is GeoTokenMissingSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "GEO_MAPBOX_TOKEN_MISSING";
}

/**
 * Typeguard checking whether input is an instance of {@link DataTooLargeToDisplaySdkError};
 *
 * @public
 */
export function isDataTooLargeToDisplay(obj: unknown): obj is DataTooLargeToDisplaySdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "DATA_TOO_LARGE_TO_DISPLAY";
}

/**
 * Typeguard checking whether input is an instance of {@link DataTooLargeToComputeSdkError};
 *
 * @public
 */
export function isDataTooLargeToCompute(obj: unknown): obj is DataTooLargeToComputeSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "DATA_TOO_LARGE_TO_COMPUTE";
}

/**
 * Typeguard checking whether input is an instance of {@link ForecastNotReceivedSdkError}
 *
 * @public
 */
export function isForecastNotReceived(obj: unknown): obj is ForecastNotReceivedSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "FORECAST_NOT_RECEIVED";
}

/**
 * Typeguard checking whether input is an instance of {@link ClusteringNotReceivedSdkError}
 *
 * @public
 */
export function isClusteringNotReceived(obj: unknown): obj is ClusteringNotReceivedSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "CLUSTERING_NOT_RECEIVED";
}

/**
 * Typeguard checking whether input is an instance of {@link NegativeValuesSdkError};
 *
 * @public
 */
export function isNegativeValues(obj: unknown): obj is NegativeValuesSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "NEGATIVE_VALUES";
}

/**
 * Typeguard checking whether input is an instance of {@link NoDataSdkError};
 *
 * @public
 */
export function isNoDataSdkError(obj: unknown): obj is NoDataSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "NO_DATA";
}

/**
 * Typeguard checking whether input is an instance of {@link NotFoundSdkError};
 *
 * @public
 */
export function isNotFound(obj: unknown): obj is NotFoundSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "NOT_FOUND";
}

/**
 * Typeguard checking whether input is an instance of {@link ProtectedReportSdkError};
 *
 * @public
 */
export function isProtectedReport(obj: unknown): obj is ProtectedReportSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "PROTECTED_REPORT";
}

/**
 * Typeguard checking whether input is an instance of {@link UnexpectedSdkError};
 *
 * @public
 */
export function isUnknownSdkError(obj: unknown): obj is UnexpectedSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "UNKNOWN_ERROR";
}

/**
 * Typeguard checking whether input is an instance of {@link CancelledSdkError};
 *
 * @public
 */
export function isCancelledSdkError(obj: unknown): obj is CancelledSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "CANCELLED";
}

/**
 * Typeguard checking whether input is an instance of {@link DynamicScriptLoadSdkError};
 *
 * @public
 */
export function isDynamicScriptLoadSdkError(obj: unknown): obj is DynamicScriptLoadSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "DYNAMIC_SCRIPT_LOAD_ERROR";
}

/**
 * Typeguard checking whether input is an instance of {@link ResultCacheMissingSdkError};
 *
 * @public
 */
export function isResultCacheMissingSdkError(obj: unknown): obj is ResultCacheMissingSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "RESULT_CACHE_MISSING";
}

/**
 * Typeguard checking whether input is an instance of {@link ContractExpiredSdkError};
 *
 * @public
 */
export function isContractExpiredSdkError(obj: unknown): obj is ContractExpiredSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "CONTRACT_EXPIRED";
}

/**
 * Typeguard checking whether input is an instance of {@link PreviousPeriodOpenRangeSdkError};
 *
 * @alpha
 */
export function isPreviousPeriodOpenRangeSdkError(obj: unknown): obj is PreviousPeriodOpenRangeSdkError {
    return !_isEmpty(obj) && (obj as GoodDataSdkError).seType === "PREVIOUS_PERIOD_OPEN_RANGE";
}
