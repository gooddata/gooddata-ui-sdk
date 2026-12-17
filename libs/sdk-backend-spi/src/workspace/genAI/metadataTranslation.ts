// (C) 2026 GoodData Corporation

/**
 * Status of a metadata translation job.
 *
 * @remarks
 * QUEUED while the job waits, RUNNING while the texts are translated. PREVIEW while the draft waits for a
 * review; every job that translates ends there. COMPLETED (the draft was applied), CANCELLED and FAILED are final.
 *
 * @internal
 */
export type MetadataTranslationJobStatus =
    | "QUEUED"
    | "RUNNING"
    | "PREVIEW"
    | "COMPLETED"
    | "CANCELLED"
    | "FAILED";

/**
 * Why a metadata translation job failed.
 * @internal
 */
export type MetadataTranslationFailure =
    | "TRANSLATION_FAILED"
    | "TRANSLATION_UNAVAILABLE"
    | "GOODDATA_AI_REQUIRED"
    | "PLANNING_FAILED";

/**
 * Objects of one type in a metadata translation job.
 * @internal
 */
export interface IMetadataTranslationObjectProgress {
    /**
     * The object type, for example metric or analyticalDashboard.
     */
    objectType: string;
    total: number;
    /**
     * Objects whose texts are all translated or skipped.
     */
    done: number;
}

/**
 * Text counts of a metadata translation job by their state.
 * @internal
 */
export interface IMetadataTranslationProgress {
    total: number;
    /**
     * Texts that are not translated yet.
     */
    pending: number;
    translated: number;
    /**
     * Translated texts that the AI review flagged. They need a review.
     */
    ambiguous: number;
    /**
     * Texts left untranslated, each with a reason.
     */
    skipped: number;
    /**
     * Objects by type. One object has a title, a description and tags, so it has several texts.
     * Undefined when the backend does not count objects.
     */
    objects?: IMetadataTranslationObjectProgress[];
}

/**
 * One language of one workspace, translated by AI.
 * @internal
 */
export interface IMetadataTranslationJob {
    id: string;
    language: string;
    status: MetadataTranslationJobStatus;
    overwrite: boolean;
    /**
     * Applying the draft switches the workspace's metadata language to it.
     */
    switchMetadataLocale: boolean;
    progress: IMetadataTranslationProgress;
    /**
     * Set only for a FAILED job.
     */
    failureReason?: MetadataTranslationFailure;
    createdAt: string;
    startedAt?: string;
    finishedAt?: string;
}

/**
 * State of one text of a metadata translation job.
 * @internal
 */
export type MetadataTranslationTextStatus = "PENDING" | "TRANSLATED" | "AMBIGUOUS" | "SKIPPED";

/**
 * One text of a metadata translation job.
 * @internal
 */
export interface IMetadataTranslationText {
    id: number;
    objectType: string;
    objectId: string;
    objectTitle?: string;
    field: "TITLE" | "DESCRIPTION" | "TAG" | "FREE_FORM";
    /**
     * Position of a tag among the tags of the object.
     */
    tagIndex: number;
    /**
     * JSON path of a free-form text in the object.
     */
    jsonPath?: string;
    sourceText: string;
    status: MetadataTranslationTextStatus;
    /**
     * Translation that applying the draft writes. Undefined for a skipped text.
     */
    translation?: string;
    /**
     * Wording that the AI review proposes for an ambiguous text. The draft keeps the translation; a reviewer
     * takes the suggestion over through an export and an import.
     */
    suggestion?: string;
    /**
     * Why the text needs a review: an ambiguity category, a skip reason, EDITED, SKIPPED_BY_REVIEWER,
     * SOURCE_CHANGED or TAGS_INCOMPLETE.
     */
    reasonCode?: string;
    reason?: string;
}

/**
 * Texts of a job in PREVIEW.
 * @internal
 */
export interface IMetadataTranslationReview {
    /**
     * The texts that need attention first (ambiguous, skipped, changed), then the clean ones.
     * The list is limited in length; the export holds every text.
     */
    texts: IMetadataTranslationText[];
    /**
     * All texts in the review, including those the list leaves out.
     */
    total: number;
}

/**
 * Request to translate the metadata of a workspace.
 * @internal
 */
export interface IMetadataTranslationRequest {
    /**
     * Languages with a region or a script, for example de-DE. One job runs per language.
     */
    languages: string[];
    /**
     * Translate also the texts that already have a translation.
     */
    overwrite?: boolean;
    /**
     * Language for the explanations of ambiguous or skipped texts.
     */
    uiLocale?: string;
    /**
     * One of the languages. Applying its draft switches the workspace's metadata language to it.
     */
    metadataLocale?: string;
}

/**
 * Translates the metadata of a workspace with AI, and reviews and saves the result.
 * @internal
 */
export interface IMetadataTranslationService {
    startJobs(request: IMetadataTranslationRequest): Promise<IMetadataTranslationJob[]>;
    /**
     * The jobs of the workspace, newest first.
     */
    getJobs(): Promise<IMetadataTranslationJob[]>;
    getJob(jobId: string): Promise<IMetadataTranslationJob>;
    /**
     * Stops a queued or running job, or discards the draft of a job in PREVIEW.
     */
    cancelJob(jobId: string): Promise<IMetadataTranslationJob>;
    getReview(jobId: string): Promise<IMetadataTranslationReview>;
    /**
     * Applies the draft of a job in PREVIEW to the workspace and completes the job.
     */
    saveJob(jobId: string): Promise<IMetadataTranslationJob>;
    /**
     * Writes the translations of an XLIFF document to the workspace, for example a draft that a reviewer
     * checked after an export. The language comes from the document. It changes no job. A draft that waits
     * for review holds its language and the backend refuses the upload: discard the draft first with
     * {@link IMetadataTranslationService.cancelJob}.
     */
    importXliff(xliff: string): Promise<void>;
    /**
     * The current translations of a language in the workspace, as an XLIFF document.
     */
    getTranslationsXliff(language: string): Promise<string>;
    /**
     * The translations of the job's language with its drafts in place, as an XLIFF document.
     */
    getDraftXliff(jobId: string): Promise<string>;
    /**
     * Every text of the job with its draft, status and review notes, as a CSV document.
     */
    getDraftCsv(jobId: string): Promise<string>;
}
