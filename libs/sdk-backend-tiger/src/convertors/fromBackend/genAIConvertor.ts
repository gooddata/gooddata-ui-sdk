// (C) 2024-2026 GoodData Corporation

import fastJsonPatch from "fast-json-patch";
import { v4 as uuidv4 } from "uuid";

import {
    type AiAlertProposal,
    type AiContent,
    type AiConversationItemResponse,
    type AiConversationItemResponseDetail,
    type AiConversationResponse,
    type AiConversationResponseList,
    type AiConversationTurnResponse,
    type AiDashboardPart,
    type AiDashboardPatchPart,
    type AiDashboardReferences,
    type AiInteractionStepResponse,
    type AiKeyDriverAnalysis,
    type AiMultipartContentPartsInner,
    type AiPublisherDocumentReferences,
    type AiSearchObject,
    type AiSearchRelationship,
    type AiSendClarifyingAnswersContent,
    type AiSuggestions,
    type AiVisualizationReferences,
    type AiWhatIfScenario,
    type DeclarativeAnalyticalDashboard,
    type DeclarativeFilterContext,
    type JsonApiAnalyticalDashboardOutAttributes,
    type JsonApiAnalyticalDashboardOutDocument,
    type JsonApiFilterContextInAttributes,
    type JsonApiFilterContextOutDocument,
    type JsonApiVisualizationObjectOut,
} from "@gooddata/api-client-tiger";
import {
    type IAlertProposal,
    type IChatConversation,
    type IChatConversationContent,
    type IChatConversationDashboardContent,
    type IChatConversationError,
    type IChatConversationFeedback,
    type IChatConversationInteractionStep,
    type IChatConversationItem,
    type IChatConversationItemDetail,
    type IChatConversationMultipartPart,
    type IChatConversationSkillActivatedContent,
    type IChatKdaDefinition,
    type IChatSuggestions,
    type IChatWhatIfDefinition,
} from "@gooddata/sdk-backend-spi";
import {
    type AacDashboard,
    type AacDataset,
    type AacDateDataset,
    type AacFilter,
    type AacMetric,
    type AacVisualisation,
    type ExportEntities,
    yamlDashboardToDeclarative,
    yamlDatasetToDeclarative,
    yamlDateDatesetToDeclarative,
    yamlFiltersToDeclarative,
    yamlVisualisationToDeclarative,
    yamlVisualisationToMetadataObject,
} from "@gooddata/sdk-code-convertors";
import {
    type GenAIObjectType,
    type IAutomationUserRecipient,
    type IDashboard,
    type IFilterContext,
    type IFilterContextDefinition,
    type IInsight,
    type ISemanticSearchRelationship,
    type ISemanticSearchResultItem,
    type ITempFilterContext,
    type IdentifierRef,
    type ObjRef,
    type ObjectType,
    areObjRefsEqual,
    assertNever,
} from "@gooddata/sdk-model";

import { getFormatByGranularity } from "../../utils/dateUtils.js";

import { convertMeasure } from "./afm/MeasureConverter.js";
import {
    convertDashboard,
    convertFilterContextFromBackend,
} from "./analyticalDashboards/AnalyticalDashboardConverter.js";
import { convertAttribute } from "./AttributeConvertor.js";
import { convertAlert } from "./AutomationConverter.js";
import type { FormattingLocale } from "./dateFormatting/defaultDateFormatter.js";
import { type DateNormalizer } from "./dateFormatting/types.js";
import { cloneWithSanitizedIds } from "./IdSanitization.js";
import { visualizationObjectsItemToInsight } from "./InsightConverter.js";
import {
    convertPublisherDocumentPart,
    isPublisherDocumentReportPart,
} from "./publisherDocumentPartConvertor.js";
import { convertPublisherDocumentPartV2 } from "./publisherDocumentPartConvertorV2.js";

export function convertChatConversationFromBackend(conversation: AiConversationResponse): IChatConversation {
    return {
        id: conversation.conversationId,
        createdAt: conversation.createdAt,
        updatedAt: conversation.lastActivityAt,
        title: conversation.title ?? undefined,
        pinned: conversation.pinned,
        agentId: conversation.agentId ?? undefined,
    };
}

