// (C) 2026 GoodData Corporation

import {
    type IPublisherValidationIssueV2,
    type IdentifierRef,
    type PublisherContentVersionV2,
} from "@gooddata/sdk-model";

import { CoreErrorCode, type IErrorContext, newError } from "./utils/errors.js";
import { mapObjectsDeep } from "./utils/mapObjectsDeep.js";
import { isModelRef } from "./utils/publisherRefs.js";
import {
    type PublisherStoredVersion,
    assertPublisherDeclarativeVersion,
    isPublisherStoredVersion,
    publisherContentVersionV2,
    publisherDeclarativeVersions,
    publisherStoredVersions,
    unsupportedPublisherVersionIssue,
} from "./utils/publisherVersionV2.js";
import {
    type TigerIdType,
    isTigerIdCompatibleObjectType,
    isTigerIdType,
    objectTypeToTigerIdType,
    tigerIdTypeToObjectType,
} from "./utils/tigerObjectTypes.js";

/**
 * A reference as version 3 stores it.
 *
 * @alpha
 */
export interface IPublisherStoredRefV3 {
    identifier: {
        id: string;
        type: TigerIdType;
    };
}

/**
 * The value with every identifier reference in it stored as version 3 stores it.
 *
 * @alpha
 */
export type PublisherStoredRefsV3<T> = T extends IdentifierRef
    ? IPublisherStoredRefV3
    : T extends ReadonlyArray<infer Item>
      ? PublisherStoredRefsV3<Item>[]
      : T extends object
        ? { [K in keyof T]: PublisherStoredRefsV3<T[K]> }
        : T;

/**
 * Anything read as a stored entity. A missing version or content is reported, not assumed.
 *
 * @alpha
 */
export interface IPublisherStoredCandidate {
    version?: unknown;
    content?: unknown;
}

/**
 * A document, document template or page template as the model holds it.
 *
 * @alpha
 */
export interface IPublisherModelEntity {
    version: PublisherContentVersionV2;
    content: object;
}

/**
 * The model entity as the backend stores it.
 *
 * @alpha
 */
export type PublisherStoredEntity<E extends IPublisherModelEntity> = Omit<E, "version" | "content"> & {
    version: PublisherStoredVersion;
    content: PublisherStoredRefsV3<E["content"]>;
};

/**
 * The model content of an entity type: the content of its variant in the model's version 2, or unknown
 * when the type does not name one.
 *
 * @alpha
 */
export type PublisherModelContentOf<E> = [Extract<E, { version: "2" }>] extends [never]
    ? unknown
    : Extract<E, { version: "2" }> extends { content: infer Content }
      ? Content
      : unknown;

/**
 * The stored entity as the model holds it.
 *
 * @alpha
 */
export type PublisherModelEntityOf<E extends IPublisherStoredCandidate> = Omit<E, "version" | "content"> & {
    version: PublisherContentVersionV2;
    content: PublisherModelContentOf<E>;
};

/**
 * The value, or the issues that keep it from being read or written.
 *
 * @alpha
 */
export type PublisherStoredResult<T> =
    | { valid: true; value: T }
    | { valid: false; issues: IPublisherValidationIssueV2[] };

function unknownKeyIssues(
    node: object,
    knownKeys: readonly string[],
    path: string,
): IPublisherValidationIssueV2[] {
    return Object.keys(node)
        .filter((key) => !knownKeys.includes(key))
        .map((key) => ({ path: `${path}.${key}`, message: `Unknown key "${key}".` }));
}

function storedRefV3(
    node: object,
    path: string,
    issues: IPublisherValidationIssueV2[],
): IPublisherStoredRefV3 | undefined {
    if (!isModelRef(node)) {
        return undefined;
    }
    const { identifier, type } = node;
    const keyIssues = unknownKeyIssues(node, ["identifier", "type"], path);
    if (!isTigerIdCompatibleObjectType(type)) {
        issues.push(
            {
                path: `${path}.type`,
                message: `Version 3 cannot store a reference of type ${JSON.stringify(type)}.`,
            },
            ...keyIssues,
        );
        return undefined;
    }
    if (keyIssues.length > 0) {
        issues.push(...keyIssues);
        return undefined;
    }
    return { identifier: { id: identifier, type: objectTypeToTigerIdType[type] } };
}

