// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type IChatConversationPublisherDocumentContentV2 } from "@gooddata/sdk-backend-spi";
import { type PublisherPeriodV2, type WeekStart } from "@gooddata/sdk-model";

import { summarizePublisherDocument } from "./publisherDocumentPart.js";

function documentPart(period: PublisherPeriodV2): IChatConversationPublisherDocumentContentV2 {
    return {
        type: "publisherDocumentV2",
        publisherDocument: {
            title: "Review",
            period,
            content: { pages: [{ id: "p1" }, { id: "p2", visible: false }] },
        },
    } as unknown as IChatConversationPublisherDocumentContentV2;
}

describe("summarizePublisherDocument of a v2 document", () => {
    it("reports a range of days as it is", () => {
        const part = documentPart({
            type: "absolute",
            granularity: "GDC.time.date",
            from: "2026-01-01",
            to: "2026-01-31",
        });

        expect(summarizePublisherDocument(part, "Sunday")).toEqual({
            title: "Review",
            period: { from: "2026-01-01", to: "2026-01-31" },
            pageCount: 1,
        });
    });

    it.each<[string, PublisherPeriodV2, WeekStart, string, string]>([
        [
            "months",
            { type: "absoluteGranularity", granularity: "GDC.time.month", from: "2026-01", to: "2026-03" },
            "Sunday",
            "2026-01-01",
            "2026-03-31",
        ],
        [
            "a quarter",
            { type: "absoluteGranularity", granularity: "GDC.time.quarter", from: "2026-1", to: "2026-1" },
            "Sunday",
            "2026-01-01",
            "2026-03-31",
        ],
        [
            "weeks starting on Monday",
            { type: "absoluteGranularity", granularity: "GDC.time.week", from: "2026-01", to: "2026-02" },
            "Monday",
            "2025-12-29",
            "2026-01-11",
        ],
        [
            "weeks starting on Sunday",
            { type: "absoluteGranularity", granularity: "GDC.time.week", from: "2026-01", to: "2026-02" },
            "Sunday",
            "2025-12-28",
            "2026-01-10",
        ],
    ])("reports %s as the days they cover", (_, period, weekStart, from, to) => {
        expect(summarizePublisherDocument(documentPart(period), weekStart)?.period).toEqual({ from, to });
    });

    it("reports no period for one counted from today", () => {
        const part = documentPart({ type: "relative", granularity: "GDC.time.month", from: -1, to: -1 });

        expect(summarizePublisherDocument(part, "Sunday")).toEqual({ title: "Review", pageCount: 1 });
    });
});