export function convertChatConversationItemFromBackend(
    item: AiConversationItemResponse,
    responses: AiConversationResponseList["responses"] | undefined,
    history: (IChatConversationItem | IChatConversationError)[],
    dateNormalizer: DateNormalizer,
    locale?: FormattingLocale,
    timezone?: string,
): IChatConversationItem | IChatConversationError | undefined {
    try {
        const content = convertChatConversationContentFromBackend(
            item.content,
            history,
            dateNormalizer,
            locale,
            timezone,
        );
        if (!content) {
            return undefined;
        }

        const response = responses?.find((r) => r.responseId === item.responseId);

        return {
            type: "item",
            id: item.itemId,
            role: item.role,
            responseId: item.responseId ?? "",
            replyTo: item.replyTo ?? undefined,
            createdAt: new Date(item.createdAt).getTime(),
            feedback: convertChatConversationFeedbackFromBackend(response),
            content,
            stepId: item.stepId ?? undefined,
            detail: convertChatConversationItemDetailFromBackend(item.detail),
            agentId: item.newAgentId ?? item.agentId ?? undefined,
            oldAgentId: item.oldAgentId ?? undefined,
            reasoningEffort: item.reasoningEffort ?? undefined,
        };
    } catch (e) {
        const error = e as Error;
        console.error("Failed to convert conversation item", item.itemId, e);
        return {
            type: "error",
            code: 0,
            message: error.message,
        };
    }
}

export function convertChatConversationItemsFromBackend(
    items: AiConversationItemResponse[],
    responses: AiConversationResponseList["responses"] | undefined,
    dateNormalizer: DateNormalizer,
    locale?: FormattingLocale,
    timezone?: string,
): IChatConversationItem[] {
    const history: (IChatConversationItem | IChatConversationError)[] = [];
    return items
        .map((itm) => {
            const item = convertChatConversationItemFromBackend(
                itm,
                responses,
                history,
                dateNormalizer,
                locale,
                timezone,
            );
            if (item) {
                history.push(item);
            }
            return item;
        })
        .filter((item): item is IChatConversationItem => item !== undefined);
}

function convertChatConversationFeedbackFromBackend(
    response: AiConversationTurnResponse | undefined,
): IChatConversationFeedback | undefined {
    if (!response?.feedback) {
        return undefined;
    }
    return {
        type: "feedback",
        feedback: response.feedback.type,
        text: response.feedback.text ?? undefined,
        createdAt: new Date(response.createdAt).getTime(),
        updatedAt: new Date(response.updatedAt).getTime(),
    };
}

function convertChatConversationContentFromBackend(
    content: AiContent | AiSendClarifyingAnswersContent,
    history: (IChatConversationItem | IChatConversationError)[],
    dateNormalizer: DateNormalizer,
    locale?: FormattingLocale,
    timezone?: string,
): IChatConversationContent | undefined {
    switch (content.type) {
        case "clarifyingAnswers":
            return {
                type: "clarifyingAnswers",
                questionsItemId: content.questionsItemId,
                answers: content.answers,
            };
        case "text":
            return {
                type: "text",
                text: content.text,
            };
        case "reasoning":
            return {
                type: "reasoning",
                summary: content.summary,
            };
        case "multipart":
            return {
                type: "multipart",
                parts: convertMultipartParts(content.parts, history, dateNormalizer, locale, timezone),
                suggestions: convertChatSuggestionItemFromBackend(content.suggestions),
            };
        case "toolCall":
            return {
                type: "toolCall",
                id: content.id,
                callId: content.callId,
                name: content.name,
                arguments: content.arguments,
            };
        case "toolResult":
            return {
                type: "toolResult",
                callId: content.callId,
                result: tryParseJson(content.result),
            };
        case "collectedReferences":
            return {
                type: "references",
                references: content.references.map(({ id, type, title }) => ({
                    id,
                    title,
                    type: type as ObjectType,
                })),
            };
        case "skillsActivated":
            return {
                type: "skillsActivated",
                skills: content.skills.map(({ name, title }) => ({ name, title })),
            } as IChatConversationSkillActivatedContent;
        default:
            // Unknown content type (e.g. sent by a newer backend): log and drop the item,
            // do not fail the whole conversation stream.
            assertNever(content);
            return undefined;
    }
}

