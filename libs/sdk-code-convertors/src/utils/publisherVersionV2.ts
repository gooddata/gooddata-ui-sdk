// (C) 2026 GoodData Corporation

import { type IPublisherValidationIssueV2, type PublisherContentVersionV2 } from "@gooddata/sdk-model";

import { describeValue } from "./describeValue.js";
import { CoreErrorCode, type IErrorContext, newError, updateErrorContext } from "./errors.js";

/**
 * The version of the in-memory model and of the as-code YAML.
 *
 * @internal
 */
export const publisherContentVersionV2: PublisherContentVersionV2 = "2";

/**
 * The version of the content format the backend stores.
 *
 * @alpha
 */
export type PublisherStoredVersion = "3";

/** @internal */
export const publisherStoredVersions: readonly PublisherStoredVersion[] = ["3"];

/**
 * The versions a declarative entity is read from: the stored version, or the model's own version,
 * whose content is already in the model's shape.
 *
 * @internal
 */
export const publisherDeclarativeVersions: readonly string[] = [
    publisherContentVersionV2,
    ...publisherStoredVersions,
];

/**
 * Whether the value is the version of the content format the backend stores.
 *
 * @alpha
 */
export function isPublisherStoredVersion(value: unknown): value is PublisherStoredVersion {
    return publisherStoredVersions.some((version) => version === value);
}

function expectedVersions(versions: readonly string[]): string {
    return versions.map((version) => JSON.stringify(version)).join(" or ");
}

/** @internal */
export function unsupportedPublisherVersionIssue(
    version: unknown,
    expected: readonly string[],
): IPublisherValidationIssueV2 {
    if (version === undefined) {
        return { path: "version", message: 'Missing required key "version".' };
    }
    return {
        path: "version",
        message: `Expected ${expectedVersions(expected)}, got ${describeValue(version)}.`,
    };
}

function assertVersion(
    version: unknown,
    expected: readonly string[],
    errorContext: IErrorContext | undefined,
): void {
    if (expected.some((supported) => supported === version)) {
        return;
    }
    const context = updateErrorContext(errorContext, { path: ["version"] });
    if (version === undefined) {
        throw newError(CoreErrorCode.MissingRequiredKey, ["version"], context);
    }
    throw newError(
        CoreErrorCode.UnsupportedContentVersion,
        [expectedVersions(expected), describeValue(version)],
        context,
    );
}

/** @internal */
export function assertPublisherContentVersionV2(
    { version }: { version?: unknown },
    errorContext: IErrorContext | undefined,
): void {
    assertVersion(version, [publisherContentVersionV2], errorContext);
}

/** @internal */
export function assertPublisherDeclarativeVersion(
    { version }: { version?: unknown },
    errorContext: IErrorContext | undefined,
): void {
    assertVersion(version, publisherDeclarativeVersions, errorContext);
}
