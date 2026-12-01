// (C) 2026 GoodData Corporation

import {
    type EntitiesApiGetAllEntitiesParametersRequest,
    EntitiesApi_GetAllEntitiesParameters,
    EntitiesApi_SearchEntitiesParameters,
} from "@gooddata/api-client-tiger";
import { InMemoryPaging, ServerPaging } from "@gooddata/sdk-backend-base";
import {
    type IFilterBaseOptions,
    type IParametersQuery,
    type IParametersQueryResult,
    type QueryMethod,
    UnexpectedError,
} from "@gooddata/sdk-backend-spi";
import type { ObjectOrigin } from "@gooddata/sdk-model";

import { convertParameter } from "../../../convertors/fromBackend/ParameterConverter.js";
import { type TigerAuthenticatedCallGuard } from "../../../types/index.js";
import { convertSkippingNotSupported } from "../../../utils/convertSkippingNotSupported.js";
import { buildFilterQuery } from "../../common/filtering.js";
import { buildSortQuery } from "../../common/sorting.js";

// AD and the MAQL editor load all parameters with this page size too.
const BULK_PAGE_SIZE = 2000;

export class ParametersQuery implements IParametersQuery {
    private size = 50;
    private page = 0;
    private filter: IFilterBaseOptions | undefined = undefined;
    private sort: string[] | undefined = undefined;
    private include: EntitiesApiGetAllEntitiesParametersRequest["include"] = undefined;
    private origin: ObjectOrigin | undefined = undefined;
    private method: QueryMethod = "GET";

    constructor(
        public readonly authCall: TigerAuthenticatedCallGuard,
        private requestParameters: EntitiesApiGetAllEntitiesParametersRequest,
    ) {}

    withSize(size: number): IParametersQuery {
        this.size = size;
        return this;
    }

    withPage(page: number): IParametersQuery {
        this.page = page;
        return this;
    }

    withFilter(filter: IFilterBaseOptions): IParametersQuery {
        this.filter = filter;
        return this;
    }

    withSorting(sort: string[]): IParametersQuery {
        this.sort = sort;
        return this;
    }

    withInclude(include: string[]): IParametersQuery {
        this.include = include as EntitiesApiGetAllEntitiesParametersRequest["include"];
        return this;
    }

    withOrigin(origin: ObjectOrigin): IParametersQuery {
        this.origin = origin;
        return this;
    }

    withMethod(method: QueryMethod): IParametersQuery {
        this.method = method;
        return this;
    }

    async query(): Promise<IParametersQueryResult> {
        // Read before the first await, so changing or reusing the builder can't affect this query.
        const { requestParameters, page, size, sort, include, origin, method } = this;
        const { isHidden, certification, ...filter } = this.filter ?? {};

        // The API can't filter by `isHidden` or `certification`, and no parameter is hidden or certified.
        if (isHidden === true || certification) {
            return new InMemoryPaging([], size, page * size);
        }
        const filterQuery = buildFilterQuery(filter);

        // All pages load up front: skipping unknown types per page would break the offsets and totalCount.
        const firstPage = await ServerPaging.for(
            async ({ limit, offset, totalCount }) => {
                const metaInclude: EntitiesApiGetAllEntitiesParametersRequest["metaInclude"] =
                    totalCount === undefined ? (["page"] as const) : undefined;

                const { data } = await this.authCall((client) => {
                    if (method === "POST") {
                        return EntitiesApi_SearchEntitiesParameters(client.axios, client.basePath, {
                            workspaceId: requestParameters.workspaceId,
                            origin,
                            entitySearchBody: {
                                sort: buildSortQuery(sort),
                                filter: filterQuery,
                                include,
                                metaInclude,
                                page: {
                                    index: offset / limit,
                                    size: limit,
                                },
                            },
                        });
                    }

                    return EntitiesApi_GetAllEntitiesParameters(client.axios, client.basePath, {
                        ...requestParameters,
                        sort,
                        filter: filterQuery,
                        include,
                        metaInclude,
                        origin,
                        size: limit,
                        page: offset / limit,
                    });
                });

                const total = data.meta?.page?.totalElements ?? totalCount;
                if (total === undefined) {
                    throw new UnexpectedError("The parameters response has no total count.");
                }
                return {
                    items: convertSkippingNotSupported(
                        data.data,
                        (parameter) => convertParameter(parameter, data.included),
                        "Parameter",
                    ),
                    totalCount: total,
                };
            },
            BULK_PAGE_SIZE,
            0,
        );
        return new InMemoryPaging(await firstPage.all(), size, page * size);
    }
}