/**
 * Converts the parts of a single multipart message.
 *
 * Parts are converted in order, and each one sees the siblings converted before it. That matters
 * for `dashboardPatch`: the base document it applies to arrives as a `dashboard` part next to it
 * in the same message, and `history` only holds the previous messages - the current item is
 * appended to it after it has been converted, in both the replay and the SSE path.
 *
 * A `dashboard` part that only carries the base for a sibling patch is folded into that patch: it
 * is used as the base but not emitted, so the message renders a single card showing the patched
 * draft instead of a second card offering the unchanged dashboard.
 */
function convertMultipartParts(
    rawParts: AiMultipartContentPartsInner[],
    history: (IChatConversationItem | IChatConversationError)[],
    dateNormalizer: DateNormalizer,
    locale?: FormattingLocale,
    timezone?: string,
): IChatConversationMultipartPart[] {
    const patchedDashboardIds = new Set(
        rawParts.flatMap((part) =>
            part.type === "dashboardPatch" && part.patch?.dashboard_id ? [part.patch.dashboard_id] : [],
        ),
    );

    const siblings: IChatConversationMultipartPart[] = [];
    const parts: IChatConversationMultipartPart[] = [];

    rawParts.forEach((rawPart) => {
        try {
            const part = convertMultipartPart(rawPart, history, siblings, dateNormalizer, locale, timezone);

            // Unknown parts are dropped rather than failing the whole item, so the rest
            // of the message (known parts) keeps rendering normally.
            if (!part) {
                return;
            }

            siblings.push(part);

            const isPatchBase =
                rawPart.type === "dashboard" &&
                part.type === "dashboard" &&
                !!part.dashboard &&
                patchedDashboardIds.has(part.dashboard.identifier);

            if (!isPatchBase) {
                parts.push(part);
            }
        } catch (e) {
            const error = e as Error;
            history.push({
                type: "error",
                code: 0,
                message: error.message,
            });
            console.error("Failed to convert conversation part", rawPart.type, e);
        }
    });

    return parts;
}

function convertMultipartPart(
    part: AiMultipartContentPartsInner,
    history: (IChatConversationItem | IChatConversationError)[],
    siblings: IChatConversationMultipartPart[],
    dateNormalizer: DateNormalizer,
    locale?: FormattingLocale,
    timezone?: string,
): IChatConversationMultipartPart | undefined {
    // A report part is told by its type as sent, so it converts whether or not the API client lists it.
    if (isPublisherDocumentReportPart(part)) {
        return convertPublisherDocumentPart(part);
    }
    switch (part.type) {
        case "text":
            return {
                type: "text",
                text: part.text,
            };
        case "alertProposal":
            return {
                type: "alertProposal",
                alertProposal: convertAlertProposalFrom(part.alertProposal),
            };
        case "visualization":
            return {
                type: "visualization",
                visualization: part.visualization
                    ? visualizationObjectsItemToInsight(
                          yamlVisualisationToMetadataObject(
                              buildDatasetEntities(part.references),
                              part.visualization as AacVisualisation,
                          ),
                      )
                    : null,
                unsupportedChartType: part.unsupportedChartType,
            };
        case "dashboard": {
            return {
                type: "dashboard",
                ...applyDashboardDefinition(part),
            };
        }
        case "dashboardPatch": {
            if (!part.patch) {
                return undefined;
            }

            return {
                type: "dashboard",
                ...applyDashboardPatch(history, siblings, part.patch),
            };
        }
        case "document": {
            const insights = buildNewInsights(part.references);
            return {
                ...convertPublisherDocumentPartV2(part),
                ...(insights.length > 0 ? { insights } : {}),
            };
        }
        case "kda":
            if (!part.kda) {
                return undefined;
            }
            return {
                type: "kda",
                kda: convertKda(part.kda, dateNormalizer, locale, timezone),
            };
        case "whatIf":
            if (!part.whatIf) {
                return undefined;
            }
            return {
                type: "whatIf",
                whatIf: convertWhatIf(part.whatIf),
            };
        case "searchResults":
            return {
                type: "searchResults",
                keywords: part.keywords,
                searchResults: convertSearchResults(part.objects),
                relationships: convertSearchRelationships(part.relationships),
            };
        case "clarifyingQuestions":
            return {
                type: "clarifyingQuestions",
                questions: part.questions,
            };
        default:
            // Unknown part type (e.g. sent by a newer backend): log and drop
            // it, do not fail the whole item.
            assertNever(part);
            return undefined;
    }
}

