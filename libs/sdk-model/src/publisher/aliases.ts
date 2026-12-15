// (C) 2026 GoodData Corporation

import { type IPublisherAttributeFilterConfigV1, type IPublisherDocumentContentV1 } from "./v1/content.js";
import {
    DefaultPublisherPageTemplateCoverV1,
    DefaultPublisherPageTemplatePortraitCoverV1,
    DefaultPublisherPageTemplatePortraitSectionV1,
    DefaultPublisherPageTemplatePortraitSummaryV1,
    DefaultPublisherPageTemplateSectionV1,
    DefaultPublisherPageTemplateViz6TextLeftV1,
    DefaultPublisherPageTemplatesV1,
} from "./v1/defaultPageTemplates.js";
import { type IPublisherDocumentBaseV1 } from "./v1/document.js";
import {
    newAdHocPublisherDocumentDefinitionV1,
    newPublisherDocumentContentV1,
    newPublisherDocumentDefinitionFromTemplateV1,
    newPublisherDocumentTemplateDefinitionV1,
    newPublisherPageTemplateDefinitionV1,
    publisherDocumentPageV1,
} from "./v1/factory.js";
import {
    type IPublisherLayoutNodeBaseV1,
    type IPublisherLayoutSectionV1,
    type IPublisherLayoutSlotRefV1,
    isPublisherLayoutSectionV1,
    isPublisherLayoutSlotRefV1,
} from "./v1/layout.js";
import {
    DefaultPublisherPageFormatV1,
    PublisherPageFormatAspectRatiosV1,
    type PublisherPageFormatV1,
    PublisherPageFormatsV1,
    isPublisherPageFormatV1,
} from "./v1/pageFormat.js";
import {
    type IPublisherPageBodyValidationIssueV1,
    type IPublisherPageTemplateContentV1,
} from "./v1/pageTemplate.js";
import {
    BuiltInPublisherSlotTypesV1,
    type IPublisherAiTextSourceV1,
    type IPublisherHeadingSlotV1,
    type IPublisherImageSlotV1,
    type IPublisherParagraphSlotV1,
    type IPublisherSlotBaseV1,
    type IPublisherSlotPlaceholderV1,
    type IPublisherStaticTextSourceV1,
    type IPublisherTextSlotV1,
    type IPublisherVisualizationSlotV1,
    type PublisherImageFitV1,
    type PublisherSlotV1,
    type PublisherTextSourceV1,
    PublisherTextTypesV1,
    isPublisherHeadingSlotV1,
    isPublisherImageSlotV1,
    isPublisherParagraphSlotV1,
    isPublisherSlotV1,
    isPublisherTextSlotV1,
    isPublisherVisualizationSlotV1,
    publisherTextSlotTypeV1,
    publisherTextSlotTypesV1,
} from "./v1/slot.js";
import {
    DefaultPublisherHeadingTypeV1,
    DefaultPublisherParagraphTypeV1,
    type IPublisherColorBackgroundV1,
    type IPublisherHeadingStyleV1,
    type IPublisherImageBackgroundV1,
    type IPublisherImageStyleV1,
    type IPublisherParagraphStyleV1,
    type PublisherBackgroundV1,
    type PublisherContentAlignmentV1,
    type PublisherHeadingTypeV1,
    PublisherHeadingTypesV1,
    type PublisherParagraphTypeV1,
    PublisherParagraphTypesV1,
    type PublisherTextTypeV1,
    isPublisherColorBackgroundV1,
    isPublisherHeadingTypeV1,
    isPublisherImageBackgroundV1,
    isPublisherParagraphTypeV1,
} from "./v1/styling.js";
import {
    type IPublisherVariableDefinitionV1,
    type PublisherBuiltInVariableV1,
    PublisherBuiltInVariablesV1,
    type PublisherDateStringV1,
} from "./v1/variables.js";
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
 * The v1 {@link PublisherDateStringV1}.
 *
 * @alpha
 */
export type PublisherDateString = PublisherDateStringV1;

/**
 * The v1 {@link PublisherBuiltInVariableV1}.
 *
 * @alpha
 */
export type PublisherBuiltInVariable = PublisherBuiltInVariableV1;

/**
 * The v1 {@link IPublisherVariableDefinitionV1}.
 *
 * @alpha
 */
export type IPublisherVariableDefinition = IPublisherVariableDefinitionV1;

/**
 * The v1 {@link PublisherBuiltInVariablesV1}.
 *
 * @alpha
 */
