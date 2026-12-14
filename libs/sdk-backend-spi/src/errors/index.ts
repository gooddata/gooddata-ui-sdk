// (C) 2019-2026 GoodData Corporation

import {
    type IPublisherDocumentDefinitionV2,
    type IPublisherDocumentTemplateDefinitionV2,
    type IPublisherDocumentV2,
    type IPublisherPageTemplateDefinitionV2,
    type IPublisherPageTemplateV2,
    type IPublisherValidationIssueV2,
    type ObjRef,
    validatePublisherEntityV2,
} from "@gooddata/sdk-model";
import { _isEmpty } from "@gooddata/util";

import { type IDataView } from "../workspace/execution/index.js";

/**
 * Types of errors that can be raised by Analytical Backends.
 *
 * @public
 */
export const AnalyticalBackendErrorTypes = {
    NO_DATA: "ND",
    DATA_TOO_LARGE: "DTL",
    PROTECTED_DATA: "PD",
    UNEXPECTED_HTTP: "UH",
    UNEXPECTED: "UE",
    NOT_SUPPORTED: "NS",
    NOT_IMPLEMENTED: "NI!",
    NOT_AUTHENTICATED: "NAuth",
    LIMIT_REACHED: "LR",
    CONTRACT_EXPIRED: "CE",
    PERMISSION_ESCALATION_REFUSED: "PE",
    TIMEOUT_ERROR: "TE",
    ABORT: "AB",
    PUBLISHER_CONTENT_NOT_SUPPORTED: "PCNS",
    PREVIOUS_PERIOD_OPEN_RANGE: "PPOR",
};

/**
 * Superclass for all exceptions that can occur in Analytical Backend.
 *
 * @public
 */
export abstract class AnalyticalBackendError extends Error {
    protected constructor(
        message: string,
        public readonly abeType: string,
        public override readonly cause?: Error,
    ) {
        super(message);

        Object.setPrototypeOf(this, new.target.prototype);
    }
}

/**
 * This exception MUST be thrown when the backend execution identifies that there is no data to
 * calculate.
 *
 * @public
 */
export class NoDataError extends AnalyticalBackendError {
    /**
     * Empty data view MAY be included by the backend in case execution metadata and data view metadata is present.
     */
    public readonly dataView?: IDataView;

    constructor(message: string, dataView?: IDataView, cause?: Error) {
        super(message, AnalyticalBackendErrorTypes.NO_DATA, cause);

        this.dataView = dataView;
    }
}

/**
 * This exception MUST be thrown when backend execution identifies that there is too much data
 * to process for the execution and refuses to proceed.
 *
 * @public
 */
export class DataTooLargeError extends AnalyticalBackendError {
    constructor(
        message: string,
        cause?: Error,
        /**
         * Additional details of the error.
         *
         * @alpha
         */
        public readonly responseBody?: IDataTooLargeResponseBody | undefined,
    ) {
        super(message, AnalyticalBackendErrorTypes.DATA_TOO_LARGE, cause);
    }
}

/**
 * The body of the error indicating that some of the data involved in the request was too large.
 *
 * @alpha
 */
export interface IDataTooLargeResponseBody {
    /**
     * Additional details about the error in a structured form.
     */
    structuredDetail?: IDataTooLargeResponseBodyStructuredDetail;
}

/**
 * Additional details about the DataTooLarge error in a structured form.
 *
 * @alpha
 */
export interface IDataTooLargeResponseBodyStructuredDetail {
    /**
     * Structured information about which limits were broken.
     */
    limitBreaks?: IDataTooLargeResponseBodyLimitBreak[];
}

/**
 * Information about a particular limit that was broken.
 *
 * @alpha
 * @privateRemarks The generic type of the limitType property is useful when filtering the items per type.
 */
export interface IDataTooLargeResponseBodyLimitBreak<TLimitBreakType extends string = string> {
    /**
     * Type of the limit broken.
     */
    limitType: TLimitBreakType;
    /**
     * The limit value.
     */
    limit: number;
    /**
     * The actual value that broke the limit.
     */
    actualValue: number;
}

/**
 * This error means that during a repeated polling for some resource, we did not
 * reach 200 response within the certain number of attempts/time.
 *
 * @public
 */
export class TimeoutError extends AnalyticalBackendError {
    constructor(message: string, cause?: Error) {
        super(message, AnalyticalBackendErrorTypes.TIMEOUT_ERROR, cause);
    }
}

/**
 * This exception MUST be thrown when backend execution identifies that the data to calculate
 * results for is protected and the caller lacks the sufficient authorization.
 *
 * @public
 */