function tryParseJson(jsonString: string): string | object {
    try {
        return JSON.parse(jsonString);
    } catch {
        return jsonString;
    }
}

export function convertChatConversationErrorFromBackend(
    item: Partial<{ statusCode: number; detail: string; reason: string }>,
    traceId?: string,
): IChatConversationError {
    return {
        type: "error",
        code: item.statusCode ?? 500,
        message: item.detail ?? "Unknown error",
        reason: item.reason,
        traceId,
    };
}

/**
 * Converts the `interaction_step` SSE payload to its domain shape. `type` is stamped here — the
 * payload has no discriminator of its own, the SSE event name carries that.
 */
export function convertChatConversationInteractionStepFromBackend(
    step: AiInteractionStepResponse,
    traceId?: string,
): IChatConversationInteractionStep {
    return {
        type: "interaction_step",
        stepId: step.stepId,
        conversationId: step.conversationId,
        responseId: step.responseId,
        stepIndex: step.stepIndex,
        durationMs: step.durationMs,
        tokens: {
            input: step.tokens.input ?? undefined,
            output: step.tokens.output ?? undefined,
            total: step.tokens.total ?? undefined,
        },
        createdAt: new Date(step.createdAt).getTime(),
        traceId,
    };
}

/**
 * Converts one conversation item's `detail` — what that action did. Returns `undefined` for a
 * category this client version does not know, so a newer backend's body degrades to "no card
 * content" rather than failing the whole item.
 */
export function convertChatConversationItemDetailFromBackend(
    detail: AiConversationItemResponseDetail | null | undefined,
): IChatConversationItemDetail | undefined {
    switch (detail?.category) {
        case "applyMemory":
            return {
                category: "applyMemory",
                durationMs: detail.durationMs ?? undefined,
                items: (detail.items ?? []).map((item) => ({
                    title: item.title,
                    // The backend spells the strategy in upper case; the domain shape keeps the
                    // lower-case form the rest of the SDK uses for enum-like values.
                    strategy: item.strategy === "ALWAYS" ? "always" : "auto",
                    score: item.score ?? undefined,
                })),
            };
        case "catalogSearch":
            return {
                category: "catalogSearch",
                query: detail.query ?? [],
                requestedTypes: detail.requestedTypes ?? [],
                found: (detail.found ?? []).map((group) => ({
                    objectType: group.objectType,
                    titles: group.titles ?? [],
                })),
                used: detail.used ?? [],
            };
        case "composeAnswer":
            return {
                category: "composeAnswer",
                modelId: detail.modelId ?? undefined,
                suggestedActions: detail.suggestedActions ?? undefined,
                output: detail.output ?? undefined,
            };
        case "knowledgeSearch":
            return {
                category: "knowledgeSearch",
                query: detail.query ?? undefined,
                documents: (detail.documents ?? []).map((document) => ({
                    title: document.title,
                    score: document.score ?? undefined,
                })),
                bestMatch: detail.bestMatch ?? undefined,
            };
        case "metricQuery":
            return {
                category: "metricQuery",
                ref: detail.ref ?? undefined,
                metrics: detail.metrics ?? [],
                groupedBy: detail.groupedBy ?? [],
                filteredBy: detail.filteredBy ?? [],
                visualization: detail.visualization ?? undefined,
                resultRows: detail.resultRows ?? undefined,
                resultColumns: detail.resultColumns ?? undefined,
            };
        case "skillRouting":
            return {
                category: "skillRouting",
                available: detail.available ?? [],
                activated: detail.activated ?? [],
            };
        default:
            // A category this client version does not know yet degrades to "no card content"
            // rather than failing the whole item.
            return undefined;
    }
}