export const PublisherBuiltInVariables = PublisherBuiltInVariablesV1;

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
 * The v1 {@link IPublisherLayoutNodeBaseV1}.
 *
 * @alpha
 */
export type IPublisherLayoutNodeBase = IPublisherLayoutNodeBaseV1;

/**
 * The v1 {@link IPublisherLayoutSectionV1}.
 *
 * @alpha
 */
export type IPublisherLayoutSection = IPublisherLayoutSectionV1;

/**
 * The v1 {@link IPublisherLayoutSlotRefV1}.
 *
 * @alpha
 */
export type IPublisherLayoutSlotRef = IPublisherLayoutSlotRefV1;

/**
 * The v1 {@link isPublisherLayoutSectionV1}.
 *
 * @alpha
 */
export const isPublisherLayoutSection = isPublisherLayoutSectionV1;

/**
 * The v1 {@link isPublisherLayoutSlotRefV1}.
 *
 * @alpha
 */
export const isPublisherLayoutSlotRef = isPublisherLayoutSlotRefV1;

/**
 * The v1 {@link IPublisherSlotPlaceholderV1}.
 *
 * @alpha
 */
export type IPublisherSlotPlaceholder = IPublisherSlotPlaceholderV1;

/**
 * The v1 {@link IPublisherSlotBaseV1}.
 *
 * @alpha
 */
export type IPublisherSlotBase = IPublisherSlotBaseV1;

/**
 * The v1 {@link IPublisherVisualizationSlotV1}.
 *
 * @alpha
 */
export type IPublisherVisualizationSlot = IPublisherVisualizationSlotV1;

/**
 * The v1 {@link IPublisherStaticTextSourceV1}.
 *
 * @alpha
 */
export type IPublisherStaticTextSource = IPublisherStaticTextSourceV1;

/**
 * The v1 {@link IPublisherAiTextSourceV1}.
 *
 * @alpha
 */
export type IPublisherAiTextSource = IPublisherAiTextSourceV1;

/**
 * The v1 {@link PublisherTextSourceV1}.
 *
 * @alpha
 */
export type PublisherTextSource = PublisherTextSourceV1;

/**
 * The v1 {@link IPublisherHeadingSlotV1}.
 *
 * @alpha
 */
export type IPublisherHeadingSlot = IPublisherHeadingSlotV1;

/**
 * The v1 {@link IPublisherParagraphSlotV1}.
 *
 * @alpha
 */
export type IPublisherParagraphSlot = IPublisherParagraphSlotV1;

/**
 * The v1 {@link IPublisherTextSlotV1}.
 *
 * @alpha
 */
export type IPublisherTextSlot = IPublisherTextSlotV1;

/**
 * Current version of {@link PublisherImageSourceV2}.
 *
 * @alpha
 */
export type PublisherImageSource = PublisherImageSourceV2;

/**
 * The v1 {@link PublisherImageFitV1}.
 *
 * @alpha
 */
export type PublisherImageFit = PublisherImageFitV1;

/**
 * The v1 {@link IPublisherImageSlotV1}.
 *
 * @alpha
 */
export type IPublisherImageSlot = IPublisherImageSlotV1;

/**
 * The v1 {@link PublisherSlotV1}.
 *
 * @alpha
 */
export type PublisherSlot = PublisherSlotV1;

/**
 * The v1 {@link BuiltInPublisherSlotTypesV1}.
 *
 * @alpha
 */
export const BuiltInPublisherSlotTypes = BuiltInPublisherSlotTypesV1;

/**
 * The v1 {@link PublisherTextTypesV1}.
 *
 * @alpha
 */
export const PublisherTextTypes = PublisherTextTypesV1;

/**
 * The v1 {@link publisherTextSlotTypeV1}.
 *
 * @alpha
 */
export const publisherTextSlotType = publisherTextSlotTypeV1;

/**
 * The v1 {@link publisherTextSlotTypesV1}.
 *
 * @alpha
 */
export const publisherTextSlotTypes = publisherTextSlotTypesV1;

/**
 * The v1 {@link isPublisherVisualizationSlotV1}.
 *
 * @alpha
 */
export const isPublisherVisualizationSlot = isPublisherVisualizationSlotV1;

/**
 * The v1 {@link isPublisherHeadingSlotV1}.
 *
 * @alpha
 */
export const isPublisherHeadingSlot = isPublisherHeadingSlotV1;

/**
 * The v1 {@link isPublisherParagraphSlotV1}.
 *
 * @alpha
 */
export const isPublisherParagraphSlot = isPublisherParagraphSlotV1;

/**
 * The v1 {@link isPublisherTextSlotV1}.
 *
 * @alpha
 */