export class ProtectedDataError extends AnalyticalBackendError {
    constructor(message: string, cause?: Error) {
        super(message, AnalyticalBackendErrorTypes.PROTECTED_DATA, cause);
    }
}

/**
 * This exception MUST be thrown when communication with the backend encounters an unexpected
 * response status code and it cannot handle or categorize it to a known, domain-specific error.
 *
 * @public
 */
export class UnexpectedResponseError extends AnalyticalBackendError {
    public readonly httpStatus: number;
    public readonly responseBody: unknown;
    public readonly traceId: string | undefined;

    constructor(message: string, httpStatus: number, responseBody: unknown, traceId?: string, cause?: Error) {
        super(message, AnalyticalBackendErrorTypes.UNEXPECTED_HTTP, cause);

        this.httpStatus = httpStatus;
        this.responseBody = responseBody;
        this.traceId = traceId;
    }
}

/**
 * This exception MUST be thrown when the unexpected happens. This is a last-resort error type that SHOULD
 * be used if the erroneous state cannot be categorized in a better way.
 *
 * @public
 */
export class UnexpectedError extends AnalyticalBackendError {
    constructor(message: string, cause?: Error) {
        super(message, AnalyticalBackendErrorTypes.UNEXPECTED, cause);
    }
}

/**
 * This exception is thrown when client code asks Analytical Backend to exercise an unsupported feature.
 *
 * @public
 */
export class NotSupported extends AnalyticalBackendError {
    constructor(message: string) {
        super(message, AnalyticalBackendErrorTypes.NOT_SUPPORTED);
    }
}

/**
 * This exception is thrown when client code asks Analytical Backend to exercise a feature that is not
 * implemented yet.
 * @public
 */
export class NotImplemented extends AnalyticalBackendError {
    constructor(message: string) {
        super(message, AnalyticalBackendErrorTypes.NOT_IMPLEMENTED);
    }
}

/**
 * This exception is thrown when the request is canceled.
 *
 * @public
 */
export class AbortError extends AnalyticalBackendError {
    constructor(message: string) {
        super(message, AnalyticalBackendErrorTypes.ABORT);
    }
}

/**
 * Implementation of different backends MAY indicate through this structure where to redirect the browser
 * in order to start authentication flow.
 *
 * @remarks
 * The `returnRedirectParam` is the name of the query parameter that the application should set when redirecting.
 * The value of the query parameter is the return URL where the browser should return after successful authentication.
 *
 * @public
 */
export type AuthenticationFlow = {
    loginUrl: string;
    returnRedirectParam: string;
};

/**
 * More detailed reason of the NotAuthenticated error.
 *
 * @remarks
 * - invalid_credentials - the provided credentials were invalid
 * - credentials_expired - the credentials' validity expired
 *
 * @public
 */
export type NotAuthenticatedReason = "invalid_credentials" | "credentials_expired";

/**
 * This exception is thrown when client code triggers an operation which requires authentication but the client
 * code did not provide credentials or the credentials are invalid.
 *
 * @public
 */
export class NotAuthenticated extends AnalyticalBackendError {
    public authenticationFlow?: AuthenticationFlow;
    /**
     * More detailed reason of the NotAuthenticated error. See {@link NotAuthenticatedReason} for more information.
     *
     * @remarks
     * MAY be undefined if the particular backend implementation does not provide this value.
     */
    public reason?: NotAuthenticatedReason;

    constructor(message: string, cause?: Error, reason?: NotAuthenticatedReason) {
        super(message, AnalyticalBackendErrorTypes.NOT_AUTHENTICATED, cause);
        this.reason = reason;
    }
}

/**
 * This exception is thrown when the limit of objects that can be created on backend is reached, for example
 * if no more workspaces can be created because of the plan limits.
 *
 * @public
 */
export class LimitReached extends AnalyticalBackendError {
    constructor(message: string, cause?: Error) {
        super(message, AnalyticalBackendErrorTypes.LIMIT_REACHED, cause);
    }
}

/**
 * What made a stored Publisher entity unreadable.
 *
 * @alpha
 */
export interface IPublisherContentNotSupportedDetails {
    /**
     * Absent for a new entity rejected before its first save.
     */
    ref?: ObjRef;
    title?: string;
    /**
     * As stored, so an unknown version can be told apart from broken content.
     */
    version: string;
    issues: IPublisherValidationIssueV2[];
}

/**
 * This exception is thrown when a Publisher document, document template or page template fails the
 * content validation, on load or before save, or has a version the frontend does not read.
 *
 * @alpha
 */