function modelRef(
    node: object,
    path: string,
    issues: IPublisherValidationIssueV2[],
): IdentifierRef | undefined {
    if (isModelRef(node)) {
        issues.push({ path: `${path}.identifier`, message: "Expected a reference as {id, type}." });
        return undefined;
    }
    const identifier = "identifier" in node ? node.identifier : undefined;
    if (typeof identifier !== "object" || identifier === null) {
        return undefined;
    }
    const id = "id" in identifier ? identifier.id : undefined;
    const type = "type" in identifier ? identifier.type : undefined;
    const keyIssues = [
        ...unknownKeyIssues(identifier, ["id", "type"], `${path}.identifier`),
        ...unknownKeyIssues(node, ["identifier"], path),
    ];
    if (typeof id === "string" && isTigerIdType(type) && keyIssues.length === 0) {
        return { identifier: id, type: tigerIdTypeToObjectType[type] };
    }
    issues.push(
        ...(typeof id === "string"
            ? []
            : [{ path: `${path}.identifier.id`, message: "Expected a string id." }]),
        ...(isTigerIdType(type)
            ? []
            : [
                  {
                      path: `${path}.identifier.type`,
                      message:
                          type === undefined
                              ? 'Missing required key "type".'
                              : `Unknown object type ${JSON.stringify(type)}.`,
                  },
              ]),
        ...keyIssues,
    );
    return undefined;
}

function checked<T>(value: unknown, issues: IPublisherValidationIssueV2[]): PublisherStoredResult<T> {
    // Sound to cast: the versions differ only in the references, and without an issue the walk
    // replaced every one.
    return issues.length === 0 ? { valid: true, value: value as T } : { valid: false, issues };
}

/**
 * Reads a stored document, document template or page template into the model's shape and version.
 * Any version but the stored one is an issue. Only the version and the references, their types and
 * keys, are checked; the rest of the content is the model validator's to check. Issues in the content
 * then carry the model's paths: a reference's id is at `identifier`, not at `identifier.id`.
 *
 * @alpha
 */
export function readPublisherStoredEntity<E extends IPublisherStoredCandidate>(
    stored: E,
): PublisherStoredResult<PublisherModelEntityOf<E>> {
    const { version, content } = stored;
    if (!isPublisherStoredVersion(version)) {
        return { valid: false, issues: [unsupportedPublisherVersionIssue(version, publisherStoredVersions)] };
    }
    const issues: IPublisherValidationIssueV2[] = [];
    const modelContent = mapObjectsDeep(content, (node, path) => modelRef(node, path, issues), "content");
    return checked<PublisherModelEntityOf<E>>(
        { ...stored, version: publisherContentVersionV2, content: modelContent },
        issues,
    );
}

/**
 * Reads a declarative document, document template or page template into the model's shape and
 * version. An entity in the model's own version is already in the model's shape and is returned as it
 * is; an entity in the stored version is read as {@link readPublisherStoredEntity} reads it. Any other
 * version is an issue.
 *
 * @internal
 */
export function readPublisherDeclarativeEntity<E extends IPublisherStoredCandidate>(
    entity: E,
): PublisherStoredResult<PublisherModelEntityOf<E>> {
    const { version } = entity;
    if (version === publisherContentVersionV2) {
        return checked<PublisherModelEntityOf<E>>(entity, []);
    }
    if (!isPublisherStoredVersion(version)) {
        return {
            valid: false,
            issues: [unsupportedPublisherVersionIssue(version, publisherDeclarativeVersions)],
        };
    }
    return readPublisherStoredEntity(entity);
}

/**
 * Writes a document, document template or page template the model holds as the backend stores it. A
 * reference whose type the stored version cannot store or that has a key beside `identifier` and
 * `type` is an issue.
 *
 * @alpha
 */
export function writePublisherStoredEntity<E extends IPublisherModelEntity>(
    entity: E,
): PublisherStoredResult<PublisherStoredEntity<E>> {
    const issues: IPublisherValidationIssueV2[] = [];
    const content = mapObjectsDeep(
        entity.content,
        (node, path) => storedRefV3(node, path, issues),
        "content",
    );
    const version: PublisherStoredVersion = "3";
    return checked<PublisherStoredEntity<E>>({ ...entity, version, content }, issues);
}

function valueOrThrow<T>(result: PublisherStoredResult<T>, errorContext: IErrorContext | undefined): T {
    if (result.valid) {
        return result.value;
    }
    const described = result.issues.map(({ path, message }) => `${path}: ${message}`).join(" ");
    throw newError(CoreErrorCode.InvalidStoredContent, [described], errorContext);
}

/**
 * The declarative entity as the model holds it, read as {@link readPublisherDeclarativeEntity} reads
 * it. A version it does not read is the unsupported-version error.
 *
 * @internal
 */
export function readPublisherDeclarativeEntityAsCode<E extends IPublisherStoredCandidate>(
    entity: E,
    errorContext: IErrorContext | undefined,
): PublisherModelEntityOf<E> {
    assertPublisherDeclarativeVersion(entity, errorContext);
    return valueOrThrow(readPublisherDeclarativeEntity(entity), errorContext);
}

/**
 * The model entity as the backend stores it.
 *
 * @internal
 */
export function writePublisherStoredEntityAsCode<E extends IPublisherModelEntity>(
    entity: E,
    errorContext: IErrorContext | undefined,
): PublisherStoredEntity<E> {
    return valueOrThrow(writePublisherStoredEntity(entity), errorContext);
}