export const isPublisherTextSlot = isPublisherTextSlotV1;

/**
 * The v1 {@link isPublisherImageSlotV1}.
 *
 * @alpha
 */
export const isPublisherImageSlot = isPublisherImageSlotV1;

/**
 * The v1 {@link isPublisherSlotV1}.
 *
 * @alpha
 */
export const isPublisherSlot = isPublisherSlotV1;

/**
 * The v1 {@link PublisherContentAlignmentV1}.
 *
 * @alpha
 */
export type PublisherContentAlignment = PublisherContentAlignmentV1;

/**
 * The v1 {@link IPublisherColorBackgroundV1}.
 *
 * @alpha
 */
export type IPublisherColorBackground = IPublisherColorBackgroundV1;

/**
 * The v1 {@link IPublisherImageBackgroundV1}.
 *
 * @alpha
 */
export type IPublisherImageBackground = IPublisherImageBackgroundV1;

/**
 * The v1 {@link PublisherBackgroundV1}.
 *
 * @alpha
 */
export type PublisherBackground = PublisherBackgroundV1;

/**
 * Current version of {@link IPublisherBoxStyleV2}.
 *
 * @alpha
 */
export type IPublisherBoxStyle = IPublisherBoxStyleV2;

/**
 * The v1 {@link IPublisherImageStyleV1}.
 *
 * @alpha
 */
export type IPublisherImageStyle = IPublisherImageStyleV1;

/**
 * Current version of {@link IPublisherTextStyleV2}.
 *
 * @alpha
 */
export type IPublisherTextStyle = IPublisherTextStyleV2;

/**
 * The v1 {@link IPublisherHeadingStyleV1}.
 *
 * @alpha
 */
export type IPublisherHeadingStyle = IPublisherHeadingStyleV1;

/**
 * The v1 {@link IPublisherParagraphStyleV1}.
 *
 * @alpha
 */
export type IPublisherParagraphStyle = IPublisherParagraphStyleV1;

/**
 * The v1 {@link PublisherHeadingTypeV1}.
 *
 * @alpha
 */
export type PublisherHeadingType = PublisherHeadingTypeV1;

/**
 * The v1 {@link PublisherParagraphTypeV1}.
 *
 * @alpha
 */
export type PublisherParagraphType = PublisherParagraphTypeV1;

/**
 * The v1 {@link PublisherTextTypeV1}.
 *
 * @alpha
 */
export type PublisherTextType = PublisherTextTypeV1;

/**
 * The v1 {@link PublisherHeadingTypesV1}.
 *
 * @alpha
 */
export const PublisherHeadingTypes = PublisherHeadingTypesV1;

/**
 * The v1 {@link PublisherParagraphTypesV1}.
 *
 * @alpha
 */
export const PublisherParagraphTypes = PublisherParagraphTypesV1;

/**
 * The v1 {@link DefaultPublisherHeadingTypeV1}.
 *
 * @alpha
 */
export const DefaultPublisherHeadingType = DefaultPublisherHeadingTypeV1;

/**
 * The v1 {@link DefaultPublisherParagraphTypeV1}.
 *
 * @alpha
 */
export const DefaultPublisherParagraphType = DefaultPublisherParagraphTypeV1;

/**
 * The v1 {@link isPublisherHeadingTypeV1}.
 *
 * @alpha
 */
export const isPublisherHeadingType = isPublisherHeadingTypeV1;

/**
 * The v1 {@link isPublisherParagraphTypeV1}.
 *
 * @alpha
 */
export const isPublisherParagraphType = isPublisherParagraphTypeV1;

/**
 * The v1 {@link isPublisherColorBackgroundV1}.
 *
 * @alpha
 */
export const isPublisherColorBackground = isPublisherColorBackgroundV1;

/**
 * The v1 {@link isPublisherImageBackgroundV1}.
 *
 * @alpha
 */
export const isPublisherImageBackground = isPublisherImageBackgroundV1;

/**
 * The v1 {@link PublisherPageFormatV1}.
 *
 * @alpha
 */
export type PublisherPageFormat = PublisherPageFormatV1;

/**
 * The v1 {@link DefaultPublisherPageFormatV1}.
 *
 * @alpha
 */
export const DefaultPublisherPageFormat = DefaultPublisherPageFormatV1;

/**
 * The v1 {@link PublisherPageFormatsV1}.
 *
 * @alpha
 */
export const PublisherPageFormats = PublisherPageFormatsV1;

/**
 * The v1 {@link PublisherPageFormatAspectRatiosV1}.
 *
 * @alpha
 */
