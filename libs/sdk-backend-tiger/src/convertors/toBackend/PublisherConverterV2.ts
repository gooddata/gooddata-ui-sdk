// (C) 2026 GoodData Corporation

import {
    type JsonApiPublisherDocumentInAttributes,
    type JsonApiPublisherDocumentPageTemplateInAttributes,
    type JsonApiPublisherDocumentTemplateInAttributes,
} from "@gooddata/api-client-tiger";
import {
    PublisherContentNotSupportedError,
    assertPublisherEntitySupportedV2,
} from "@gooddata/sdk-backend-spi";
import { type PublisherStoredVersion, writePublisherStoredEntity } from "@gooddata/sdk-code-convertors";
import {
    type IPublisherDocumentDefinitionV2,
    type IPublisherDocumentTemplateDefinitionV2,
    type IPublisherPageTemplateDefinitionV2,
} from "@gooddata/sdk-model";

export type PublisherEntityDefinitionV2 =
    | IPublisherDocumentDefinitionV2
    | IPublisherDocumentTemplateDefinitionV2
    | IPublisherPageTemplateDefinitionV2;

type StoredAttributes<T extends { content: unknown }> = Pick<
    JsonApiPublisherDocumentInAttributes,
    "title" | "description" | "tags" | "version"
> &
    Pick<T, "content">;

function descriptiveAttributes({
    description,
    tags,
}: Pick<IPublisherDocumentDefinitionV2, "description" | "tags">): Pick<
    JsonApiPublisherDocumentInAttributes,
    "description" | "tags"
> {
    return {
        ...(description ? { description } : {}),
        ...(tags?.length ? { tags } : {}),
    };
}

function storedAttributes<T extends { content: unknown }>(
    entity: PublisherEntityDefinitionV2,
    version: PublisherStoredVersion,
): StoredAttributes<T> {
    assertPublisherEntitySupportedV2(entity);
    const written = writePublisherStoredEntity(entity, version);
    if (!written.valid) {
        throw new PublisherContentNotSupportedError(`The content cannot be stored in version ${version}.`, {
            ref: entity.ref,
            title: entity.title,
            version,
            issues: written.issues,
        });
    }
    return {
        title: entity.title,
        ...descriptiveAttributes(entity),
        version: written.value.version,
        // The generated client types the content as version 2, which assertPublisherEntitySupportedV2
        // has checked. Version 3 differs only in the references, wrapped by writePublisherStoredEntity.
        content: written.value.content as T["content"],
    };
}

export function convertPublisherPageTemplateToBackendV2(
    template: IPublisherPageTemplateDefinitionV2,
    version: PublisherStoredVersion,
): JsonApiPublisherDocumentPageTemplateInAttributes {
    return storedAttributes<JsonApiPublisherDocumentPageTemplateInAttributes>(template, version);
}

export function convertPublisherDocumentTemplateToBackendV2(
    template: IPublisherDocumentTemplateDefinitionV2,
    version: PublisherStoredVersion,
): JsonApiPublisherDocumentTemplateInAttributes {
    return storedAttributes<JsonApiPublisherDocumentTemplateInAttributes>(template, version);
}

export function convertPublisherDocumentToBackendV2(
    publisherDocument: IPublisherDocumentDefinitionV2,
    version: PublisherStoredVersion,
): JsonApiPublisherDocumentInAttributes {
    return {
        ...storedAttributes<JsonApiPublisherDocumentInAttributes>(publisherDocument, version),
        period: publisherDocument.period,
    };
}
