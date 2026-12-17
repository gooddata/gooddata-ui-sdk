// (C) 2026 GoodData Corporation

import {
    type IPublisherDocumentDefinitionV2,
    type IPublisherDocumentTemplateDefinitionV2,
    type IPublisherDocumentTemplateV2,
    type IPublisherDocumentV2,
    type IPublisherPageTemplateDefinitionV2,
    type IPublisherPageTemplateV2,
    isPublisherDocumentDefinitionV2,
    isPublisherDocumentTemplateDefinitionV2,
    isPublisherDocumentTemplateV2,
    isPublisherDocumentV2,
    isPublisherPageTemplateDefinitionV2,
    isPublisherPageTemplateV2,
} from "./v2/document.js";
import { newPublisherDocumentPageFromTemplateV2 } from "./v2/factory.js";
import { type PublisherLayoutNodeV2 } from "./v2/layout.js";
import { type IPublisherDocumentPageV2, type IPublisherPageBodyV2 } from "./v2/page.js";
import {
    type IPublisherBoxStyleV2,
    type IPublisherTextStyleV2,
    type PublisherImageSourceV2,
} from "./v2/style.js";
import { validatePublisherPageBodyV2 } from "./v2/validation.js";
import {
    getPublisherTextPlaceholdersV2,
    publisherTextPlaceholderV2,
    resolvePublisherTextPlaceholdersV2,
} from "./v2/variables.js";

/**
 * Current version of {@link getPublisherTextPlaceholdersV2}.
 *
 * @alpha
 */
export const getPublisherTextPlaceholders = getPublisherTextPlaceholdersV2;

/**
 * Current version of {@link publisherTextPlaceholderV2}.
 *
 * @alpha
 */
export const publisherTextPlaceholder = publisherTextPlaceholderV2;

/**
 * Current version of {@link resolvePublisherTextPlaceholdersV2}.
 *
 * @alpha
 */
export const resolvePublisherTextPlaceholders = resolvePublisherTextPlaceholdersV2;

/**
 * Current version of {@link PublisherLayoutNodeV2}.
 *
 * @alpha
 */
export type PublisherLayoutNode = PublisherLayoutNodeV2;

/**
 * Current version of {@link PublisherImageSourceV2}.
 *
 * @alpha
 */
export type PublisherImageSource = PublisherImageSourceV2;

/**
 * Current version of {@link IPublisherBoxStyleV2}.
 *
 * @alpha
 */
export type IPublisherBoxStyle = IPublisherBoxStyleV2;

/**
 * Current version of {@link IPublisherTextStyleV2}.
 *
 * @alpha
 */
export type IPublisherTextStyle = IPublisherTextStyleV2;

/**
 * Current version of {@link IPublisherPageBodyV2}.
 *
 * @alpha
 */
export type IPublisherPageBody = IPublisherPageBodyV2;

/**
 * Current version of {@link IPublisherPageTemplateDefinitionV2}.
 *
 * @alpha
 */
export type IPublisherPageTemplateDefinition = IPublisherPageTemplateDefinitionV2;

/**
 * Current version of {@link IPublisherPageTemplateV2}.
 *
 * @alpha
 */
export type IPublisherPageTemplate = IPublisherPageTemplateV2;

/**
 * Current version of {@link isPublisherPageTemplateDefinitionV2}.
 *
 * @alpha
 */
export const isPublisherPageTemplateDefinition = isPublisherPageTemplateDefinitionV2;

/**
 * Current version of {@link isPublisherPageTemplateV2}.
 *
 * @alpha
 */
export const isPublisherPageTemplate = isPublisherPageTemplateV2;

/**
 * Current version of {@link validatePublisherPageBodyV2}.
 *
 * @alpha
 */
export const validatePublisherPageBody = validatePublisherPageBodyV2;

/**
 * Current version of {@link IPublisherDocumentPageV2}.
 *
 * @alpha
 */
export type IPublisherDocumentPage = IPublisherDocumentPageV2;

/**
 * Current version of {@link IPublisherDocumentTemplateDefinitionV2}.
 *
 * @alpha
 */
export type IPublisherDocumentTemplateDefinition = IPublisherDocumentTemplateDefinitionV2;

/**
 * Current version of {@link IPublisherDocumentTemplateV2}.
 *
 * @alpha
 */
export type IPublisherDocumentTemplate = IPublisherDocumentTemplateV2;

/**
 * Current version of {@link IPublisherDocumentDefinitionV2}.
 *
 * @alpha
 */
export type IPublisherDocumentDefinition = IPublisherDocumentDefinitionV2;

/**
 * Current version of {@link IPublisherDocumentV2}.
 *
 * @alpha
 */
export type IPublisherDocument = IPublisherDocumentV2;

/**
 * Current version of {@link isPublisherDocumentTemplateDefinitionV2}.
 *
 * @alpha
 */
export const isPublisherDocumentTemplateDefinition = isPublisherDocumentTemplateDefinitionV2;

/**
 * Current version of {@link isPublisherDocumentTemplateV2}.
 *
 * @alpha
 */
export const isPublisherDocumentTemplate = isPublisherDocumentTemplateV2;

/**
 * Current version of {@link isPublisherDocumentDefinitionV2}.
 *
 * @alpha
 */
export const isPublisherDocumentDefinition = isPublisherDocumentDefinitionV2;

/**
 * Current version of {@link isPublisherDocumentV2}.
 *
 * @alpha
 */
export const isPublisherDocument = isPublisherDocumentV2;

/**
 * Current version of {@link newPublisherDocumentPageFromTemplateV2}.
 *
 * @alpha
 */
export const newPublisherDocumentPageFromTemplate = newPublisherDocumentPageFromTemplateV2;