export const PublisherPageFormatAspectRatios = PublisherPageFormatAspectRatiosV1;

/**
 * The v1 {@link isPublisherPageFormatV1}.
 *
 * @alpha
 */
export const isPublisherPageFormat = isPublisherPageFormatV1;

/**
 * Current version of {@link IPublisherPageBodyV2}.
 *
 * @alpha
 */
export type IPublisherPageBody = IPublisherPageBodyV2;

/**
 * The v1 {@link IPublisherPageTemplateContentV1}.
 *
 * @alpha
 */
export type IPublisherPageTemplateContent = IPublisherPageTemplateContentV1;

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
 * The v1 {@link IPublisherPageBodyValidationIssueV1}.
 *
 * @alpha
 */
export type IPublisherPageBodyValidationIssue = IPublisherPageBodyValidationIssueV1;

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
 * The v1 {@link IPublisherDocumentContentV1}.
 *
 * @alpha
 */
export type IPublisherDocumentContent = IPublisherDocumentContentV1;

/**
 * The v1 {@link IPublisherAttributeFilterConfigV1}.
 *
 * @alpha
 */
export type IPublisherAttributeFilterConfig = IPublisherAttributeFilterConfigV1;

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
 * The v1 {@link IPublisherDocumentBaseV1}.
 *
 * @alpha
 */
export type IPublisherDocumentBase = IPublisherDocumentBaseV1;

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
 * The v1 {@link newPublisherPageTemplateDefinitionV1}.
 *
 * @alpha
 */
export const newPublisherPageTemplateDefinition = newPublisherPageTemplateDefinitionV1;

/**
 * Current version of {@link newPublisherDocumentPageFromTemplateV2}.
 *
 * @alpha
 */
export const newPublisherDocumentPageFromTemplate = newPublisherDocumentPageFromTemplateV2;

/**
 * The v1 {@link newPublisherDocumentContentV1}.
 *
 * @alpha
 */
export const newPublisherDocumentContent = newPublisherDocumentContentV1;

/**
 * The v1 {@link newPublisherDocumentTemplateDefinitionV1}.
 *
 * @alpha
 */
export const newPublisherDocumentTemplateDefinition = newPublisherDocumentTemplateDefinitionV1;

/**
 * The v1 {@link newPublisherDocumentDefinitionFromTemplateV1}.
 *
 * @alpha
 */
export const newPublisherDocumentDefinitionFromTemplate = newPublisherDocumentDefinitionFromTemplateV1;

/**
 * The v1 {@link newAdHocPublisherDocumentDefinitionV1}.
 *
 * @alpha
 */
export const newAdHocPublisherDocumentDefinition = newAdHocPublisherDocumentDefinitionV1;

/**
 * The v1 {@link publisherDocumentPageV1}.
 *
 * @alpha
 */
export const publisherDocumentPage = publisherDocumentPageV1;

/**
 * The v1 {@link DefaultPublisherPageTemplateCoverV1}.
 *
 * @alpha
 */
export const DefaultPublisherPageTemplateCover = DefaultPublisherPageTemplateCoverV1;

/**
 * The v1 {@link DefaultPublisherPageTemplateSectionV1}.
 *
 * @alpha
 */
export const DefaultPublisherPageTemplateSection = DefaultPublisherPageTemplateSectionV1;

/**
 * The v1 {@link DefaultPublisherPageTemplateViz6TextLeftV1}.
 *
 * @alpha
 */
export const DefaultPublisherPageTemplateViz6TextLeft = DefaultPublisherPageTemplateViz6TextLeftV1;

/**
 * The v1 {@link DefaultPublisherPageTemplatePortraitCoverV1}.
 *
 * @alpha
 */
export const DefaultPublisherPageTemplatePortraitCover = DefaultPublisherPageTemplatePortraitCoverV1;

/**
 * The v1 {@link DefaultPublisherPageTemplatePortraitSectionV1}.
 *
 * @alpha
 */
export const DefaultPublisherPageTemplatePortraitSection = DefaultPublisherPageTemplatePortraitSectionV1;

/**
 * The v1 {@link DefaultPublisherPageTemplatePortraitSummaryV1}.
 *
 * @alpha
 */
export const DefaultPublisherPageTemplatePortraitSummary = DefaultPublisherPageTemplatePortraitSummaryV1;

/**
 * The v1 {@link DefaultPublisherPageTemplatesV1}.
 *
 * @alpha
 */
export const DefaultPublisherPageTemplates = DefaultPublisherPageTemplatesV1;
