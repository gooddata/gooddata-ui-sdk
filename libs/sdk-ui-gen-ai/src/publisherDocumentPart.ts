// (C) 2026 GoodData Corporation

import {
    type IChatConversationMultipartPart,
    type IChatConversationPublisherDocumentContentV2,
    isChatConversationPublisherDocumentContentV2,
} from "@gooddata/sdk-backend-spi";
import {
    type PublisherPeriodV2,
    type WeekStart,
    isPublisherAbsoluteGranularityPeriodV2,
    isPublisherAbsolutePeriodV2,
    publisherDocumentContentSectionsV2,
} from "@gooddata/sdk-model";
import { periodLiteralToFirstDay, periodLiteralToLastDay } from "@gooddata/sdk-ui-filters";

export interface IPublisherDocumentSummary {
    title: string;
    /**
     * Both `YYYY-MM-DD`, the days of a range of days or of whole weeks, months, quarters or years. Absent
     * for a period counted from today, which only the Publisher app resolves.
     */
    period?: { from: string; to: string };
    pageCount: number;
}

function periodDays(
    period: PublisherPeriodV2,
    weekStart: WeekStart,
): { from: string; to: string } | undefined {
    if (isPublisherAbsolutePeriodV2(period)) {
        return { from: period.from, to: period.to };
    }
    if (isPublisherAbsoluteGranularityPeriodV2(period)) {
        const from = periodLiteralToFirstDay(period.granularity, period.from, weekStart);
        const to = periodLiteralToLastDay(period.granularity, period.to, weekStart);
        return from === undefined || to === undefined ? undefined : { from, to };
    }
    return undefined;
}

/**
 * @param part - the document part of a chat message
 * @param weekStart - the workspace's, which decides the days of a period of whole weeks
 */
export function summarizePublisherDocument(
    part: IChatConversationPublisherDocumentContentV2,
    weekStart: WeekStart,
): IPublisherDocumentSummary | null {
    const publisherDocument = part.publisherDocument;
    if (!publisherDocument) {
        return null;
    }
    const pages = publisherDocumentContentSectionsV2(publisherDocument.content).flatMap(
        (section) => section.pages,
    );
    const period = periodDays(publisherDocument.period, weekStart);
    return {
        title: publisherDocument.title,
        ...(period ? { period } : {}),
        pageCount: pages.filter((page) => page.visible !== false).length,
    };
}

// With no name, the first document part.
export function findPublisherDocumentPart<T extends IChatConversationMultipartPart>(
    parts: T[],
    documentRef: string | undefined,
): (T & IChatConversationPublisherDocumentContentV2) | undefined {
    const documents = parts.filter((part): part is T & IChatConversationPublisherDocumentContentV2 =>
        isChatConversationPublisherDocumentContentV2(part),
    );
    return documentRef === undefined ? documents[0] : documents.find((part) => part.ref === documentRef);
}
