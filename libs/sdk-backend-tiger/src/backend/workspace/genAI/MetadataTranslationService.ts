// (C) 2026 GoodData Corporation

import {
    ActionsApi_CancelTranslationJob,
    ActionsApi_CreateTranslationJobs,
    ActionsApi_GetTranslationJob,
    ActionsApi_ListTranslationJobs,
    ActionsApi_RetrieveTranslations,
    ActionsApi_SetTranslations,
    type TranslationJob,
    type Xliff,
} from "@gooddata/api-client-tiger/endpoints/actions";
import type {
    IMetadataTranslationJob,
    IMetadataTranslationProgress,
    IMetadataTranslationRequest,
    IMetadataTranslationReview,
    IMetadataTranslationService,
    IMetadataTranslationText,
} from "@gooddata/sdk-backend-spi";

import type { TigerAuthenticatedCallGuard } from "../../../types/index.js";

type Nullable<T> = { [K in keyof T]: T[K] | null };

type ProgressResponse = Omit<TranslationJob["progress"], "objects"> & {
    objects?: TranslationJob["progress"]["objects"] | null;
};
/**
 * The backend sends an unset optional field as null, which the generated type does not say.
 */
type JobResponse = Nullable<Omit<TranslationJob, "progress">> & { progress: ProgressResponse };
type TextResponse = Nullable<Omit<IMetadataTranslationText, "id">> & { textId: number };

/**
 * Calls the metadata-api translation job actions.
 *
 * @remarks
 * Starting, listing, following and cancelling a job use the generated client. The review, save and draft
 * download actions are called by path until they reach the published metadata schema.
 * TODO: use the generated client for them too.
 * GDP-3479
 * @internal
 */
export class MetadataTranslationService implements IMetadataTranslationService {
    private readonly basePath: string;

    constructor(
        private readonly authCall: TigerAuthenticatedCallGuard,
        private readonly workspaceId: string,
    ) {
        this.basePath = `/api/v1/actions/workspaces/${encodeURIComponent(workspaceId)}/translations/jobs`;
    }

    async startJobs(request: IMetadataTranslationRequest): Promise<IMetadataTranslationJob[]> {
        return this.authCall(async (client) => {
            const response = await ActionsApi_CreateTranslationJobs(client.axios, client.basePath, {
                workspaceId: this.workspaceId,
                translationJobRequest: request,
            });
            return response.data.map(toJob);
        });
    }

    async getJobs(): Promise<IMetadataTranslationJob[]> {
        return this.authCall(async (client) => {
            const response = await ActionsApi_ListTranslationJobs(client.axios, client.basePath, {
                workspaceId: this.workspaceId,
            });
            return response.data.map(toJob);
        });
    }

    async getJob(jobId: string): Promise<IMetadataTranslationJob> {
        return this.authCall(async (client) => {
            const response = await ActionsApi_GetTranslationJob(client.axios, client.basePath, {
                workspaceId: this.workspaceId,
                jobId,
            });
            return toJob(response.data);
        });
    }

    async cancelJob(jobId: string): Promise<IMetadataTranslationJob> {
        return this.authCall(async (client) => {
            const response = await ActionsApi_CancelTranslationJob(client.axios, client.basePath, {
                workspaceId: this.workspaceId,
                jobId,
            });
            return toJob(response.data);
        });
    }

    async getReview(jobId: string): Promise<IMetadataTranslationReview> {
        return this.authCall(async (client) => {
            const response = await client.axios.get<{ texts: TextResponse[]; total: number }>(
                `${this.jobPath(jobId)}/texts`,
            );
            return { texts: response.data.texts.map(toText), total: response.data.total };
        });
    }

    async saveJob(jobId: string): Promise<IMetadataTranslationJob> {
        return this.authCall(async (client) => {
            const response = await client.axios.post<JobResponse>(`${this.jobPath(jobId)}/save`);
            return toJob(response.data);
        });
    }

    async importXliff(xliff: string): Promise<void> {
        return this.authCall(async (client) => {
            // The generated client types the body as the parsed document, and sends a string as it is.
            await ActionsApi_SetTranslations(client.axios, client.basePath, {
                workspaceId: this.workspaceId,
                xliff: xliff as unknown as Xliff,
            });
        });
    }

    async getTranslationsXliff(language: string): Promise<string> {
        return this.authCall(async (client) => {
            const response = await ActionsApi_RetrieveTranslations(
                client.axios,
                client.basePath,
                { workspaceId: this.workspaceId, localeRequest: { locale: language } },
                { responseType: "text", headers: { Accept: "application/xml" } },
            );
            return String(response.data);
        });
    }

    async getDraftXliff(jobId: string): Promise<string> {
        return this.authCall(async (client) => {
            const response = await client.axios.get<string>(`${this.jobPath(jobId)}/xliff`, {
                headers: { Accept: "application/xml" },
                responseType: "text",
            });
            return response.data;
        });
    }

    async getDraftCsv(jobId: string): Promise<string> {
        return this.authCall(async (client) => {
            const response = await client.axios.get<string>(`${this.jobPath(jobId)}/csv`, {
                headers: { Accept: "text/csv" },
                responseType: "text",
            });
            return response.data;
        });
    }

    private jobPath(jobId: string): string {
        return `${this.basePath}/${encodeURIComponent(jobId)}`;
    }
}

function toJob(job: JobResponse): IMetadataTranslationJob {
    return {
        id: job.jobId!,
        language: job.language!,
        status: job.status!,
        overwrite: job.overwrite!,
        switchMetadataLocale: job.switchMetadataLocale ?? false,
        progress: toProgress(job.progress),
        failureReason: job.failureReason ?? undefined,
        createdAt: job.createdAt!,
        startedAt: job.startedAt ?? undefined,
        finishedAt: job.finishedAt ?? undefined,
    };
}

function toText(text: TextResponse): IMetadataTranslationText {
    return {
        id: text.textId,
        objectType: text.objectType!,
        objectId: text.objectId!,
        objectTitle: text.objectTitle ?? undefined,
        field: text.field!,
        tagIndex: text.tagIndex!,
        jsonPath: text.jsonPath ?? undefined,
        sourceText: text.sourceText!,
        status: text.status!,
        translation: text.translation ?? undefined,
        suggestion: text.suggestion ?? undefined,
        reasonCode: text.reasonCode ?? undefined,
        reason: text.reason ?? undefined,
    };
}

function toProgress({ objects, ...counts }: ProgressResponse): IMetadataTranslationProgress {
    return objects ? { ...counts, objects } : counts;
}