export class PublisherContentNotSupportedError extends AnalyticalBackendError {
    public readonly details: IPublisherContentNotSupportedDetails;

    constructor(message: string, details: IPublisherContentNotSupportedDetails, cause?: Error) {
        super(message, AnalyticalBackendErrorTypes.PUBLISHER_CONTENT_NOT_SUPPORTED, cause);

        this.details = details;
    }
}

/**
 * This exception is thrown when a contract has expired, for example if a plan's trial period has ended
 *
 * @public
 */
export class ContractExpired extends AnalyticalBackendError {
    constructor(message: string, cause?: Error) {
        super(message, AnalyticalBackendErrorTypes.CONTRACT_EXPIRED, cause);
    }
}

/**
 * This exception is thrown when a permission change is refused because it would grant a
 * level the caller does not hold themselves. The backend is the authority on what may be
 * granted, so a client can offer the change and report this refusal instead of predicting it.
 *
 * @alpha
 */
export class PermissionEscalationRefused extends AnalyticalBackendError {
    constructor(message: string, cause?: Error) {
        super(message, AnalyticalBackendErrorTypes.PERMISSION_ESCALATION_REFUSED, cause);
    }
}

/**
 * This exception is thrown when a metric compared with its previous period is filtered by a date range
 * without a start or an end. The previous period takes its length from the range, so it cannot be computed.
 *
 * @alpha
 */
export class PreviousPeriodOpenRangeError extends AnalyticalBackendError {
    constructor(
        message: string,
        cause?: Error,
        /**
         * Body of the backend response.
         */
        public readonly responseBody?: unknown,
        /**
         * Trace ID of the backend request.
         */
        public readonly traceId?: string,
    ) {
        super(message, AnalyticalBackendErrorTypes.PREVIOUS_PERIOD_OPEN_RANGE, cause);
    }
}

/**
 * Error converter
 *
 * @public
 */
export type ErrorConverter = (e: Error) => AnalyticalBackendError;

/**
 * Type guard checking whether input is an instance of {@link AnalyticalBackendError}
 *
 * @public
 */
export function isAnalyticalBackendError(obj: unknown): obj is AnalyticalBackendError {
    return !_isEmpty(obj) && (obj as AnalyticalBackendError).abeType !== undefined;
}

/**
 * Type guard checking whether input is an instance of {@link NoDataError}
 *
 * @public
 */
export function isNoDataError(obj: unknown): obj is NoDataError {
    return isAnalyticalBackendError(obj) && obj.abeType === AnalyticalBackendErrorTypes.NO_DATA;
}

/**
 * Type guard checking whether input is an instance of {@link DataTooLargeError}
 *
 * @public
 */
export function isDataTooLargeError(obj: unknown): obj is DataTooLargeError {
    return isAnalyticalBackendError(obj) && obj.abeType === AnalyticalBackendErrorTypes.DATA_TOO_LARGE;
}

/**
 * Type guard checking whether input is an instance of {@link TimeoutError}
 *
 * @public
 */
export function isTimeoutError(obj: unknown): obj is TimeoutError {
    return isAnalyticalBackendError(obj) && obj.abeType === AnalyticalBackendErrorTypes.TIMEOUT_ERROR;
}

/**
 * Type guard checking whether input is an instance of {@link ProtectedDataError}
 *
 * @public
 */
export function isProtectedDataError(obj: unknown): obj is ProtectedDataError {
    return isAnalyticalBackendError(obj) && obj.abeType === AnalyticalBackendErrorTypes.PROTECTED_DATA;
}

/**
 * Type guard checking whether input is an instance of {@link UnexpectedResponseError}
 *
 * @public
 */
export function isUnexpectedResponseError(obj: unknown): obj is UnexpectedResponseError {
    return isAnalyticalBackendError(obj) && obj.abeType === AnalyticalBackendErrorTypes.UNEXPECTED_HTTP;
}

/**
 * Type guard checking whether input is an instance of {@link UnexpectedResponseError}
 *
 * @public
 */
export function isUnexpectedError(obj: unknown): obj is UnexpectedError {
    return isAnalyticalBackendError(obj) && obj.abeType === AnalyticalBackendErrorTypes.UNEXPECTED;
}

/**
 * Type guard checking whether input is an instance of {@link NotSupported}
 *
 * @public
 */
export function isNotSupported(obj: unknown): obj is NotSupported {
    return isAnalyticalBackendError(obj) && obj.abeType === AnalyticalBackendErrorTypes.NOT_SUPPORTED;
}

/**
 * Type guard checking whether input is an instance of {@link NotImplemented}
 *
 * @public
 */