function convertKda(
    kda: AiKeyDriverAnalysis,
    dateNormalizer: DateNormalizer,
    locale?: FormattingLocale,
    timezone?: string,
): IChatKdaDefinition {
    const dateAttribute = convertAttribute({
        localIdentifier: uuidv4(),
        label: {
            identifier: {
                id: kda.dateAttributeId,
                type: "label",
            },
        },
    });
    const dateGranularity = getFormatByGranularity(dateAttribute);

    return {
        dateAttribute,
        dateGranularity,
        measure: convertMeasure({
            localIdentifier: uuidv4(),
            definition: {
                measure: {
                    item: { identifier: { id: kda.measure.id, type: kda.measure.type } },
                    aggregation: kda.measure.aggregation ?? undefined,
                },
            },
        }),
        analyzedPeriod: dateNormalizer(kda.analyzedPeriod, dateGranularity, locale, timezone),
        referencePeriod: dateNormalizer(kda.referencePeriod, dateGranularity, locale, timezone),
        filters: cloneWithSanitizedIds(yamlFiltersToDeclarative([], kda.filters as AacFilter[], {}).filters),
    };
}

function convertWhatIf(whatIf: AiWhatIfScenario): IChatWhatIfDefinition {
    return {
        includeBaseline: whatIf.includeBaseline,
        scenarios: whatIf.scenarios.map((s) => {
            return {
                label: s.label,
                adjustments: s.adjustments.map((a) => ({
                    scenarioMaql: a.scenarioMaql,
                    ref: buildObjRef(a.metricId, a.metricType),
                })),
            };
        }),
    };
}

function convertSearchResults(results: AiSearchObject[]): ISemanticSearchResultItem[] {
    return results.map((result) => ({
        id: result.id,
        type: result.type as GenAIObjectType,
        workspaceId: result.workspaceId,
        title: result.title,
        description: result.description ?? "",
        tags: result.tags ?? undefined,
        createdAt: result.createdAt ?? undefined,
        modifiedAt: result.modifiedAt ?? undefined,
        visualizationUrl: result.visualizationUrl ?? undefined,
        score: result.score,
        certification:
            result.certification === "CERTIFIED"
                ? {
                      status: "CERTIFIED",
                      certificationMessage: result.certificationMessage ?? undefined,
                  }
                : undefined,
    }));
}

function convertSearchRelationships(
    relationships: AiSearchRelationship[] | null | undefined,
): ISemanticSearchRelationship[] {
    return (
        relationships?.map((result) => ({
            sourceWorkspaceId: result.sourceWorkspaceId,
            sourceObjectId: result.sourceId,
            sourceObjectType: result.sourceType as GenAIObjectType,
            sourceObjectTitle: result.sourceTitle,
            targetWorkspaceId: result.targetWorkspaceId,
            targetObjectId: result.targetId,
            targetObjectType: result.targetType as GenAIObjectType,
            targetObjectTitle: result.targetTitle,
        })) ?? []
    );
}

export function convertChatSuggestionItemFromBackend(
    item: AiSuggestions | null | undefined,
): IChatSuggestions {
    return {
        followUpQuestion: item?.followUpQuestion,
        actions: item?.actions?.map((action) => ({
            label: action.label,
            query: action.query,
        })),
    };
}

