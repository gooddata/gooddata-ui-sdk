// (C) 2026 GoodData Corporation

import { describe, expect, it, vi } from "vitest";

import { MetadataTranslationService } from "./MetadataTranslationService.js";

const JOB = {
    jobId: "job-1",
    language: "de-DE",
    status: "RUNNING",
    overwrite: false,
    switchMetadataLocale: true,
    failureReason: null,
    progress: {
        total: 3,
        pending: 1,
        translated: 2,
        ambiguous: 0,
        skipped: 0,
        objects: [{ objectType: "metric", total: 2, done: 1 }],
    },
    createdAt: "2026-11-06T12:00:00Z",
    startedAt: "2026-11-06T12:00:01Z",
    finishedAt: null,
};

const TEXT = {
    textId: 7,
    objectType: "metric",
    objectId: "revenue",
    objectTitle: "Revenue",
    field: "TITLE",
    tagIndex: 0,
    jsonPath: null,
    sourceText: "Revenue",
    status: "AMBIGUOUS",
    translation: "Umsatz",
    suggestion: "Einnahmen",
    reasonCode: "TERMINOLOGY",
    reason: "Not the usual term.",
};

function newService(axios: Record<string, unknown>) {
    const authCall = (<T>(fn: (client: unknown) => Promise<T>) => fn({ axios, basePath: "" })) as never;
    return new MetadataTranslationService(authCall, "ws 1");
}

describe("MetadataTranslationService", () => {
    it("lists the jobs of the workspace and drops null fields", async () => {
        const request = vi.fn().mockResolvedValue({ data: [JOB] });

        const [job] = await newService({ request }).getJobs();

        expect(request).toHaveBeenCalledWith(
            expect.objectContaining({
                method: "GET",
                url: "/api/v1/actions/workspaces/ws%201/translations/jobs",
            }),
        );
        expect(job).toEqual({
            id: "job-1",
            language: "de-DE",
            status: "RUNNING",
            overwrite: false,
            switchMetadataLocale: true,
            failureReason: undefined,
            progress: JOB.progress,
            createdAt: "2026-11-06T12:00:00Z",
            startedAt: "2026-11-06T12:00:01Z",
            finishedAt: undefined,
        });
    });

    it("starts one job per language", async () => {
        const request = vi.fn().mockResolvedValue({ data: [JOB] });

        await newService({ request }).startJobs({
            languages: ["de-DE"],
            overwrite: true,
            uiLocale: "cs-CZ",
            metadataLocale: "de-DE",
        });

        expect(request).toHaveBeenCalledWith(
            expect.objectContaining({
                method: "POST",
                url: "/api/v1/actions/workspaces/ws%201/translations/jobs",
                data: JSON.stringify({
                    languages: ["de-DE"],
                    overwrite: true,
                    uiLocale: "cs-CZ",
                    metadataLocale: "de-DE",
                }),
            }),
        );
    });

    it("leaves out the object counts when the backend does not send them", async () => {
        const request = vi
            .fn()
            .mockResolvedValue({ data: { ...JOB, progress: { ...JOB.progress, objects: null } } });

        const job = await newService({ request }).getJob("job-1");

        expect(request).toHaveBeenCalledWith(
            expect.objectContaining({
                method: "GET",
                url: "/api/v1/actions/workspaces/ws%201/translations/jobs/job-1",
            }),
        );

        expect(job.progress).toEqual({ total: 3, pending: 1, translated: 2, ambiguous: 0, skipped: 0 });
    });

    it("cancels and saves a job by its path", async () => {
        const request = vi.fn().mockResolvedValue({ data: JOB });
        const post = vi.fn().mockResolvedValue({ data: JOB });
        const service = newService({ request, post });

        await service.cancelJob("job/1");
        await service.saveJob("job/1");

        expect(request).toHaveBeenCalledWith(
            expect.objectContaining({
                method: "POST",
                url: "/api/v1/actions/workspaces/ws%201/translations/jobs/job%2F1/cancel",
            }),
        );
        expect(post).toHaveBeenCalledWith("/api/v1/actions/workspaces/ws%201/translations/jobs/job%2F1/save");
    });

    it("reads the review", async () => {
        const get = vi.fn().mockResolvedValue({ data: { texts: [TEXT], total: 1 } });

        const review = await newService({ get }).getReview("job-1");

        expect(review).toEqual({
            texts: [
                {
                    id: 7,
                    objectType: "metric",
                    objectId: "revenue",
                    objectTitle: "Revenue",
                    field: "TITLE",
                    tagIndex: 0,
                    jsonPath: undefined,
                    sourceText: "Revenue",
                    status: "AMBIGUOUS",
                    translation: "Umsatz",
                    suggestion: "Einnahmen",
                    reasonCode: "TERMINOLOGY",
                    reason: "Not the usual term.",
                },
            ],
            total: 1,
        });
        expect(get).toHaveBeenCalledWith("/api/v1/actions/workspaces/ws%201/translations/jobs/job-1/texts");
    });

    it("uploads a reviewed XLIFF to the workspace translations as it is", async () => {
        const request = vi.fn().mockResolvedValue({ data: "" });

        await newService({ request }).importXliff("<xliff/>");

        expect(request).toHaveBeenCalledWith(
            expect.objectContaining({
                method: "POST",
                url: "/api/v1/actions/workspaces/ws%201/translations/set",
                data: "<xliff/>",
                headers: expect.objectContaining({ "Content-Type": "application/xml" }),
            }),
        );
    });

    it("downloads the translations of a language as XLIFF", async () => {
        const request = vi.fn().mockResolvedValue({ data: "<xliff/>" });

        const xliff = await newService({ request }).getTranslationsXliff("de-DE");

        expect(xliff).toBe("<xliff/>");
        expect(request).toHaveBeenCalledWith(
            expect.objectContaining({
                method: "POST",
                url: "/api/v1/actions/workspaces/ws%201/translations/retrieve",
                data: JSON.stringify({ locale: "de-DE" }),
                responseType: "text",
                headers: expect.objectContaining({ Accept: "application/xml" }),
            }),
        );
    });

    it("downloads the draft XLIFF as text", async () => {
        const get = vi.fn().mockResolvedValue({ data: "<xliff/>" });

        const xliff = await newService({ get }).getDraftXliff("job-1");

        expect(xliff).toBe("<xliff/>");
        expect(get).toHaveBeenCalledWith("/api/v1/actions/workspaces/ws%201/translations/jobs/job-1/xliff", {
            headers: { Accept: "application/xml" },
            responseType: "text",
        });
    });

    it("downloads the job's texts as CSV", async () => {
        const get = vi.fn().mockResolvedValue({ data: "text_id,object_type" });

        const csv = await newService({ get }).getDraftCsv("job-1");

        expect(csv).toBe("text_id,object_type");
        expect(get).toHaveBeenCalledWith("/api/v1/actions/workspaces/ws%201/translations/jobs/job-1/csv", {
            headers: { Accept: "text/csv" },
            responseType: "text",
        });
    });
});