export function isNotImplemented(obj: unknown): obj is NotImplemented {
    return isAnalyticalBackendError(obj) && obj.abeType === AnalyticalBackendErrorTypes.NOT_IMPLEMENTED;
}

/**
 * Type guard checking whether input is an instance of {@link NotAuthenticated}
 *
 * @public
 */
export function isNotAuthenticated(obj: unknown): obj is NotAuthenticated {
    return isAnalyticalBackendError(obj) && obj.abeType === AnalyticalBackendErrorTypes.NOT_AUTHENTICATED;
}

/**
 * Type guard checking whether input is an instance of {@link LimitReached}
 *
 * @public
 */
export function isLimitReached(obj: unknown): obj is LimitReached {
    return isAnalyticalBackendError(obj) && obj.abeType === AnalyticalBackendErrorTypes.LIMIT_REACHED;
}

/**
 * Type guard checking whether input is an instance of {@link ContractExpired}
 *
 * @public
 */
export function isContractExpired(obj: unknown): obj is ContractExpired {
    return isAnalyticalBackendError(obj) && obj.abeType === AnalyticalBackendErrorTypes.CONTRACT_EXPIRED;
}

/**
 * Type guard checking whether input is an instance of {@link PermissionEscalationRefused}
 *
 * @alpha
 */
export function isPermissionEscalationRefused(obj: unknown): obj is PermissionEscalationRefused {
    return (
        isAnalyticalBackendError(obj) &&
        obj.abeType === AnalyticalBackendErrorTypes.PERMISSION_ESCALATION_REFUSED
    );
}

/**
 * Type guard checking whether input is an instance of {@link PreviousPeriodOpenRangeError}
 *
 * @alpha
 */
export function isPreviousPeriodOpenRangeError(obj: unknown): obj is PreviousPeriodOpenRangeError {
    return (
        isAnalyticalBackendError(obj) &&
        obj.abeType === AnalyticalBackendErrorTypes.PREVIOUS_PERIOD_OPEN_RANGE
    );
}

/**
 * Type guard checking whether input is an instance of {@link AbortError}
 *
 * @public
 */
export function isAbortError(obj: unknown): obj is AbortError {
    return isAnalyticalBackendError(obj) && obj.abeType === AnalyticalBackendErrorTypes.ABORT;
}

/**
 * Type guard checking whether input is an instance of {@link PublisherContentNotSupportedError}
 *
 * @alpha
 */
export function isPublisherContentNotSupportedError(obj: unknown): obj is PublisherContentNotSupportedError {
    return (
        isAnalyticalBackendError(obj) &&
        obj.abeType === AnalyticalBackendErrorTypes.PUBLISHER_CONTENT_NOT_SUPPORTED
    );
}

type PublisherEntityDefinitionV2 =
    | IPublisherDocumentDefinitionV2
    | IPublisherDocumentTemplateDefinitionV2
    | IPublisherPageTemplateDefinitionV2;

const publisherEntityKinds: Record<PublisherEntityDefinitionV2["type"], string> = {
    document: "document",
    documentTemplate: "document template",
    pageTemplate: "page template",
};

// What a loaded entity carries beside its definition: isDefault on a default page template, which the
// reserved-id rule would reject saving, and the references a document's user may not read.
function savedShape(entity: PublisherEntityDefinitionV2): PublisherEntityDefinitionV2 {
    const {
        isDefault: _isDefault,
        unavailable: _unavailable,
        ...saved
    } = entity as PublisherEntityDefinitionV2 &
        Partial<Pick<IPublisherPageTemplateV2, "isDefault"> & Pick<IPublisherDocumentV2, "unavailable">>;
    return saved;
}

/**
 * Throws {@link PublisherContentNotSupportedError} when a Publisher document, document template or page
 * template fails the content validation and must not be saved. A save under a `default.` id always fails.
 *
 * @alpha
 */
export function assertPublisherEntitySupportedV2(
    entity:
        | IPublisherDocumentDefinitionV2
        | IPublisherDocumentTemplateDefinitionV2
        | IPublisherPageTemplateDefinitionV2,
): void {
    const issues = validatePublisherEntityV2(savedShape(entity));
    if (issues.length === 0) {
        return;
    }
    const kind = publisherEntityKinds[entity.type];
    const subject = entity.title ? `The ${kind} "${entity.title}"` : `The ${kind}`;
    throw new PublisherContentNotSupportedError(`${subject} could not be saved: it fails the validation.`, {
        ref: entity.ref,
        title: entity.title,
        version: entity.version,
        issues,
    });
}
