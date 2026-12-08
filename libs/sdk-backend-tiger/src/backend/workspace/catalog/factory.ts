// (C) 2019-2026 GoodData Corporation

import { MetadataUtilities, ValidateRelationsHeader } from "@gooddata/api-client-tiger";
import {
    EntitiesApi_GetAllEntitiesComputedAttributes,
    EntitiesApi_GetAllEntitiesFacts,
    EntitiesApi_GetAllEntitiesMetrics,
} from "@gooddata/api-client-tiger/endpoints/entitiesObjects";
import {
    DefaultWorkspaceCatalogTypes,
    type IWorkspaceCatalog,
    type IWorkspaceCatalogFactory,
    type IWorkspaceCatalogFactoryOptions,
} from "@gooddata/sdk-backend-spi";
import {
    type CatalogItem,
    type CatalogItemType,
    type ICatalogComputedAttribute,
    type ICatalogFact,
    type ICatalogGroup,
    type ICatalogMeasure,
    type IGroupableCatalogItemBase,
    type IdentifierRef,
    type ObjRef,
    isCatalogAttribute,
    isCatalogComputedAttribute,
    isCatalogFact,
    isCatalogMeasure,
} from "@gooddata/sdk-model";
import { _sortBy, _uniqBy } from "@gooddata/util";

import {
    convertComputedAttributeToCatalogItem,
    convertFact,
    convertMeasure,
} from "../../../convertors/fromBackend/CatalogConverter.js";
import { type TigerAuthenticatedCallGuard } from "../../../types/index.js";

import { TigerWorkspaceCatalog } from "./catalog.js";
import { loadAttributesAndDateDatasetsAndHierarchies } from "./datasetLoader.js";
import { addRsqlFilterToParams, rsqlAnd, searchToRsqlFilter, tagsToRsqlFilter } from "./rsqlFilter.js";

/**
 * Page size of the entity requests that load a catalog, unless the caller sets one.
 *
 * A large catalog with the general default of 250 needs many requests. Behind a proxy that forces
 * HTTP/1.1, they occupy the few connections the browser opens and delay the other requests.
 */
export const DefaultCatalogPageSize = 1000;

export class TigerWorkspaceCatalogFactory implements IWorkspaceCatalogFactory {
    constructor(
        private readonly authCall: TigerAuthenticatedCallGuard,
        public readonly workspace: string,
        public readonly options: IWorkspaceCatalogFactoryOptions = {
            types: [...DefaultWorkspaceCatalogTypes],
            excludeTags: [],
            includeTags: [],
            loadGroups: true,
        },
        private readonly signal?: AbortSignal,
    ) {}

    public withSignal(signal: AbortSignal): IWorkspaceCatalogFactory {
        return new TigerWorkspaceCatalogFactory(this.authCall, this.workspace, this.options, signal);
    }

    public withPageSize(pageSize: number): IWorkspaceCatalogFactory {
        return this.withOptions({
            pageSize,
        });
    }

    public withOptions = (options: Partial<IWorkspaceCatalogFactoryOptions>): IWorkspaceCatalogFactory => {
        const newOptions = {
            ...this.options,
            ...options,
        };
        return new TigerWorkspaceCatalogFactory(this.authCall, this.workspace, newOptions, this.signal);
    };

    public forDataset = (dataset: ObjRef): IWorkspaceCatalogFactory => {
        return this.withOptions({
            dataset,
        });
    };

    public forTypes = (types: CatalogItemType[]): IWorkspaceCatalogFactory => {
        return this.withOptions({
            types,
        });
    };

    public includeTags = (tags: ObjRef[]): IWorkspaceCatalogFactory => {
        return this.withOptions({
            includeTags: tags,
        });
    };

    public excludeTags = (tags: ObjRef[]): IWorkspaceCatalogFactory => {
        return this.withOptions({
            excludeTags: tags,
        });
    };

    public withGroups(loadGroups: boolean): IWorkspaceCatalogFactory {
        return this.withOptions({
            loadGroups,
        });
    }

    private get pageSize(): number {
        return this.options.pageSize ?? DefaultCatalogPageSize;
    }

    public load = async (): Promise<IWorkspaceCatalog> => {
        const promises: Promise<CatalogItem[]>[] = [];

        if (this.options.types.includes("measure")) {
            promises.push(this.loadMeasures());
        }
        if (this.options.types.includes("fact")) {
            promises.push(this.loadFacts());
        }
        if (this.options.types.includes("computedAttribute")) {
            promises.push(this.loadComputedAttributes());
        }

        const includeAttributes = this.options.types.includes("attribute");
        const includeDateDatasets = this.options.types.includes("dateDataset");
        const includeAttributeHierarchies = this.options.types.includes("attributeHierarchy");
        if (includeAttributes || includeDateDatasets) {
            promises.push(
                this.loadAttributesAndDatesAndHierarchies(
                    includeAttributes,
                    includeDateDatasets,
                    includeAttributeHierarchies,
                ),
            );
        }

        const loadersResults = await Promise.all(promises);

        const catalogItems: CatalogItem[] = _sortBy(loadersResults.flat(), (item) =>
            this.getCatalogItemSortingKey(item)?.toUpperCase(),
        );

        const groups = this.extractGroups(catalogItems);

        return new TigerWorkspaceCatalog(this.authCall, this.workspace, groups, catalogItems, this.options);
    };