function convertAlertProposalFrom(
    alertProposal: AiAlertProposal | null | undefined,
): IAlertProposal | undefined {
    if (!alertProposal) {
        return undefined;
    }

    return {
        title: alertProposal.title,
        description: alertProposal.description ?? "",
        alert: convertAlert(alertProposal.alert),
        schedule: alertProposal.schedule?.cron
            ? {
                  cron: alertProposal.schedule.cron,
                  timezone: alertProposal.schedule.timezone ?? undefined,
              }
            : undefined,
        ...(alertProposal.notificationChannel
            ? {
                  notificationChannel: alertProposal.notificationChannel.id,
                  notificationChannelTitle: alertProposal.notificationChannel.name ?? undefined,
              }
            : {}),
        ...(alertProposal.automationId
            ? {
                  id: alertProposal.automationId,
              }
            : {}),
        ...(alertProposal.dashboard
            ? {
                  dashboard: {
                      id: alertProposal.dashboard.id,
                      title: alertProposal.dashboard.title ?? undefined,
                  },
              }
            : {}),
        recipients: alertProposal.recipients?.map(
            (r) =>
                ({
                    type: "user",
                    id: r.id,
                    name: r.label,
                    email: r.email,
                }) as IAutomationUserRecipient,
        ),
        forLabel: alertProposal.forLabel ?? undefined,
        forMode: alertProposal.forMode ?? undefined,
        cta: alertProposal.cta,
    };
}

function buildObjRef(identifier: string, type: ObjectType | "metric" | string): IdentifierRef {
    return {
        identifier,
        type: (type === "metric" ? "measure" : type) as ObjectType,
    };
}

function buildFilterContextWrapper(filterContext: DeclarativeFilterContext): JsonApiFilterContextOutDocument {
    return {
        data: {
            id: filterContext.id,
            type: "filterContext",
            attributes: filterContext as JsonApiFilterContextInAttributes,
        },
        links: {
            self: "",
        },
    };
}

function buildDashboardWrapper(
    dashboard: DeclarativeAnalyticalDashboard,
    tabFilterContexts: DeclarativeFilterContext[] = [],
    savedDashboardId?: string | null,
): JsonApiAnalyticalDashboardOutDocument {
    return {
        data: {
            id: savedDashboardId ?? dashboard.id,
            type: "analyticalDashboard",
            attributes: dashboard as JsonApiAnalyticalDashboardOutAttributes,
        },
        included: tabFilterContexts?.map((fc) => ({
            type: "filterContext",
            attributes: fc as JsonApiFilterContextInAttributes,
            id: fc.id,
            links: {
                self: "",
            },
        })),
        links: {
            self: "",
        },
    };
}

function convertToTemporaryFilterContexts(dashboard: IDashboard | null): IDashboard | null {
    if (!dashboard) {
        return null;
    }

    return {
        ...dashboard,
        ...asNonPersistedFilterContext(dashboard),
        ...(dashboard.tabs
            ? {
                  tabs: dashboard.tabs.map((tab) => ({
                      ...tab,
                      ...asNonPersistedFilterContext(tab),
                  })),
              }
            : {}),
    } as IDashboard;
}

function asNonPersistedFilterContext<T>(
    fc: T & { filterContext?: IFilterContext | ITempFilterContext | IFilterContextDefinition },
): {
    filterContext?: IFilterContextDefinition;
} {
    if (!fc.filterContext) {
        return {};
    }

    return {
        filterContext: {
            title: "",
            description: "",
            ...fc.filterContext,
            ref: undefined,
            identifier: undefined,
            uri: undefined,
        },
    };
}

// Apply dashboard patch to the items

