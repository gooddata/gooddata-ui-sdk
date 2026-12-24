// (C) 2024-2026 GoodData Corporation

import { MetadataUtilities } from "@gooddata/api-client-tiger";
import {
    EntitiesApi_GetAllEntitiesNotificationChannelIdentifiers,
    EntitiesApi_GetAllEntitiesNotificationChannels,
} from "@gooddata/api-client-tiger/endpoints/entitiesObjects";
import { ServerPaging } from "@gooddata/sdk-backend-base";
import {
    type INotificationChannelIdentifiersQueryResult,
    type INotificationChannelsQuery,
    type INotificationChannelsQueryResult,
} from "@gooddata/sdk-backend-spi";
import {
    type INotificationChannelIdentifier,
    type INotificationChannelMetadataObject,
    type NotificationChannelDestinationType,
} from "@gooddata/sdk-model";

import {
    convertNotificationChannelFromBackend,
    convertNotificationChannelIdentifierFromBackend,
} from "../../convertors/fromBackend/NotificationChannelsConvertor.js";
import { convertNotificationChannelTypesToBackend } from "../../convertors/toBackend/NotificationChannelsConvertor.js";
import { type TigerAuthenticatedCallGuard } from "../../types/index.js";

const SUPPORTED_DESTINATION_TYPES: NotificationChannelDestinationType[] = ["webhook", "smtp", "inPlatform"];

export class NotificationChannelsQuery implements INotificationChannelsQuery {
    private size = 100;
    private page = 0;
    private filter: { title?: string } = {};
    private sort = {};
    private types: NotificationChannelDestinationType[] = [];
    private totalCount: number | undefined = undefined;

    constructor(public readonly authCall: TigerAuthenticatedCallGuard) {}

    private setTotalCount = (value?: number) => {
        this.totalCount = value;
    };

    withSize(size: number): INotificationChannelsQuery {
        this.size = size;
        return this;
    }

    withPage(page: number): INotificationChannelsQuery {
        this.page = page;
        return this;
    }

    withFilter(filter: { title?: string }): INotificationChannelsQuery {
        this.filter = { ...filter };
        // We need to reset total count whenever filter changes
        this.setTotalCount(undefined);
        return this;
    }

    withSorting(sort: string[]): INotificationChannelsQuery {
        this.sort = { sort };
        return this;
    }

    withTypes(types: NotificationChannelDestinationType[]): INotificationChannelsQuery {
        this.types = types;
        return this;
    }

    query(): Promise<INotificationChannelsQueryResult> {
        return ServerPaging.for(
            async ({ limit, offset }) => {
                /**
                 * For backend performance reasons, we do not want to ask for paging info each time.
                 */
                const metaIncludeObj =
                    this.totalCount === undefined ? { metaInclude: ["page" as const] } : {};

                const filterObj = this.constructFilter();
                if (!filterObj) {
                    return { items: [], totalCount: 0 };
                }

                const items = await this.authCall((client) =>
                    EntitiesApi_GetAllEntitiesNotificationChannels(client.axios, client.basePath, {
                        ...metaIncludeObj,
                        ...filterObj,
                        ...this.sort,
                        size: limit,
                        page: offset / limit,
                    }),
                )
                    .then((res) => MetadataUtilities.filterValidEntities(res.data))
                    .then((data) => {
                        const totalCount = data.meta?.page?.totalElements;
                        if (!(totalCount === null || totalCount === undefined)) {
                            this.setTotalCount(totalCount);
                        }
                        return data.data.flatMap((channel) => {
                            const convertedChannel = convertNotificationChannelFromBackend(channel);
                            if (convertedChannel) {
                                return [convertedChannel];
                            }
                            return [];
                        });
                    });

                return { items, totalCount: this.totalCount! };
            },
            this.size,
            this.page * this.size,
        );
    }

    async queryAll(): Promise<INotificationChannelMetadataObject[]> {
        const firstQuery = await this.query();
        return firstQuery.all();
    }

    queryIdentifiers(): Promise<INotificationChannelIdentifiersQueryResult> {
        return ServerPaging.for(
            async ({ limit, offset }) => {
                /**
                 * For backend performance reasons, we do not want to ask for paging info each time.
                 */
                const metaIncludeObj =
                    this.totalCount === undefined ? { metaInclude: ["page" as const] } : {};

                const filterObj = this.constructFilter();
                if (!filterObj) {
                    return { items: [], totalCount: 0 };
                }

                const items = await this.authCall((client) =>
                    EntitiesApi_GetAllEntitiesNotificationChannelIdentifiers(client.axios, client.basePath, {
                        ...metaIncludeObj,
                        ...filterObj,
                        ...this.sort,
                        size: limit,
                        page: offset / limit,
                    }),
                )
                    .then((res) => res.data)
                    .then((data) => {
                        const totalCount = data.meta?.page?.totalElements;
                        if (!(totalCount === null || totalCount === undefined)) {
                            this.setTotalCount(totalCount);
                        }
                        return data.data.flatMap((channel) => {
                            const converted = convertNotificationChannelIdentifierFromBackend(channel);
                            return converted ? [converted] : [];
                        });
                    });

                return { items, totalCount: this.totalCount! };
            },
            this.size,
            this.page * this.size,
        );
    }

    async queryAllIdentifiers(): Promise<INotificationChannelIdentifier[]> {
        const firstQuery = await this.queryIdentifiers();
        return firstQuery.all();
    }

    /**
     * The query parameters for the requested types, or undefined when no requested type reaches the
     * backend. Asking for such a type must not send a request without a type filter, because the
     * backend would answer with every type instead of none.
     */
    private constructFilter = (): { filter: string } | undefined => {
        const andFilters: string[] = [];
        const orFilters: string[] = [];

        if (this.filter.title) {
            andFilters.push(`title=containsic=${this.filter.title}`); // contains + ignore case
        }

        // Ask only for the supported types. Filtering the results instead breaks server paging.
        const types = this.types.length > 0 ? this.types : SUPPORTED_DESTINATION_TYPES;
        convertNotificationChannelTypesToBackend(types).forEach((type) => {
            orFilters.push(`destinationType==${type}`);
        });

        if (orFilters.length === 0) {
            return undefined;
        }

        const allFiltersString = andFilters.length > 0 ? `(${andFilters.join(" and ")})` : "";
        const orFiltersString = `(${orFilters.join(" or ")})`;

        return { filter: [allFiltersString, orFiltersString].filter(Boolean).join(";") };
    };
}