    private getCatalogItemSortingKey = (item: CatalogItem) => {
        if (isCatalogAttribute(item)) {
            return item.attribute.title;
        }
        if (isCatalogFact(item)) {
            return item.fact.title;
        }
        if (isCatalogMeasure(item)) {
            return item.measure.title;
        }
        if (isCatalogComputedAttribute(item)) {
            return item.computedAttribute.title;
        }
        return undefined;
    };

    private loadAttributesAndDatesAndHierarchies = async (
        loadAttributes: boolean,
        loadDateDataSets: boolean,
        loadAttributeHierarchies: boolean,
    ): Promise<CatalogItem[]> => {
        const rsqlTagFilter = tagsToRsqlFilter(this.options);
        const rsqlSearchFilter = searchToRsqlFilter(this.options);

        return this.authCall((client) =>
            loadAttributesAndDateDatasetsAndHierarchies(
                client,
                this.workspace,
                rsqlAnd(rsqlTagFilter, rsqlSearchFilter),
                loadAttributes,
                loadDateDataSets,
                loadAttributeHierarchies,
                this.signal,
                this.pageSize,
            ),
        );
    };

    private loadMeasures = async (): Promise<ICatalogMeasure[]> => {
        const rsqlTagFilter = tagsToRsqlFilter(this.options);
        const rsqlSearchFilter = searchToRsqlFilter(this.options);
        const params = addRsqlFilterToParams(
            {
                workspaceId: this.workspace,
                // opt-in: `metaInclude=permissions` on this endpoint is not understood by older
                // backends, so it must stay off unless the caller explicitly asks for it
                ...(this.options.loadPermissions ? { metaInclude: ["permissions" as const] } : {}),
            },
            rsqlAnd(rsqlTagFilter, rsqlSearchFilter),
        );

        const measures = await this.authCall((client) => {
            return MetadataUtilities.getAllPagesOfParallel(
                client,
                EntitiesApi_GetAllEntitiesMetrics,
                params,
                {
                    headers: ValidateRelationsHeader,
                    signal: this.signal,
                    params: {
                        size: this.pageSize,
                    },
                },
            )
                .then(MetadataUtilities.mergeEntitiesResults)
                .then(MetadataUtilities.filterValidEntities);
        });

        return measures.data.map((measure) => convertMeasure(measure, measures.included));
    };

    private loadFacts = async (): Promise<ICatalogFact[]> => {
        const rsqlTagFilter = tagsToRsqlFilter(this.options);
        const rsqlSearchFilter = searchToRsqlFilter(this.options);
        const params = addRsqlFilterToParams(
            { workspaceId: this.workspace },
            rsqlAnd(rsqlTagFilter, rsqlSearchFilter),
        );

        const facts = await this.authCall((client) => {
            return MetadataUtilities.getAllPagesOf(client, EntitiesApi_GetAllEntitiesFacts, params, {
                signal: this.signal,
                params: {
                    size: this.pageSize,
                },
            }).then(MetadataUtilities.mergeEntitiesResults);
        });

        return facts.data.map(convertFact);
    };

    private loadComputedAttributes = async (): Promise<ICatalogComputedAttribute[]> => {
        const rsqlTagFilter = tagsToRsqlFilter(this.options);
        const rsqlSearchFilter = searchToRsqlFilter(this.options);
        const params = addRsqlFilterToParams(
            { workspaceId: this.workspace },
            rsqlAnd(rsqlTagFilter, rsqlSearchFilter),
        );

        const computedAttributes = await this.authCall((client) => {
            return MetadataUtilities.getAllPagesOf(
                client,
                EntitiesApi_GetAllEntitiesComputedAttributes,
                params,
                {
                    signal: this.signal,
                    params: {
                        size: this.pageSize,
                    },
                },
            ).then(MetadataUtilities.mergeEntitiesResults);
        });

        return computedAttributes.data.map((computedAttribute) =>
            convertComputedAttributeToCatalogItem(computedAttribute, computedAttributes.included),
        );
    };

    // Groups are collected from all catalog entities.
    // There is no separate endpoint for the tags anymore.
    private extractGroups(catalogItems: CatalogItem[]): ICatalogGroup[] {
        const groupableItems = catalogItems.filter(
            (item) => item.type !== "dateDataset" && item.type !== "attributeHierarchy",
        );
        const allTags = groupableItems.flatMap((item): ICatalogGroup[] => {
            return (item as IGroupableCatalogItemBase).groups.map((tag) => ({
                title: (tag as IdentifierRef).identifier,
                tag: tag,
            }));
        });
        return _uniqBy(allTags, (tag) => tag.title);
    }
}