function applyDashboardPatch(
    items: (IChatConversationItem | IChatConversationError)[],
    siblings: IChatConversationMultipartPart[],
    patch: AiDashboardPatchPart["patch"],
) {
    if (!patch?.dashboard_id) {
        return {
            dashboard: null,
            insights: null,
        };
    }

    const related = collectRelatedItems(items, siblings, {
        identifier: patch.dashboard_id,
        type: "analyticalDashboard",
    });
    const all = related.filter((part) => !!part.base);
    // The most recent card for this dashboard need not carry a base - a patch that failed to
    // apply resolves to one without. Rebase on the last card that actually has one.
    const base = all[all.length - 1]?.base as AacDashboard;

    // Not base
    if (!base) {
        return {
            dashboard: null,
            insights: null,
        };
    }

    // Collate insights from all cards that are related to this dashboard in history
    const references = [
        ...all.map((part) => part.references as AiReferencesWithMetrics),
        patch.references as AiReferencesWithMetrics,
    ].reduce((acc, curr) => {
        return {
            datasets: unique(acc?.datasets as AacDataset[], curr?.datasets as AacDataset[]),
            datedatasets: unique(
                acc?.datedatasets as AacDateDataset[],
                curr?.datedatasets as AacDateDataset[],
            ),
            metrics: unique(getReferencedMetrics(acc), getReferencedMetrics(curr)),
            new_visualizations: unique(
                acc?.new_visualizations as AacVisualisation[],
                curr?.new_visualizations as AacVisualisation[],
            ),
            visualizations: unique(
                acc?.visualizations as AacVisualisation[],
                curr?.visualizations as AacVisualisation[],
            ),
        };
    }, {} as AiReferencesWithMetrics);

    let newDocument: AacDashboard | null = null;
    try {
        const patchResult = fastJsonPatch.applyPatch<AacDashboard>(
            base,
            patch.operations as readonly fastJsonPatch.Operation[],
            undefined,
            false,
        );
        newDocument = patchResult.newDocument;
    } catch (e) {
        console.error(e);
        return {
            dashboard: null,
            insights: null,
            patchError: e as Error,
        };
    }

    const { dashboard, insights } = buildDashboardReferences(newDocument, references, patch.dashboard_id);
    // `base` is carried over unchanged: the operations are defined against the relayed document,
    // not against the result of a previous proposal, so a follow-up patch - which arrives without
    // a base of its own as long as the relayed document has not changed - rebases on the same one.
    //
    // `saved` deliberately stays unset. The dashboard does exist saved, but this card describes a
    // change the user has not accepted yet, so it has to offer the draft and not the saved copy.
    return {
        base,
        references,
        insights,
        dashboard: convertToTemporaryFilterContexts(dashboard),
    };
}

function collectRelatedItems(
    items: (IChatConversationItem | IChatConversationError)[],
    siblings: IChatConversationMultipartPart[],
    ref: ObjRef,
) {
    const related: IChatConversationDashboardContent[] = [];
    const collect = (part: IChatConversationMultipartPart) => {
        if (part.type === "dashboard" && part.dashboard && areObjRefsEqual(part.dashboard.ref, ref)) {
            related.push(part);
        }
    };
    items.forEach((item) => {
        if (item.type === "error") {
            return;
        }
        if (item.content.type === "multipart") {
            item.content.parts.forEach(collect);
        }
    });
    // Siblings come last: a base resent in the current message wins over anything in history,
    // which is exactly what happens when the user edited the dashboard since the last proposal.
    siblings.forEach(collect);
    return related;
}

// Apply dashboard definition

function applyDashboardDefinition(part: AiDashboardPart) {
    const { dashboard, insights } = buildDashboardReferences(
        part.dashboard as AacDashboard,
        part.references,
        part.saved_dashboard_id,
    );

    return {
        insights,
        base: part.dashboard,
        references: part.references,
        saved: part.saved_dashboard_id,
        dashboard: convertToTemporaryFilterContexts(dashboard),
    };
}

/**
 * The charts a document draft shows that the workspace does not hold yet, as draft insights under the
 * ids their bodies carry, as a dashboard draft gets them.
 */
function buildNewInsights(references: AiPublisherDocumentReferences | null | undefined): IInsight[] {
    const entities = buildDatasetEntities(references);
    // A chart that cannot be read is left out rather than losing the whole document part.
    return (references?.new_visualizations ?? []).flatMap((vis) => {
        const data = vis as AacVisualisation;
        try {
            const insight = visualizationObjectsItemToInsight({
                type: "visualizationObject",
                id: data.id,
                attributes: yamlVisualisationToDeclarative(
                    entities,
                    data,
                ) as JsonApiVisualizationObjectOut["attributes"],
            });
            insight.insight.isDraft = true;
            return [insight];
        } catch (e) {
            console.error("Failed to convert a new visualization of the document", data.id, e);
            return [];
        }
    });
}

