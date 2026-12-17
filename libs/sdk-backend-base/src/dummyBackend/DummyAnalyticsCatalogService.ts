// (C) 2025-2026 GoodData Corporation

import type {
    IAnalyticsCatalogCreatedBy,
    IAnalyticsCatalogGenerateDescriptionRequest,
    IAnalyticsCatalogGenerateDescriptionResponse,
    IAnalyticsCatalogGenerateTitleRequest,
    IAnalyticsCatalogGenerateTitleResponse,
    IAnalyticsCatalogService,
    IAnalyticsCatalogTags,
} from "@gooddata/sdk-backend-spi";

/**
 * Dummy Analytics catalog service.
 * @internal
 */
export class DummyAnalyticsCatalogService implements IAnalyticsCatalogService {
    async generateDescription(
        _request: IAnalyticsCatalogGenerateDescriptionRequest,
    ): Promise<IAnalyticsCatalogGenerateDescriptionResponse> {
        return {
            description: "",
            note: "",
        };
    }

    async generateTitle(
        _request: IAnalyticsCatalogGenerateTitleRequest,
    ): Promise<IAnalyticsCatalogGenerateTitleResponse> {
        return {
            title: "",
            note: "",
        };
    }

    async getTags(): Promise<IAnalyticsCatalogTags> {
        return { tags: ["Test"] };
    }

    async getCreatedBy(): Promise<IAnalyticsCatalogCreatedBy> {
        return {
            reasoning: "",
            users: [],
        };
    }
}