function buildDatasetEntities(
    references:
        | AiDashboardReferences
        | AiVisualizationReferences
        | AiPublisherDocumentReferences
        | null
        | undefined,
): ExportEntities {
    const dateDatasets: ExportEntities =
        references?.datedatasets?.map((ds) => {
            const data = ds as AacDateDataset;
            return {
                data,
                path: "",
                type: "dataset",
                id: data.id,
                declarative: yamlDateDatesetToDeclarative(data),
            };
        }) ?? [];

    const datasets: ExportEntities =
        references?.datasets?.map((ds) => {
            const data = ds as AacDataset;
            return {
                data,
                path: "",
                type: "dataset",
                id: data.id,
                declarative: yamlDatasetToDeclarative(dateDatasets, data),
            };
        }) ?? [];

    const metrics: ExportEntities = getReferencedMetrics(references).map((data) => ({
        data,
        path: "",
        type: "metric",
        id: data.id,
    }));

    return [...dateDatasets, ...datasets, ...metrics];
}

/**
 * References may carry the AAC bodies of the metrics the chart fields name, so their titles resolve
 * instead of falling back to ids. Older backends do not send them, and the generated client does
 * not type them yet. The bodies carry no MAQL, so they serve titles only and get no declarative form.
 */
type AiReferencesWithMetrics = AiDashboardReferences & { metrics?: object[] };

function getReferencedMetrics(
    references:
        | AiDashboardReferences
        | AiVisualizationReferences
        | AiPublisherDocumentReferences
        | null
        | undefined,
): AacMetric[] {
    return ((references as AiReferencesWithMetrics | null | undefined)?.metrics ?? []) as AacMetric[];
}

function buildDashboardReferences(
    aacDashboard: AacDashboard,
    references: AiDashboardPart["references"],
    savedDashboardId?: string | null,
) {
    const entities = buildDatasetEntities(references);

    const existingVisualizations: ExportEntities =
        (references?.visualizations ?? []).map((vis) => {
            const data = vis as AacVisualisation;
            return {
                data,
                path: "",
                type: data.type,
                id: data.id,
                declarative: yamlVisualisationToDeclarative(entities, data),
            };
        }) ?? [];
    entities.push(...existingVisualizations);

    const newVisualizations: ExportEntities =
        (references?.new_visualizations ?? []).map((vis) => {
            const data = vis as AacVisualisation;
            return {
                data,
                path: "",
                type: data.type,
                id: data.id,
                declarative: yamlVisualisationToDeclarative(entities, data),
            };
        }) ?? [];
    entities.push(...newVisualizations);

    // Convert to declarative to insights
    const existingInsights =
        existingVisualizations.map((data) => {
            return visualizationObjectsItemToInsight({
                type: "visualizationObject",
                id: data.id,
                attributes: data.declarative as JsonApiVisualizationObjectOut["attributes"],
            });
        }) ?? [];
    const newInsights =
        newVisualizations.map((data) => {
            const insight = visualizationObjectsItemToInsight({
                type: "visualizationObject",
                id: data.id,
                attributes: data.declarative as JsonApiVisualizationObjectOut["attributes"],
            });
            insight.insight.isDraft = true;
            return insight;
        }) ?? [];

    // Convert AacDashboard to declarative dashboard
    const data = aacDashboard ? yamlDashboardToDeclarative(entities, aacDashboard as AacDashboard) : null;
    const filters = data?.filterContext
        ? convertFilterContextFromBackend(buildFilterContextWrapper(data.filterContext))
        : undefined;
    const dashboard = data
        ? convertDashboard(
              buildDashboardWrapper(data.dashboard, data.tabFilterContexts, savedDashboardId),
              data.tabFilterContexts?.length ? undefined : filters,
          )
        : null;

    return {
        dashboard,
        insights: [...existingInsights, ...newInsights],
    };
}

function unique<T extends { id: string }>(acc?: T[], curr?: T[]): T[] {
    return [...new Map(([...(acc ?? []), ...(curr ?? [])] as T[]).map((item) => [item.id, item])).values()];
}
