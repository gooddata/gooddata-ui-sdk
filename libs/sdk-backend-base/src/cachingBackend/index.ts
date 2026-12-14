// (C) 2007-2026 GoodData Corporation

import stringify from "json-stable-stringify";
import { LRUCache } from "lru-cache";
import SparkMD5 from "spark-md5";
import { invariant } from "ts-invariant";

import {
    type AnalyticsAsCodeDocument,
    type AutomationFilterType,
    type AutomationRawExportExecutions,
    type AutomationType,
    type IAnalyticalBackend,
    type IAnalyticsAsCodeDeployOptions,
    type IAttributeWithReferences,
    type IAutomationsQuery,
    type IAutomationsQueryResult,
    type IBackendCapabilities,
    type ICollectionItemsConfig,
    type ICollectionItemsResult,
    type IConnectedAttributesOptions,
    type IDataView,
    type IElementsQuery,
    type IElementsQueryAttributeFilter,
    type IElementsQueryFactory,
    type IElementsQueryOptions,
    type IElementsQueryResult,
    type IExecutionFactory,
    type IExecutionResult,
    type IForecastConfig,
    type IForecastResult,
    type IGeoAsset,
    type IGeoAssetOptions,
    type IGeoService,
    type IGeoStyleListItem,
    type IGeoStyleParams,
    type IGeoStyleSpecification,
    type IGetAutomationOptions,
    type IGetAutomationsOptions,
    type IGetAutomationsQueryOptions,
    type IGetComputedAttributeOptions,
    type IGetInsightOptions,
    type IMeasureExpressionToken,
    type IMeasureReferencing,
    type IObjectPermissionsObject,
    type IOrganizationExportTemplatesService,
    type IOutliersConfig,
    type IOutliersResult,
    type IPreparedExecution,
    type ISecuritySettingsService,
    type IUserSettingsService,
    type IUserWorkspaceSettings,
    type IWorkspaceAnalyticsAsCodeService,
    type IWorkspaceAttributesService,
    type IWorkspaceAutomationService,
    type IWorkspaceCatalog,
    type IWorkspaceCatalogFactory,
    type IWorkspaceCatalogFactoryOptions,
    type IWorkspaceComputedAttributesService,
    type IWorkspaceDatasetsService,
    type IWorkspaceExportTemplatesService,
    type IWorkspaceFactsService,
    type IWorkspaceInsightsService,
    type IWorkspaceMeasuresService,
    type IWorkspaceObjectPermissionsService,
    type IWorkspaceSettings,
    type IWorkspaceSettingsService,
    type ValidationContext,
    isAbortError,
} from "@gooddata/sdk-backend-spi";
import {
    type DashboardFiltersApplyMode,
    type IAbsoluteDateFilter,
    type IAbsoluteGranularityDateFilter,
    type IActiveCalendars,
    type IAiRateLimit,
    type IAlertDefault,
    type IAttributeDisplayFormMetadataObject,
    type IAttributeElement,
    type IAttributeMetadataObject,
    type IAutomationMetadataObject,
    type IAutomationMetadataObjectDefinition,
    type IComputedAttributeMetadataObject,
    type IComputedAttributeMetadataObjectDefinition,
    type IDataSetMetadataObject,
    type IDateFormatOverrideSetting,
    type IDefaultExportTemplate,
    type IExecutionDefinition,
    type IExportTemplate,
    type IExportTemplateDefinition,
    type IFactMetadataObject,
    type IFiscalYear,
    type IGeoJsonFeature,
    type IGranularAccessGrantee,
    type IInsight,
    type IInsightDefinitionWithOptionalIdentity,
    type IMeasure,
    type IMeasureDefinitionType,
    type IMetadataObject,
    type IMetadataObjectBase,
    type IMetadataObjectIdentity,
    type IMetricFormatOverrideSetting,
    type IObjectCertificationWrite,
    type IParameterizedDateFilter,
    type IRelativeDateFilter,
    type ISeparators,
    type ObjRef,
    type ObjectType,
    areObjRefsEqual,
    geoFeatureId,
    idRef,
    isIdentifierRef,
    isUriRef,
    serializeObjRef,
    uriRef,
} from "@gooddata/sdk-model";
import { _compact, _partition } from "@gooddata/util";

import { DecoratedWorkspaceAttributesService } from "../decoratedBackend/attributes.js";
import {
    DecoratedAutomationsQuery,
    DecoratedWorkspaceAutomationsService,
} from "../decoratedBackend/automations.js";
import { DecoratedWorkspaceCatalogFactory } from "../decoratedBackend/catalog.js";
import { DecoratedWorkspaceComputedAttributesService } from "../decoratedBackend/computedAttributes.js";
import { DecoratedWorkspaceDatasetsService } from "../decoratedBackend/datasets.js";
import { DecoratedElementsQuery, DecoratedElementsQueryFactory } from "../decoratedBackend/elements.js";
import {
    DecoratedDataView,
    DecoratedExecutionFactory,
    DecoratedExecutionResult,
    DecoratedPreparedExecution,
    type PreparedExecutionWrapper,
} from "../decoratedBackend/execution.js";
import { DecoratedWorkspaceFactsService } from "../decoratedBackend/facts.js";
import { decoratedBackend } from "../decoratedBackend/index.js";
import { DecoratedWorkspaceInsightsService } from "../decoratedBackend/insights.js";
import { DecoratedWorkspaceMeasuresService } from "../decoratedBackend/measures.js";
import { DecoratedWorkspaceObjectPermissionsService } from "../decoratedBackend/objectPermissions.js";
import { DecoratedOrganizationExportTemplatesService } from "../decoratedBackend/organizationExportTemplates.js";
import { DecoratedSecuritySettingsService } from "../decoratedBackend/securitySettings.js";
import {
    type AnalyticsAsCodeDecoratorFactory,
    type AttributesDecoratorFactory,
    type AutomationsDecoratorFactory,
    type CatalogDecoratorFactory,
    type ComputedAttributesDecoratorFactory,
    type DatasetsDecoratorFactory,
    type ExecutionDecoratorFactory,
    type FactsDecoratorFactory,
    type GeoDecoratorFactory,
    type InsightsDecoratorFactory,
    type MeasuresDecoratorFactory,
    type ObjectPermissionsDecoratorFactory,
    type OrganizationExportTemplatesDecoratorFactory,
    type SecuritySettingsDecoratorFactory,
    type UserSettingsDecoratorFactory,
    type WorkspaceExportTemplatesDecoratorFactory,
    type WorkspaceSettingsDecoratorFactory,
} from "../decoratedBackend/types.js";
import { DecoratedUserSettingsService } from "../decoratedBackend/userSettings.js";
import { DecoratedWorkspaceExportTemplatesService } from "../decoratedBackend/workspaceExportTemplates.js";
import { DecoratedWorkspaceSettingsService } from "../decoratedBackend/workspaceSettings.js";
import { mergeBbox } from "../toolkit/geoItems.js";
import { InMemoryPaging } from "../toolkit/paging.js";

//
// Supporting types
//

type ExecutionCacheEntry = {
    result: Promise<IExecutionResult>;
};

type CatalogCacheEntry = {
    catalogForOptions: LRUCache<string, Promise<IWorkspaceCatalog>>;
};

type SecuritySettingsCacheEntry = {
    valid: LRUCache<string, Promise<boolean>>;
};

type AttributeCacheEntry = {
    displayForms: LRUCache<string, Promise<IAttributeDisplayFormMetadataObject>>;
    attributesByDisplayForms: LRUCache<string, Promise<IAttributeMetadataObject>>;
    attributes: LRUCache<string, Promise<IAttributeMetadataObject | undefined>>;
    commonAttributes: LRUCache<string, Promise<ObjRef[]>>;
    commonAttributesBatch: LRUCache<string, Promise<ObjRef[][]>>;
    connectedAttributes: LRUCache<string, Promise<ObjRef[]>>;
    attributeElementResults?: LRUCache<string, Promise<IElementsQueryResult>>;
    completeAttributeElements?: LRUCache<string, CompleteAttributeElements>;
    dataSetsMeta: LRUCache<string, Promise<IMetadataObject>>;
    // keyed by display-form identifier; holds in-flight/settled getAttributesWithReferences results so
    // concurrent callers for the same display form share a single underlying bulk request (in-flight dedupe)
    attributesWithReferences: LRUCache<string, Promise<IAttributeWithReferences | undefined>>;
    // keyed by the SERIALIZED ref, so a computed attribute can never collide with a label or an
    // attribute that happens to share its identifier - unlike the identifier-keyed maps above
    computedAttributes: LRUCache<string, Promise<IComputedAttributeMetadataObject>>;
    // keyed by the serialized ref, same collision reasoning as computedAttributes above
    computedAttributeExpressionTokens: LRUCache<string, Promise<IMeasureExpressionToken[]>>;
};

/**
 * An element list that the backend returned in full, kept so that a later search over the same elements can be
 * answered locally. The cacheId is the one the backend issued for that result.
 */
type CompleteAttributeElements = {
    items: IAttributeElement[];
    cacheId?: string;
    /**
     * Number format of the element values the backend stated for the result, kept so that a locally
     * answered query carries it the same way a backend-answered one does.
     */
    numberFormat?: string;
};

type AutomationCacheEntry = {
    automations: LRUCache<string, Promise<IAutomationMetadataObject[]>>;
    queries: LRUCache<string, Promise<IAutomationsQueryResult>>;
};

type InsightsCacheEntry = {
    insights: LRUCache<string, Promise<IInsight>>;
};

type FactsCacheEntry = {
    facts: LRUCache<string, Promise<IFactMetadataObject>>;
    factDatasetsMeta: LRUCache<string, Promise<IMetadataObject>>;
};

type MeasureCacheEntry = {
    expressionTokens: LRUCache<string, Promise<IMeasureExpressionToken[]>>;
    referencingObjects: LRUCache<string, Promise<IMeasureReferencing>>;
};

type DatasetCacheEntry = {
    datasets: LRUCache<string, Promise<IDataSetMetadataObject>>;
};

type CollectionItemsCacheEntry = {
    values: LRUCache<string, IGeoJsonFeature[]>;
    bbox?: number[];
    type?: string;
};

type CollectionItemsCache = LRUCache<string, CollectionItemsCacheEntry>;

type WorkspaceSettingsCacheEntry = {
    userWorkspaceSettings: LRUCache<string, Promise<IUserWorkspaceSettings>>;
    workspaceSettings: LRUCache<string, Promise<IWorkspaceSettings>>;
};

type GeoCacheEntry = {
    stylesByParams: LRUCache<string, Promise<IGeoStyleSpecification>>;
    defaultStyleSpriteIcons?: Promise<string[]>;
    stylesList?: Promise<IGeoStyleListItem[]>;
};

type CachingContext = {
    caches: {
        execution?: LRUCache<string, ExecutionCacheEntry>;
        workspaceCatalogs?: LRUCache<string, CatalogCacheEntry>;
        securitySettings?: LRUCache<string, SecuritySettingsCacheEntry>;
        workspaceAttributes?: LRUCache<string, AttributeCacheEntry>;
        workspaceAutomations?: LRUCache<string, AutomationCacheEntry>;
        workspaceInsights?: LRUCache<string, InsightsCacheEntry>;
        workspaceFacts?: LRUCache<string, FactsCacheEntry>;
        workspaceMeasures?: LRUCache<string, MeasureCacheEntry>;
        workspaceDatasets?: LRUCache<string, DatasetCacheEntry>;
        organizationExportTemplates?: LRUCache<string, Promise<IExportTemplate[]>>;
        workspaceExportTemplates?: LRUCache<string, Promise<IExportTemplate[]>>;
        workspaceSettings?: LRUCache<string, WorkspaceSettingsCacheEntry>;
        geo?: GeoCacheEntry;
    };
    config: CachingConfiguration;
    capabilities: IBackendCapabilities;
};

//
// Execution caching
//

class WithExecutionCaching extends DecoratedPreparedExecution {
    constructor(
        decorated: IPreparedExecution,
        private readonly ctx: CachingContext,
    ) {
        super(decorated);
    }

    public override execute = async (): Promise<IExecutionResult> => {
        const cacheKey = this.fingerprint();
        const cache = this.ctx.caches.execution!;
        let cacheEntry = cache.get(cacheKey);
        // We need to delete the execution cache entry also if the result is cancelled,
        // to avoid 404 on result next time it's called
        // because cancel token provided from the backend was already used and we need
        // to retrieve the new one.
        const deleteExecutionCacheEntry = () => {
            cache.delete(cacheKey);
        };

        // If there is no cache entry and abort signal is provided,
        // we need cache execution only after successful resolution,
        // because running execution can be cancelled.
        if (this.signal) {
            if (!cacheEntry || this.signal.aborted) {
                try {
                    const result = await super.execute().then((res) => {
                        return new WithExecutionResultCaching(
                            res,
                            this.createNew,
                            this.ctx,
                            deleteExecutionCacheEntry,
                        );
                    });

                    cacheEntry = { result: Promise.resolve(result) };
                    cache.set(cacheKey, cacheEntry);
                } catch (e) {
                    deleteExecutionCacheEntry();
                    throw e;
                }
            } else {
                // In case of cache hit, we need to replace the signal in the result
                // because the signal might have changed since the result was cached
                const result = await cacheEntry.result;
                const resultWithCurrentSignal = result.withSignal(this.signal);
                cache.set(cacheKey, { result: Promise.resolve(resultWithCurrentSignal) });
                return new DefinitionSanitizingExecutionResult(
                    resultWithCurrentSignal,
                    this.createNew,
                    this.definition,
                );
            }
        } else {
            if (!cacheEntry) {
                const result = super
                    .execute()
                    .then((res) => {
                        return new WithExecutionResultCaching(
                            res,
                            this.createNew,
                            this.ctx,
                            deleteExecutionCacheEntry,
                        );
                    })
                    .catch((e) => {
                        deleteExecutionCacheEntry();
                        throw e;
                    });

                cacheEntry = { result };
                cache.set(cacheKey, cacheEntry);
            }
        }

        return new DefinitionSanitizingExecutionResult(
            await cacheEntry.result,
            this.createNew,
            this.definition,
        );
    };

    protected createNew = (decorated: IPreparedExecution): IPreparedExecution => {
        return new WithExecutionCaching(decorated, this.ctx);
    };
}

/**
 * This DataView decorator makes sure that definition used in it is the same as the definition in the result.
 *
 * See the usage of this class in {@link DefinitionSanitizingExecutionResult} for more.
 */
class DefinitionSanitizingDataView extends DecoratedDataView {
    constructor(decorated: IDataView, result: IExecutionResult) {
        super(decorated, result);
        this.definition = result.definition;
    }
}

class WithCollectionItemsCachingDataView extends DecoratedDataView {
    constructor(
        decorated: IDataView,
        private readonly collectionItemsCache: CollectionItemsCache,
        private readonly maxValuesPerFilter: number,
    ) {
        super(decorated);
    }

    public override async readCollectionItems(
        config: ICollectionItemsConfig,
    ): Promise<ICollectionItemsResult> {
        const values = config.values?.filter((value): value is string => Boolean(value));
        if (!values?.length) {
            return super.readCollectionItems(config);
        }

        const normalizedValues = Array.from(new Set(values));
        const filterKey = collectionItemsFilterKey(config);

        let cacheEntry = this.collectionItemsCache.get(filterKey);
        if (!cacheEntry) {
            cacheEntry = this.createCollectionItemsCacheEntry();
            this.collectionItemsCache.set(filterKey, cacheEntry);
        }

        const cachedFeatures: IGeoJsonFeature[] = [];
        const missingValues: string[] = [];

        for (const value of normalizedValues) {
            if (!cacheEntry.values.has(value)) {
                missingValues.push(value);
                continue;
            }

            const cached = cacheEntry.values.get(value);
            if (cached?.length) {
                cachedFeatures.push(...cached);
            }
        }

        if (!missingValues.length) {
            return {
                type: cacheEntry.type ?? "FeatureCollection",
                features: cachedFeatures,
                bbox: cacheEntry.bbox,
            };
        }

        const fetchConfig: ICollectionItemsConfig = {
            ...config,
            values: missingValues,
            limit: Math.max(config.limit ?? missingValues.length, missingValues.length),
        };

        const freshResult = await super.readCollectionItems(fetchConfig);
        const { index, unmatched } = buildFeatureIndexByIdentifiers(freshResult.features ?? []);

        const newlyFetched: IGeoJsonFeature[] = [];

        for (const value of missingValues) {
            const featuresForValue = index.get(value);
            if (featuresForValue && featuresForValue.length > 0) {
                cacheEntry.values.set(value, featuresForValue);
                newlyFetched.push(...featuresForValue);
            } else {
                cacheEntry.values.set(value, []);
            }
        }

        if (freshResult.bbox) {
            cacheEntry.bbox = mergeBbox(cacheEntry.bbox, freshResult.bbox);
        }

        if (freshResult.type) {
            cacheEntry.type = freshResult.type;
        }

        return {
            type: cacheEntry.type ?? freshResult.type ?? "FeatureCollection",
            features: [...cachedFeatures, ...newlyFetched, ...unmatched],
            bbox: cacheEntry.bbox ?? freshResult.bbox,
        };
    }

    private createCollectionItemsCacheEntry(): CollectionItemsCacheEntry {
        return {
            values: new LRUCache({
                max: this.maxValuesPerFilter,
            }),
        };
    }
}

/**
 * This ExecutionResult decorator makes sure that definitions used throughout the result are set
 * to the definitionOverride provided. This is useful with caching because different definitions may yield
 * the same cache key, but having the proper definition in the returned execution result is critical:
 * the definitions in the result must match the one which was used to request it.
 * This however is not always the case when using cached results, so we need to ensure it explicitly.
 *
 * See the usage of this class in {@link WithExecutionCaching} for more.
 */
class DefinitionSanitizingExecutionResult extends DecoratedExecutionResult {
    constructor(
        decorated: IExecutionResult,
        private readonly execWrapper: PreparedExecutionWrapper,
        private readonly execDefinitionOverride: IExecutionDefinition,
    ) {
        super(decorated, execWrapper);
        this.definition = execDefinitionOverride;
    }

    public override readAll = async (): Promise<IDataView> => {
        return this.withSanitizedDefinition(await super.readAll());
    };

    public override readWindow = async (offset: number[], size: number[]): Promise<IDataView> => {
        return this.withSanitizedDefinition(await super.readWindow(offset, size));
    };

    private withSanitizedDefinition = (original: IDataView): IDataView => {
        return new DefinitionSanitizingDataView(original, this);
    };

    protected createNew = (decorated: IExecutionResult): IExecutionResult => {
        return new DefinitionSanitizingExecutionResult(
            decorated,
            this.execWrapper,
            this.execDefinitionOverride,
        );
    };
}

function windowKey(offset: number[], size: number[]): string {
    return `o(${offset.join(",")})_s(${size.join(",")})`;
}

class WithExecutionResultCaching extends DecoratedExecutionResult {
    constructor(
        decorated: IExecutionResult,
        private readonly execWrapper: PreparedExecutionWrapper,
        private readonly ctx: CachingContext,
        private readonly deleteExecutionCacheEntry: () => void,
        private allData?: Promise<IDataView>,
        private allForecastConfig?: IForecastConfig,
        private allForecastData?: Promise<IForecastResult>,
        private allOutliersConfig?: IOutliersConfig,
        private allOutliersData?: Promise<IOutliersResult>,
        private windows?: LRUCache<string, Promise<IDataView>>,
        private collectionItemsCache?: CollectionItemsCache,
    ) {
        super(decorated, execWrapper);

        if (cachingEnabled(this.ctx.config.maxResultWindows) && !this.windows) {
            this.windows = new LRUCache({ max: this.ctx.config.maxResultWindows! });
        }

        if (cachingEnabled(this.ctx.config.maxGeoCollectionItemsPerResult) && !this.collectionItemsCache) {
            this.collectionItemsCache = new LRUCache({
                max: this.ctx.config.maxGeoCollectionItemsPerResult!,
            });
        }
    }

    public override readAll = async (): Promise<IDataView> => {
        if (this.signal && (!this.allData || this.signal.aborted)) {
            try {
                const allData = await super.readAll();
                this.allData = Promise.resolve(this.wrapDataView(allData));
            } catch (err) {
                // If result was canceled, we need to delete also the execution cache entry,
                // to avoid 404 on result next time it's called,
                // because cancel token provided from the backend was already used and we need
                // to retrieve the new one.
                if (isAbortError(err)) {
                    this.deleteExecutionCacheEntry();
                }
                this.allData = undefined;
                throw err;
            }
        } else if (!this.allData) {
            this.allData = super
                .readAll()
                .then((dataView) => this.wrapDataView(dataView))
                .catch((e) => {
                    this.allData = undefined;
                    throw e;
                });
        }

        return this.allData;
    };

    public override readForecastAll = (config: IForecastConfig): Promise<IForecastResult> => {
        // TODO: enable forecasting caching size configuration
        if (!this.allForecastData || this.allForecastConfig !== config) {
            this.allForecastConfig = config;
            this.allForecastData = super.readForecastAll(config).catch((e) => {
                this.allForecastData = undefined;
                throw e;
            });
        }

        return this.allForecastData;
    };

    public override readOutliersAll = (config: IOutliersConfig): Promise<IOutliersResult> => {
        // TODO: enable outliers caching size configuration
        if (!this.allOutliersData || this.allOutliersConfig !== config) {
            this.allOutliersConfig = config;
            this.allOutliersData = super.readOutliersAll(config).catch((e) => {
                this.allOutliersData = undefined;
                throw e;
            });
        }

        return this.allOutliersData;
    };

    public override readWindow = async (offset: number[], size: number[]): Promise<IDataView> => {
        if (!this.windows) {
            return super.readWindow(offset, size).then((dataView) => this.wrapDataView(dataView));
        }

        const cacheKey = windowKey(offset, size);
        let window: Promise<IDataView> | undefined = this.windows.get(cacheKey);
        if (this.signal && (!window || this.signal.aborted)) {
            const result = await super.readWindow(offset, size).catch((e) => {
                if (this.windows) {
                    this.windows.delete(cacheKey);
                }
                if (isAbortError(e)) {
                    this.deleteExecutionCacheEntry();
                }

                throw e;
            });
            window = Promise.resolve(this.wrapDataView(result));
            this.windows.set(cacheKey, window);
        } else if (!window) {
            window = super
                .readWindow(offset, size)
                .then((dataView) => this.wrapDataView(dataView))
                .catch((e) => {
                    if (this.windows) {
                        this.windows.delete(cacheKey);
                    }

                    throw e;
                });
            this.windows.set(cacheKey, window);
        }

        return window;
    };

    protected createNew = (decorated: IExecutionResult): IExecutionResult => {
        return new WithExecutionResultCaching(
            decorated,
            this.execWrapper,
            this.ctx,
            this.deleteExecutionCacheEntry,
            this.allData,
            this.allForecastConfig,
            this.allForecastData,
            this.allOutliersConfig,
            this.allOutliersData,
            this.windows,
            this.collectionItemsCache,
        );
    };

    private wrapDataView = (dataView: IDataView): IDataView => {
        if (
            !this.collectionItemsCache ||
            !cachingEnabled(this.ctx.config.maxGeoCollectionItemsPerResult) ||
            dataView instanceof WithCollectionItemsCachingDataView
        ) {
            return dataView;
        }

        return new WithCollectionItemsCachingDataView(
            dataView,
            this.collectionItemsCache,
            this.ctx.config.maxGeoCollectionItemsPerResult!,
        );
    };
}

//
// Catalog caching
//

function optionsKey(options: IWorkspaceCatalogFactoryOptions): string {
    return stringify(options) || "undefined";
}

class WithCatalogCaching extends DecoratedWorkspaceCatalogFactory {
    constructor(
        decorated: IWorkspaceCatalogFactory,
        private readonly ctx: CachingContext,
    ) {
        super(decorated);
    }

    public override load = (): Promise<IWorkspaceCatalog> => {
        const cache = this.getOrCreateWorkspaceEntry(this.workspace).catalogForOptions;
        const cacheKey = optionsKey(this.options);
        let catalog = cache.get(cacheKey);

        if (!catalog) {
            catalog = super
                .load()
                .then((catalog) => {
                    catalog.attributes().forEach((catalogAttribute) => {
                        catalogAttribute.displayForms.forEach((displayForm) => {
                            void this.cacheAttributeByDisplayForm(
                                displayForm.ref,
                                catalogAttribute.attribute,
                            );
                        });
                        if (catalogAttribute.dataSet) {
                            void this.cacheAttributeDataSetMeta(
                                catalogAttribute.attribute.ref,
                                catalogAttribute.dataSet,
                            );
                        }
                    });
                    return catalog;
                })
                .catch((e) => {
                    cache.delete(cacheKey);
                    throw e;
                });

            cache.set(cacheKey, catalog);
        }

        return catalog;
    };

    protected createNew = (decorated: IWorkspaceCatalogFactory): IWorkspaceCatalogFactory => {
        return new WithCatalogCaching(decorated, this.ctx);
    };

    ///
    /// Caching of individual catalog objects
    ///
    private cacheAttributeByDisplayForm = (displayFormRef: ObjRef, attribute: IAttributeMetadataObject) => {
        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).attributesByDisplayForms;

        const idCacheKey = isIdentifierRef(displayFormRef) ? displayFormRef.identifier : undefined;

        let cacheItem = idCacheKey && cache.get(idCacheKey);

        if (!cacheItem) {
            cacheItem = new Promise<IAttributeMetadataObject>((resolve) => resolve(attribute));

            if (idCacheKey) {
                cache.set(idCacheKey, cacheItem);
            }
        }

        return cacheItem;
    };

    private cacheAttributeDataSetMeta = (attributeRef: ObjRef, dataSet: IMetadataObject) => {
        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).dataSetsMeta;

        const idCacheKey = isIdentifierRef(attributeRef) ? attributeRef.identifier : undefined;

        let cacheItem = idCacheKey && cache.get(idCacheKey);

        if (!cacheItem) {
            cacheItem = new Promise<IMetadataObject>((resolve) => resolve(dataSet));

            if (idCacheKey) {
                cache.set(idCacheKey, cacheItem);
            }
        }

        return cacheItem;
    };

    private getOrCreateWorkspaceEntry = (workspace: string): CatalogCacheEntry => {
        const cache = this.ctx.caches.workspaceCatalogs!;
        let cacheEntry = cache.get(workspace);

        if (!cacheEntry) {
            cacheEntry = {
                catalogForOptions: new LRUCache<string, Promise<IWorkspaceCatalog>>({
                    max: this.ctx.config.maxCatalogOptions!,
                }),
            };
            cache.set(workspace, cacheEntry);
        }

        return cacheEntry;
    };
}

//
// Organization security settings caching
//

function validUrlInContextKey(url: string, context: ValidationContext): string {
    return `${context}_${stringify(url)}`;
}

class WithSecuritySettingsCaching extends DecoratedSecuritySettingsService {
    constructor(
        decorated: ISecuritySettingsService,
        private readonly ctx: CachingContext,
    ) {
        super(decorated);
    }

    public override isUrlValid = (url: string, context: ValidationContext): Promise<boolean> => {
        const cache = this.getOrCreateSecuritySettingsEntry(this.scope).valid;
        const cacheKey = validUrlInContextKey(url, context);
        let result = cache.get(cacheKey);

        if (!result) {
            result = super.isUrlValid(url, context).catch((e) => {
                cache.delete(cacheKey);
                throw e;
            });

            cache.set(cacheKey, result);
        }

        return result;
    };

    public override isDashboardPluginUrlValid = (url: string, workspace: string): Promise<boolean> => {
        const scope = `plugins_${workspace}`;
        const cache = this.getOrCreateSecuritySettingsEntry(scope).valid;
        let result = cache.get(url);

        if (!result) {
            result = super.isDashboardPluginUrlValid(url, workspace).catch((e) => {
                cache.delete(url);
                throw e;
            });

            cache.set(url, result);
        }

        return result;
    };

    private getOrCreateSecuritySettingsEntry = (scope: string): SecuritySettingsCacheEntry => {
        const cache = this.ctx.caches.securitySettings!;
        let cacheEntry = cache.get(scope);

        if (!cacheEntry) {
            cacheEntry = {
                valid: new LRUCache<string, Promise<boolean>>({
                    max: this.ctx.config.maxSecuritySettingsOrgUrls!,
                    ttl: this.ctx.config.maxSecuritySettingsOrgUrlsAge,
                }),
            };
            cache.set(scope, cacheEntry);
        }

        return cacheEntry;
    };
}

class WithWorkspaceSettingsCaching extends DecoratedWorkspaceSettingsService {
    constructor(
        decorated: IWorkspaceSettingsService,
        private readonly ctx: CachingContext,
        private readonly workspace: string,
    ) {
        super(decorated);
    }

    public override getSettings = (): Promise<IWorkspaceSettings> => {
        const cache = this.getOrCreateWorkspaceEntry(this.workspace).workspaceSettings;
        const cacheKey = this.workspace;

        let workspaceSettings = cache.get(cacheKey);

        if (!workspaceSettings) {
            workspaceSettings = super.getSettings().catch((e) => {
                cache.delete(cacheKey);
                throw e;
            });

            cache.set(cacheKey, workspaceSettings);
        }

        return workspaceSettings;
    };

    public override getSettingsForCurrentUser(): Promise<IUserWorkspaceSettings> {
        const cache = this.getOrCreateWorkspaceEntry(this.workspace).userWorkspaceSettings;
        const cacheKey = this.workspace; // we assume that the current user does not change over the life span of the backend instance

        let userWorkspaceSettings = cache.get(cacheKey);

        if (!userWorkspaceSettings) {
            userWorkspaceSettings = super.getSettingsForCurrentUser().catch((e) => {
                cache.delete(cacheKey);
                throw e;
            });

            cache.set(cacheKey, userWorkspaceSettings);
        }

        return userWorkspaceSettings;
    }

    public override async setAlertDefault(value: IAlertDefault): Promise<void> {
        await super.setAlertDefault(value);
        this.invalidateCache();
    }

    public override async setLocale(locale: string): Promise<void> {
        await super.setLocale(locale);
        this.invalidateCache();
    }

    public override async setMetadataLocale(locale: string): Promise<void> {
        await super.setMetadataLocale(locale);
        this.invalidateCache();
    }

    public override async setFormatLocale(locale: string): Promise<void> {
        await super.setFormatLocale(locale);
        this.invalidateCache();
    }

    public override async deleteFormatLocale(): Promise<void> {
        await super.deleteFormatLocale();
        this.invalidateCache();
    }

    public override async setSeparators(separators: ISeparators): Promise<void> {
        await super.setSeparators(separators);
        this.invalidateCache();
    }

    public override async setTimezone(timezone: string): Promise<void> {
        await super.setTimezone(timezone);
        this.invalidateCache();
    }

    public override async setEnableTimezoneChange(enabled: boolean): Promise<void> {
        await super.setEnableTimezoneChange(enabled);
        this.invalidateCache();
    }

    public override async setDateFormat(dateFormat: string): Promise<void> {
        await super.setDateFormat(dateFormat);
        this.invalidateCache();
    }

    public override async setWeekStart(weekStart: string): Promise<void> {
        await super.setWeekStart(weekStart);
        this.invalidateCache();
    }

    public override async setColorPalette(colorPaletteId: string): Promise<void> {
        await super.setColorPalette(colorPaletteId);
        this.invalidateCache();
    }

    public override async setTheme(themeId: string): Promise<void> {
        await super.setTheme(themeId);
        this.invalidateCache();
    }

    public override async deleteColorPalette(): Promise<void> {
        await super.deleteColorPalette();
        this.invalidateCache();
    }

    public override async deleteTheme(): Promise<void> {
        await super.deleteTheme();
        this.invalidateCache();
    }

    public override async setActiveLlmEndpoint(endpoint: string): Promise<void> {
        await super.setActiveLlmEndpoint(endpoint);
        this.invalidateCache();
    }

    public override async setActiveLlmProvider(provider: string, defaultModelId: string): Promise<void> {
        await super.setActiveLlmProvider(provider, defaultModelId);
        this.invalidateCache();
    }

    public override async setAiRateLimit(value: IAiRateLimit): Promise<void> {
        await super.setAiRateLimit(value);
        this.invalidateCache();
    }

    public override async deleteAiRateLimit(): Promise<void> {
        await super.deleteAiRateLimit();
        this.invalidateCache();
    }

    public override async setConversationRetentionDays(days: number): Promise<void> {
        await super.setConversationRetentionDays(days);
        this.invalidateCache();
    }

    public override async deleteConversationRetentionDays(): Promise<void> {
        await super.deleteConversationRetentionDays();
        this.invalidateCache();
    }

    public override async setFiscalCalendar(fiscalYear: IFiscalYear): Promise<void> {
        await super.setFiscalCalendar(fiscalYear);
        this.invalidateCache();
    }

    public override async setActiveCalendars(calendars: IActiveCalendars): Promise<void> {
        await super.setActiveCalendars(calendars);
        this.invalidateCache();
    }

    public override async setDashboardFiltersApplyMode(
        dashboardFiltersApplyMode: DashboardFiltersApplyMode,
    ): Promise<void> {
        await super.setDashboardFiltersApplyMode(dashboardFiltersApplyMode);
        this.invalidateCache();
    }

    public override async deleteDashboardFiltersApplyMode(): Promise<void> {
        await super.deleteDashboardFiltersApplyMode();
        this.invalidateCache();
    }

    public override async setDefaultExportTemplate(value: IDefaultExportTemplate): Promise<void> {
        await super.setDefaultExportTemplate(value);
        this.invalidateCache();
    }

    public override async deleteDefaultExportTemplate(): Promise<void> {
        await super.deleteDefaultExportTemplate();
        this.invalidateCache();
    }

    public override async getEnableDrillToUrlByDefault(): Promise<boolean | undefined> {
        return super.getEnableDrillToUrlByDefault();
    }

    public override async getExportCsvCustomDelimiter(): Promise<string | undefined> {
        return super.getExportCsvCustomDelimiter();
    }

    public override async setEnableDrillToUrlByDefault(enabled: boolean): Promise<void> {
        await super.setEnableDrillToUrlByDefault(enabled);
        this.invalidateCache();
    }

    public override async setEnablePartialDataResults(enabled: boolean): Promise<void> {
        await super.setEnablePartialDataResults(enabled);
        this.invalidateCache();
    }

    public override async setEnableNullJoins(enabled: boolean): Promise<void> {
        await super.setEnableNullJoins(enabled);
        this.invalidateCache();
    }

    public override async setEnableQueryTags(enabled: boolean): Promise<void> {
        await super.setEnableQueryTags(enabled);
        this.invalidateCache();
    }

    public override async setExportCsvCustomDelimiter(delimiter: string): Promise<void> {
        await super.setExportCsvCustomDelimiter(delimiter);
        this.invalidateCache();
    }

    public override async deleteEnableDrillToUrlByDefault(): Promise<void> {
        await super.deleteEnableDrillToUrlByDefault();
        this.invalidateCache();
    }

    public override async deleteExportCsvCustomDelimiter(): Promise<void> {
        await super.deleteExportCsvCustomDelimiter();
        this.invalidateCache();
    }

    public override async setMetricFormatOverride(override: IMetricFormatOverrideSetting): Promise<void> {
        await super.setMetricFormatOverride(override);
        this.invalidateCache();
    }

    public override async deleteMetricFormatOverride(): Promise<void> {
        await super.deleteMetricFormatOverride();
        this.invalidateCache();
    }

    public override async setDateFormatOverride(override: IDateFormatOverrideSetting): Promise<void> {
        await super.setDateFormatOverride(override);
        this.invalidateCache();
    }

    public override async deleteDateFormatOverride(): Promise<void> {
        await super.deleteDateFormatOverride();
        this.invalidateCache();
    }

    private invalidateCache = (): void => {
        const entry = this.getOrCreateWorkspaceEntry(this.workspace);
        entry.workspaceSettings.clear();
        entry.userWorkspaceSettings.clear();
    };

    private getOrCreateWorkspaceEntry = (workspace: string): WorkspaceSettingsCacheEntry => {
        const cache = this.ctx.caches.workspaceSettings!;
        let cacheEntry = cache.get(workspace);

        if (!cacheEntry) {
            cacheEntry = {
                userWorkspaceSettings: new LRUCache<string, Promise<IUserWorkspaceSettings>>({
                    max: this.ctx.config.maxWorkspaceSettings!,
                }),
                workspaceSettings: new LRUCache<string, Promise<IWorkspaceSettings>>({
                    max: this.ctx.config.maxWorkspaceSettings!,
                }),
            };
            cache.set(workspace, cacheEntry);
        }

        return cacheEntry;
    };
}

class WithUserSettingsInvalidation extends DecoratedUserSettingsService {
    constructor(
        decorated: IUserSettingsService,
        private readonly ctx: CachingContext,
    ) {
        super(decorated);
    }

    public override async setLocale(locale: string): Promise<void> {
        await super.setLocale(locale);
        this.invalidateCache();
    }

    public override async deleteLocale(): Promise<void> {
        await super.deleteLocale();
        this.invalidateCache();
    }

    public override async setMetadataLocale(locale: string): Promise<void> {
        await super.setMetadataLocale(locale);
        this.invalidateCache();
    }

    public override async setFormatLocale(locale: string): Promise<void> {
        await super.setFormatLocale(locale);
        this.invalidateCache();
    }

    public override async deleteFormatLocale(): Promise<void> {
        await super.deleteFormatLocale();
        this.invalidateCache();
    }

    public override async setSeparators(separators: ISeparators): Promise<void> {
        await super.setSeparators(separators);
        this.invalidateCache();
    }

    public override async setTheme(theme: string | ObjRef): Promise<void> {
        await super.setTheme(theme);
        this.invalidateCache();
    }

    public override async deleteTheme(): Promise<void> {
        await super.deleteTheme();
        this.invalidateCache();
    }

    public override async setColorPalette(colorPalette: string | ObjRef): Promise<void> {
        await super.setColorPalette(colorPalette);
        this.invalidateCache();
    }

    public override async deleteColorPalette(): Promise<void> {
        await super.deleteColorPalette();
        this.invalidateCache();
    }

    public override async setDateFormatOverride(override: IDateFormatOverrideSetting): Promise<void> {
        await super.setDateFormatOverride(override);
        this.invalidateCache();
    }

    public override async deleteDateFormatOverride(): Promise<void> {
        await super.deleteDateFormatOverride();
        this.invalidateCache();
    }

    // User settings apply in every workspace. Clear the current-user entry of each cached workspace.
    private invalidateCache = (): void => {
        this.ctx.caches.workspaceSettings?.forEach((entry) => entry.userWorkspaceSettings.clear());
    };
}

//
// Attributes caching
//

function refMatchesMdObject(ref: ObjRef, mdObject: IMetadataObject, type?: ObjectType): boolean {
    return (
        areObjRefsEqual(ref, mdObject.ref) ||
        areObjRefsEqual(ref, idRef(mdObject.id, type)) ||
        areObjRefsEqual(ref, uriRef(mdObject.uri))
    );
}

function firstDefined<T>(arr: T[]): T | undefined {
    return _compact(arr).at(0);
}

function elementsCacheKey(
    ref: ObjRef,
    settings: {
        limit?: number;
        offset?: number;
        options?: IElementsQueryOptions;
        attributeFilters?: IElementsQueryAttributeFilter[];
        dateFilters?: (
            | IRelativeDateFilter
            | IAbsoluteDateFilter
            | IAbsoluteGranularityDateFilter
            | IParameterizedDateFilter
        )[];
        measures?: IMeasure[];
        validateBy?: ObjRef[];
    },
): string {
    const fingerprint = stringify(settings) || "undefined";
    // The ref is serialized rather than reduced to its identifier: a computed attribute's display form
    // and a label may share an id, and their element lists must not be conflated.
    return new SparkMD5().append(serializeObjRef(ref)).append(fingerprint).end();
}

/**
 * Cache key of the complete element list a search over the same elements can be answered from. Paging and the
 * options that only narrow an already loaded list are left out, so that a search finds what the unfiltered
 * load stored; everything that decides which elements exist at all stays in.
 */
function completeElementsCacheKey(
    ref: ObjRef,
    settings: {
        limit?: number;
        offset?: number;
        options?: IElementsQueryOptions;
        attributeFilters?: IElementsQueryAttributeFilter[];
        dateFilters?: (
            | IRelativeDateFilter
            | IAbsoluteDateFilter
            | IAbsoluteGranularityDateFilter
            | IParameterizedDateFilter
        )[];
        measures?: IMeasure[];
        validateBy?: ObjRef[];
        signal?: AbortSignal;
    },
): string {
    const { limit: _limit, offset: _offset, signal: _signal, options, ...rest } = settings;
    const { filter: _filter, complement: _complement, cacheId: _cacheId, ...restOptions } = options ?? {};

    return elementsCacheKey(ref, { ...rest, options: restOptions });
}

/**
 * Options that make the backend match against something other than the loaded titles, or return more than the
 * elements themselves, cannot be honored locally.
 */
function canFilterLocally(options: IElementsQueryOptions | undefined): boolean {
    return !options?.elements && !options?.filterByPrimaryLabel && !options?.includeTotalCountWithoutFilters;
}

/**
 * Pages over locally filtered elements. Carries the cacheId of the backend result the elements came from, so
 * that a later backend query can still reuse the same server-side result.
 */
class LocallyFilteredElements extends InMemoryPaging<IAttributeElement> {
    constructor(
        allItems: IAttributeElement[],
        limit: number,
        offset: number,
        public readonly cacheId?: string,
        public readonly numberFormat?: string,
    ) {
        super(allItems, limit, offset);
    }

    public override async next(): Promise<IElementsQueryResult> {
        if (this.items.length === 0) {
            return this;
        }

        return new LocallyFilteredElements(
            this.allItems,
            this.limit,
            this.offset + this.items.length,
            this.cacheId,
            this.numberFormat,
        );
    }

    public override async goTo(pageIndex: number): Promise<IElementsQueryResult> {
        if (this.items.length === 0) {
            return this;
        }

        // Paged by the requested limit, the way a server-backed result pages, rather than by how full the
        // current page happens to be.
        return new LocallyFilteredElements(
            this.allItems,
            this.limit,
            pageIndex * this.limit,
            this.cacheId,
            this.numberFormat,
        );
    }
}

/**
 * Returns the identifier- and uri-based cache keys for the given ref. A ref yields at most one of the two.
 */
function refCacheKeys(ref: ObjRef): { idCacheKey?: string; uriCacheKey?: string } {
    return {
        idCacheKey: isIdentifierRef(ref) ? ref.identifier : undefined,
        uriCacheKey: isUriRef(ref) ? ref.uri : undefined,
    };
}

/**
 * Builds a stable cache key for a set of refs. The order of refs does not matter (the refs are sorted),
 * so callers requesting the same set in a different order share the same cache entry.
 */
function refSetCacheKey(refs: ObjRef[]): string {
    // serialized, not reduced to identifiers, so refs of different types sharing an id stay distinct
    const serialized = refs.map(serializeObjRef).sort();
    return new SparkMD5().append(stringify(serialized) || "undefined").end();
}

function getOrCreateAttributeCache(ctx: CachingContext, workspace: string): AttributeCacheEntry {
    const cache = ctx.caches.workspaceAttributes!;
    let cacheEntry = cache.get(workspace);

    if (!cacheEntry) {
        cacheEntry = {
            dataSetsMeta: new LRUCache<string, Promise<IMetadataObject>>({
                max: ctx.config.maxAttributesPerWorkspace!,
            }),
            displayForms: new LRUCache<string, Promise<IAttributeDisplayFormMetadataObject>>({
                max: ctx.config.maxAttributeDisplayFormsPerWorkspace!,
            }),
            attributesByDisplayForms: new LRUCache<string, Promise<IAttributeMetadataObject>>({
                max: ctx.config.maxAttributesPerWorkspace!,
            }),
            attributes: new LRUCache<string, Promise<IAttributeMetadataObject | undefined>>({
                max: ctx.config.maxAttributesPerWorkspace!,
            }),
            commonAttributes: new LRUCache<string, Promise<ObjRef[]>>({
                max: (ctx.config.maxCommonAttributesPerWorkspace ?? ctx.config.maxAttributesPerWorkspace)!,
            }),
            commonAttributesBatch: new LRUCache<string, Promise<ObjRef[][]>>({
                max: (ctx.config.maxCommonAttributesPerWorkspace ?? ctx.config.maxAttributesPerWorkspace)!,
            }),
            connectedAttributes: new LRUCache<string, Promise<ObjRef[]>>({
                max: (ctx.config.maxConnectedAttributesPerWorkspace ?? ctx.config.maxAttributesPerWorkspace)!,
            }),
            attributesWithReferences: new LRUCache<string, Promise<IAttributeWithReferences | undefined>>({
                max: ctx.config.maxAttributesPerWorkspace!,
            }),
            computedAttributes: new LRUCache<string, Promise<IComputedAttributeMetadataObject>>({
                max: ctx.config.maxAttributesPerWorkspace!,
            }),
            computedAttributeExpressionTokens: new LRUCache<string, Promise<IMeasureExpressionToken[]>>({
                max: ctx.config.maxAttributesPerWorkspace!,
            }),
            attributeElementResults: cachingEnabled(ctx.config.maxAttributeElementResultsPerWorkspace)
                ? new LRUCache<string, Promise<IElementsQueryResult>>({
                      max: ctx.config.maxAttributeElementResultsPerWorkspace!,
                  })
                : undefined,
            // Bounded by the same limit as the element results it is populated from, and only ever reached
            // through the element result cache, so it is off whenever that one is.
            completeAttributeElements:
                cachingEnabled(ctx.config.maxAttributeElementsForLocalFiltering) &&
                cachingEnabled(ctx.config.maxAttributeElementResultsPerWorkspace)
                    ? new LRUCache<string, CompleteAttributeElements>({
                          max: ctx.config.maxAttributeElementResultsPerWorkspace!,
                      })
                    : undefined,
        };
        cache.set(workspace, cacheEntry);
    }

    return cacheEntry;
}

class CachedElementsQuery extends DecoratedElementsQuery {
    constructor(
        decorated: IElementsQuery,
        private readonly ctx: CachingContext,
        private readonly workspace: string,
        private readonly ref: ObjRef,
        settings: {
            limit?: number;
            offset?: number;
            options?: IElementsQueryOptions;
            attributeFilters?: IElementsQueryAttributeFilter[];
            dateFilters?: (
                | IRelativeDateFilter
                | IAbsoluteDateFilter
                | IAbsoluteGranularityDateFilter
                | IParameterizedDateFilter
            )[];
            measures?: IMeasure[];
            validateBy?: ObjRef[];
        } = {},
    ) {
        super(decorated, settings);
    }

    public override query = async (): Promise<IElementsQueryResult> => {
        const local = this.queryLocally();
        if (local) {
            return local;
        }

        if (this.settings.options?.filter) {
            return super.query();
        }

        const result = await this.queryCached();
        this.rememberCompleteElements(result);

        return result;
    };

    /**
     * Answers from an element list already loaded in full, without asking the backend. Covers both a search
     * over that list and the unfiltered query a cleared search makes, which is the same query the list came
     * from. Returns undefined when there is no such list, or when the query asks for something it cannot
     * answer.
     */
    private queryLocally(): IElementsQueryResult | undefined {
        const { limit, offset = 0, options } = this.settings;
        const filter = options?.filter;
        const maxElements = this.ctx.config.maxAttributeElementsForLocalFiltering;

        // A page the local path cannot represent is left to the backend to accept or reject, so that the
        // decorator never turns a backend's answer into a local failure. Without an explicit limit there is
        // no page size to honor either - the backend's own default is not known here.
        if (limit === undefined || limit <= 0 || offset < 0) {
            return undefined;
        }

        if (!cachingEnabled(maxElements) || !canFilterLocally(options)) {
            return undefined;
        }

        // `%` and `_` are wildcards in the pattern the backend matches with and are deliberately left
        // unescaped there, so a pattern containing either means something a substring match would get wrong.
        if (filter?.includes("%") || filter?.includes("_")) {
            return undefined;
        }

        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).completeAttributeElements;
        const complete = cache?.get(completeElementsCacheKey(this.ref, this.settings));

        if (!complete || complete.items.length > maxElements!) {
            return undefined;
        }

        // A caller naming a result keeps the elements of that result, not of whichever one happens to be
        // loaded. The list can still answer the query that has yet to be given a result to hold on to.
        if (options?.cacheId !== undefined && options.cacheId !== complete.cacheId) {
            return undefined;
        }

        return new LocallyFilteredElements(
            this.matching(complete.items),
            limit,
            offset,
            complete.cacheId,
            complete.numberFormat,
        );
    }

    private matching(elements: IAttributeElement[]): IAttributeElement[] {
        const { filter, complement = false } = this.settings.options ?? {};

        if (!filter) {
            return elements;
        }

        const needle = filter.toLowerCase();
        // Matching goes against the title even where formattedTitle is what the user reads, because that is
        // what the backend matches. An element without a title matches neither the pattern nor its negation,
        // the same as SQL NULL against (NOT) ILIKE.
        return elements.filter(
            (element) =>
                typeof element.title === "string" &&
                element.title.toLowerCase().includes(needle) !== complement,
        );
    }

    /**
     * Keeps an element list the backend returned in full, so that a later search over it can be answered
     * locally. A page of a longer list says nothing about the elements it does not contain.
     */
    private rememberCompleteElements(result: IElementsQueryResult): void {
        const maxElements = this.ctx.config.maxAttributeElementsForLocalFiltering;

        if (
            !cachingEnabled(maxElements) ||
            result.offset !== 0 ||
            result.items.length !== result.totalCount ||
            result.items.length > maxElements!
        ) {
            return;
        }

        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).completeAttributeElements;
        cache?.set(completeElementsCacheKey(this.ref, this.settings), {
            items: result.items,
            cacheId: result.cacheId,
            numberFormat: result.numberFormat,
        });
    }

    private async queryCached(): Promise<IElementsQueryResult> {
        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).attributeElementResults;
        invariant(cache, "inconsistent attribute element cache config");
        const cacheKey = elementsCacheKey(this.ref, this.settings);

        const result = cache.get(cacheKey);

        //If no cache entry and we have signal, we need cache by result
        if (this.settings.signal) {
            if (!result) {
                try {
                    const res = await super.query();
                    cache.set(cacheKey, Promise.resolve(res));
                    return res;
                } catch (e) {
                    cache.delete(cacheKey);
                    throw e;
                }
            }
            return result;
        }

        //If no cache entry and no signal, we need cache by promise
        if (!result) {
            const promise = super.query().catch((e) => {
                cache.delete(cacheKey);
                throw e;
            });

            cache.set(cacheKey, promise);
            return promise;
        }
        return result;
    }

    protected createNew(
        decorated: IElementsQuery,
        settings: {
            limit?: number | undefined;
            offset?: number | undefined;
            options?: IElementsQueryOptions | undefined;
            attributeFilters?: IElementsQueryAttributeFilter[] | undefined;
            dateFilters?:
                | (
                      | IRelativeDateFilter
                      | IAbsoluteDateFilter
                      | IAbsoluteGranularityDateFilter
                      | IParameterizedDateFilter
                  )[]
                | undefined;
            measures?: IMeasure<IMeasureDefinitionType>[] | undefined;
            validateBy?: ObjRef[];
            signal?: AbortSignal;
        },
    ): IElementsQuery {
        return new CachedElementsQuery(decorated, this.ctx, this.workspace, this.ref, settings);
    }
}

class CachedElementsQueryFactory extends DecoratedElementsQueryFactory {
    constructor(
        decorated: IElementsQueryFactory,
        private readonly ctx: CachingContext,
        private readonly workspace: string,
    ) {
        super(decorated);
    }

    public override forDisplayForm(ref: ObjRef): IElementsQuery {
        const decorated = this.decorated.forDisplayForm(ref);
        return new CachedElementsQuery(decorated, this.ctx, this.workspace, ref);
    }
}

class WithAttributesCaching extends DecoratedWorkspaceAttributesService {
    constructor(
        decorated: IWorkspaceAttributesService,
        private readonly ctx: CachingContext,
        private readonly workspace: string,
    ) {
        super(decorated);
    }

    public override getAttributeDisplayForm = (ref: ObjRef): Promise<IAttributeDisplayFormMetadataObject> => {
        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).displayForms;

        const idCacheKey = isIdentifierRef(ref) ? ref.identifier : undefined;
        const uriCacheKey = isUriRef(ref) ? ref.uri : undefined;

        let cacheItem = firstDefined([idCacheKey, uriCacheKey].map((key) => key && cache.get(key)));

        if (!cacheItem) {
            cacheItem = super.getAttributeDisplayForm(ref).catch((e) => {
                if (idCacheKey) {
                    cache.delete(idCacheKey);
                }
                if (uriCacheKey) {
                    cache.delete(uriCacheKey);
                }
                throw e;
            });

            if (idCacheKey) {
                cache.set(idCacheKey, cacheItem);
            }

            if (uriCacheKey) {
                cache.set(uriCacheKey, cacheItem);
            }
        }

        return cacheItem;
    };

    public override getAttributeDisplayForms = async (
        refs: ObjRef[],
    ): Promise<IAttributeDisplayFormMetadataObject[]> => {
        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).displayForms;

        // Grab a reference to the cache results as soon as possible in case they would get evicted while
        // loading the ones missing from the cache - then we might not be able to call cache.get again and
        // be guaranteed to get the data.
        const refsWithCacheResults = refs.map((ref) => {
            const { idCacheKey, uriCacheKey } = refCacheKeys(ref);
            const cacheHit = firstDefined([idCacheKey, uriCacheKey].map((key) => key && cache.get(key)));
            return {
                ref,
                idCacheKey,
                uriCacheKey,
                cacheHit: cacheHit as Promise<IAttributeDisplayFormMetadataObject> | undefined,
            };
        });

        const [withCacheHits, withoutCacheHits] = _partition(
            refsWithCacheResults,
            ({ cacheHit }) => !!cacheHit,
        );

        const refsToLoad = withoutCacheHits.map((item) => item.ref);

        // Use a single shared load promise so that concurrent callers asking for the same uncached refs
        // collapse onto one underlying request. Per-ref promises are derived from it and registered into
        // the cache synchronously - before any await - so a concurrent caller sees the in-flight promise.
        const loadPromise = refsToLoad.length
            ? Promise.resolve(this.decorated.getAttributeDisplayForms(refsToLoad))
            : Promise.resolve([] as IAttributeDisplayFormMetadataObject[]);

        withoutCacheHits.forEach((item) => {
            const perRefPromise = loadPromise
                .then((loaded) => {
                    const match = loaded.find((df) => refMatchesMdObject(item.ref, df, "displayForm"));
                    if (!match) {
                        // The server omitted this ref; evict so a later call can retry it and so a
                        // resolved-undefined is never cached.
                        if (item.idCacheKey) {
                            cache.delete(item.idCacheKey);
                        }
                        if (item.uriCacheKey) {
                            cache.delete(item.uriCacheKey);
                        }
                    }
                    return match;
                })
                .catch((e) => {
                    if (item.idCacheKey) {
                        cache.delete(item.idCacheKey);
                    }
                    if (item.uriCacheKey) {
                        cache.delete(item.uriCacheKey);
                    }
                    throw e;
                });

            // Prevent an unhandled rejection if nobody else awaits this per-ref promise (the primary caller
            // below awaits `loadPromise` directly). Concurrent callers awaiting the cached promise still see
            // the rejection through their own reference.
            perRefPromise.catch(() => undefined);

            // Reuse the per-ref promise as this call's own cache hit so the assembled result awaits it, and
            // register it so later callers share it. Cast is safe: an omitted ref resolves to undefined but
            // is compacted out of the result below (and never survives in the cache).
            item.cacheHit = perRefPromise as Promise<IAttributeDisplayFormMetadataObject>;

            if (item.idCacheKey) {
                cache.set(item.idCacheKey, item.cacheHit);
            }
            if (item.uriCacheKey) {
                cache.set(item.uriCacheKey, item.cacheHit);
            }
        });

        const [loadedFromServer, alreadyInCache] = await Promise.all([
            loadPromise,
            Promise.all(withCacheHits.map((item) => item.cacheHit!)),
        ]);

        const loadedRefs = loadedFromServer.map((item) => item.ref);
        const outputRefs = this.ctx.capabilities.allowsInconsistentRelations
            ? skipMissingReferences(refs, refsToLoad, loadedRefs)
            : refs;

        // Reconstruct the original ordering. Derive the output from what actually resolved (compact) rather
        // than from refsToLoad, so a concurrent caller sharing the in-flight promise of a ref the server
        // omitted does not trip the invariant below.
        const candidates = _compact([...loadedFromServer, ...alreadyInCache]);

        return outputRefs
            .map((ref) => candidates.find((item) => refMatchesMdObject(ref, item, "displayForm")))
            .filter((match): match is IAttributeDisplayFormMetadataObject => {
                // When the backend guarantees consistent relations, every requested ref must resolve.
                if (!match) {
                    invariant(this.ctx.capabilities.allowsInconsistentRelations);
                    return false;
                }
                return true;
            });
    };

    public override getAttributeByDisplayForm = async (ref: ObjRef): Promise<IAttributeMetadataObject> => {
        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).attributesByDisplayForms;

        const idCacheKey = isIdentifierRef(ref) ? ref.identifier : undefined;
        const uriCacheKey = isUriRef(ref) ? ref.uri : undefined;

        let cacheItem = firstDefined([idCacheKey, uriCacheKey].map((key) => key && cache.get(key)));

        if (!cacheItem) {
            cacheItem = super.getAttributeByDisplayForm(ref).catch((e) => {
                if (idCacheKey) {
                    cache.delete(idCacheKey);
                }
                if (uriCacheKey) {
                    cache.delete(uriCacheKey);
                }
                throw e;
            });

            if (idCacheKey) {
                cache.set(idCacheKey, cacheItem);
            }

            if (uriCacheKey) {
                cache.set(uriCacheKey, cacheItem);
            }
        }

        return cacheItem;
    };

    public override getAttribute = (
        ref: ObjRef,
        opts: { include?: ["dataset"] } = {},
    ): Promise<IAttributeMetadataObject> => {
        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).attributes;

        // The `include` option changes the shape of the returned object, so it must be part of the key.
        // With the default (empty) options the key is just the identifier/uri, which lets `getAttribute`
        // share cached entries with the bulk `getAttributes` method.
        const suffix = opts.include?.length ? `:${opts.include.join(",")}` : "";
        const { idCacheKey, uriCacheKey } = refCacheKeys(ref);
        const idKey = idCacheKey && `${idCacheKey}${suffix}`;
        const uriKey = uriCacheKey && `${uriCacheKey}${suffix}`;

        let cacheItem = firstDefined([idKey, uriKey].map((key) => key && cache.get(key)));

        if (!cacheItem) {
            cacheItem = super.getAttribute(ref, opts).catch((e) => {
                if (idKey) {
                    cache.delete(idKey);
                }
                if (uriKey) {
                    cache.delete(uriKey);
                }
                throw e;
            });

            if (idKey) {
                cache.set(idKey, cacheItem);
            }

            if (uriKey) {
                cache.set(uriKey, cacheItem);
            }
        }

        // The shared `attributes` cache can momentarily hold an in-flight bulk entry that resolves to
        // `undefined` for a ref the server omitted. Guard against it so the scalar contract (an attribute
        // or a rejection) is preserved; such a gap is never written back to the cache.
        return cacheItem.then((value) => value ?? this.decorated.getAttribute(ref, opts));
    };

    public override getAttributes = async (refs: ObjRef[]): Promise<IAttributeMetadataObject[]> => {
        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).attributes;

        // Grab a reference to the cache results as soon as possible in case they would get evicted while
        // loading the ones missing from the cache.
        const refsWithCacheResults = refs.map((ref) => {
            const { idCacheKey, uriCacheKey } = refCacheKeys(ref);
            const cacheHit = firstDefined([idCacheKey, uriCacheKey].map((key) => key && cache.get(key)));
            return {
                ref,
                idCacheKey,
                uriCacheKey,
                cacheHit: cacheHit as Promise<IAttributeMetadataObject | undefined> | undefined,
            };
        });

        const [withCacheHits, withoutCacheHits] = _partition(
            refsWithCacheResults,
            ({ cacheHit }) => !!cacheHit,
        );

        const refsToLoad = withoutCacheHits.map((item) => item.ref);

        // Use a single shared load promise so that concurrent callers asking for the same uncached refs
        // collapse onto one underlying request. Per-ref promises are derived from it and registered into
        // the cache synchronously - before any await - so a concurrent caller sees the in-flight promise.
        const loadPromise =
            refsToLoad.length > 0
                ? Promise.resolve(this.decorated.getAttributes(refsToLoad))
                : Promise.resolve([] as IAttributeMetadataObject[]);

        withoutCacheHits.forEach((item) => {
            const perRefPromise = loadPromise
                .then((loaded) => {
                    const match = loaded.find((attribute) =>
                        refMatchesMdObject(item.ref, attribute, "attribute"),
                    );
                    if (!match) {
                        // The server omitted this ref; evict so a later call can retry it.
                        if (item.idCacheKey) {
                            cache.delete(item.idCacheKey);
                        }
                        if (item.uriCacheKey) {
                            cache.delete(item.uriCacheKey);
                        }
                    }
                    return match;
                })
                .catch((e) => {
                    if (item.idCacheKey) {
                        cache.delete(item.idCacheKey);
                    }
                    if (item.uriCacheKey) {
                        cache.delete(item.uriCacheKey);
                    }
                    throw e;
                });

            // Prevent an unhandled rejection if nobody else awaits this per-ref promise (the primary caller
            // below awaits `loadPromise` directly). Concurrent callers awaiting the cached promise still see
            // the rejection through their own reference.
            perRefPromise.catch(() => undefined);

            item.cacheHit = perRefPromise;

            if (item.idCacheKey) {
                cache.set(item.idCacheKey, perRefPromise);
            }
            if (item.uriCacheKey) {
                cache.set(item.uriCacheKey, perRefPromise);
            }
        });

        const [loadedFromServer, alreadyInCache] = await Promise.all([
            loadPromise,
            Promise.all(withCacheHits.map((item) => item.cacheHit!)),
        ]);

        const loadedRefs = loadedFromServer.map((item) => item.ref);
        const outputRefs = this.ctx.capabilities.allowsInconsistentRelations
            ? skipMissingReferences(refs, refsToLoad, loadedRefs)
            : refs;

        // reconstruct the original ordering
        const candidates = _compact([...loadedFromServer, ...alreadyInCache]);

        return outputRefs
            .map((ref) => candidates.find((item) => refMatchesMdObject(ref, item, "attribute")))
            .filter((match): match is IAttributeMetadataObject => {
                // When the backend guarantees consistent relations, every requested ref must resolve.
                if (!match) {
                    invariant(this.ctx.capabilities.allowsInconsistentRelations);
                    return false;
                }
                return true;
            });
    };

    public override getCommonAttributes = (attributeRefs: ObjRef[]): Promise<ObjRef[]> => {
        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).commonAttributes;
        const cacheKey = refSetCacheKey(attributeRefs);

        let result = cache.get(cacheKey);

        if (!result) {
            result = super.getCommonAttributes(attributeRefs).catch((e) => {
                cache.delete(cacheKey);
                throw e;
            });

            cache.set(cacheKey, result);
        }

        return result;
    };

    public override getCommonAttributesBatch = (attributesRefsBatch: ObjRef[][]): Promise<ObjRef[][]> => {
        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).commonAttributesBatch;
        const cacheKey = new SparkMD5()
            .append(stringify(attributesRefsBatch.map(refSetCacheKey)) || "undefined")
            .end();

        let result = cache.get(cacheKey);

        if (!result) {
            result = super.getCommonAttributesBatch(attributesRefsBatch).catch((e) => {
                cache.delete(cacheKey);
                throw e;
            });

            cache.set(cacheKey, result);
        }

        return result;
    };

    public override getConnectedAttributesByDisplayForm = (
        ref: ObjRef,
        options?: IConnectedAttributesOptions,
    ): Promise<ObjRef[]> => {
        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).connectedAttributes;

        // The ref is serialized rather than reduced to its identifier: a computed attribute's
        // display form and a label may share an id, and this cache must not conflate them. The
        // option changes the result set, so it is part of the key too.
        const optionsSuffix = options?.includeComputedAttributes ? ":withComputedAttributes" : "";
        const cacheKey = `${serializeObjRef(ref)}${optionsSuffix}`;

        let cacheItem = cache.get(cacheKey);

        if (!cacheItem) {
            cacheItem = super.getConnectedAttributesByDisplayForm(ref, options).catch((e) => {
                cache.delete(cacheKey);
                throw e;
            });

            cache.set(cacheKey, cacheItem);
        }

        return cacheItem;
    };

    override getAttributeDatasetMeta = async (ref: ObjRef): Promise<IMetadataObject> => {
        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).dataSetsMeta;

        const idCacheKey = isIdentifierRef(ref) ? ref.identifier : undefined;

        let cacheItem = idCacheKey && cache.get(idCacheKey);

        if (!cacheItem) {
            cacheItem = super.getAttributeDatasetMeta(ref).catch((e) => {
                if (idCacheKey) {
                    cache.delete(idCacheKey);
                }
                throw e;
            });

            if (idCacheKey) {
                cache.set(idCacheKey, cacheItem);
            }
        }

        return cacheItem;
    };

    override updateAttributeMeta(
        updatedAttribute: Partial<IMetadataObjectBase> & IMetadataObjectIdentity,
    ): Promise<IAttributeMetadataObject> {
        return this.decorated.updateAttributeMeta(updatedAttribute);
    }

    public override async getAttributesWithReferences(refs: ObjRef[]): Promise<IAttributeWithReferences[]> {
        const attributesCache = getOrCreateAttributeCache(this.ctx, this.workspace).attributesWithReferences;
        const attributeByDfCache = getOrCreateAttributeCache(
            this.ctx,
            this.workspace,
        ).attributesByDisplayForms;
        const dataSetByAttributeCache = getOrCreateAttributeCache(this.ctx, this.workspace).dataSetsMeta;

        // grab a reference to the cache results as soon as possible in case they would get evicted while
        // loading the ones with missing data in cache; then we might not be able to call cache.get again
        // and be guaranteed to get the data
        const refsWithCacheResults: {
            ref: ObjRef;
            cacheKey: string | undefined;
            cacheHit: Promise<IAttributeWithReferences | undefined> | undefined;
        }[] = [];

        for (const ref of refs) {
            const cacheKey = isIdentifierRef(ref) ? ref.identifier : undefined;

            // First, reuse an in-flight/settled result registered for this exact display form so that N
            // concurrent callers for the same ref share a single underlying bulk request (in-flight dedupe).
            let cacheHit = cacheKey ? attributesCache.get(cacheKey) : undefined;

            // Otherwise fall back to the display-form-keyed secondary caches (as on master): once an
            // attribute has been loaded for ANY of its display forms, attributesByDisplayForms holds every
            // display form of that attribute, so a request for a sibling display form is still a cache hit
            // and no request is fired. This keeps the outgoing request set identical to master.
            if (!cacheHit) {
                const attrCacheHit = cacheKey ? attributeByDfCache.get(cacheKey) : undefined;
                const attributeFromCache = attrCacheHit ? await attrCacheHit : undefined;

                const dataSetCacheKey =
                    attributeFromCache && isIdentifierRef(attributeFromCache.ref)
                        ? attributeFromCache.ref.identifier
                        : undefined;
                const dataSetCacheHit = dataSetCacheKey
                    ? dataSetByAttributeCache.get(dataSetCacheKey)
                    : undefined;
                const dataSetFromCache = dataSetCacheHit ? await dataSetCacheHit : undefined;

                cacheHit =
                    attributeFromCache && dataSetFromCache
                        ? Promise.resolve({
                              attribute: attributeFromCache,
                              dataSet: dataSetFromCache,
                          } as IAttributeWithReferences)
                        : undefined;
            }

            refsWithCacheResults.push({ ref, cacheKey, cacheHit });
        }

        const refsToLoad = refsWithCacheResults.filter((item) => !item.cacheHit).map((item) => item.ref);

        // fire a SINGLE bulk request for the misses
        const loadPromise: Promise<IAttributeWithReferences[]> =
            refsToLoad.length > 0
                ? this.decorated.getAttributesWithReferences(refsToLoad)
                : Promise.resolve([]);

        // Synchronously (before awaiting) derive a per-ref promise from the single bulk request and register
        // it in the cache, so concurrent callers for the same display form share this in-flight request
        // instead of firing their own. Keep input ordering.
        const entries = refsWithCacheResults.map((item) => {
            if (item.cacheHit) {
                return { ref: item.ref, cacheKey: item.cacheKey, promise: item.cacheHit };
            }

            const { cacheKey } = item;
            const promise = loadPromise
                .then((loaded) => {
                    const match = loaded.find((awr) =>
                        awr.attribute.displayForms.some((df) => areObjRefsEqual(item.ref, df.ref)),
                    );
                    if (!match && cacheKey) {
                        // The server omitted this ref (inconsistent relations); evict so a later call can
                        // retry it and so a concurrent caller does not observe a cached resolved-undefined.
                        attributesCache.delete(cacheKey);
                    }
                    return match;
                })
                .catch((e) => {
                    if (cacheKey) {
                        attributesCache.delete(cacheKey);
                    }
                    throw e;
                });

            if (cacheKey) {
                attributesCache.set(cacheKey, promise);
            }

            return { ref: item.ref, cacheKey, promise };
        });

        // await every promise (also marks in-flight rejections as handled -> no unhandled rejections);
        // resolved is aligned with the input refs ordering, entries may be undefined for omitted refs
        const resolved = await Promise.all(entries.map((entry) => entry.promise));

        // keep populating the secondary caches for the loaded items: attribute-by-display-form for EVERY
        // display form and dataset-by-attribute, so subsequent reads for the same attribute - including a
        // sibling display form or a scalar read - are served from cache, exactly as on master
        const loadedFromServer = await loadPromise;
        loadedFromServer.forEach((loaded) => {
            loaded.attribute.displayForms.forEach((displayForm) => {
                void this.cacheAttributeByDisplayForm(displayForm.ref, loaded.attribute);
            });

            if (loaded.dataSet) {
                void this.cacheAttributeDataSetMeta(loaded.attribute.ref, loaded.dataSet);
            }
        });

        // candidates are the values that actually resolved (per-ref, aligned with the input refs)
        const candidates = resolved.filter((item): item is IAttributeWithReferences => item !== undefined);

        // mirror the previous capability branch: with inconsistent relations we drop server-omitted refs
        // (skipMissingReferences), otherwise every requested ref must resolve and a match miss throws below
        const loadedRefs = loadedFromServer.flatMap((item) =>
            item.attribute.displayForms.map((df) => df.ref),
        );
        const outputRefs = this.ctx.capabilities.allowsInconsistentRelations
            ? skipMissingReferences(refs, refsToLoad, loadedRefs)
            : refs;

        // reconstruct the output preserving input ordering
        return outputRefs
            .map((ref) =>
                candidates.find((item) =>
                    item.attribute.displayForms.some((df) => areObjRefsEqual(ref, df.ref)),
                ),
            )
            .filter((match): match is IAttributeWithReferences => {
                // When the backend guarantees consistent relations, every requested ref must resolve;
                // surface (rather than silently drop) any per-ref match miss.
                if (!match) {
                    invariant(this.ctx.capabilities.allowsInconsistentRelations);
                    return false;
                }
                return true;
            });
    }

    private cacheAttributeByDisplayForm = (displayFormRef: ObjRef, attribute: IAttributeMetadataObject) => {
        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).attributesByDisplayForms;

        const idCacheKey = isIdentifierRef(displayFormRef) ? displayFormRef.identifier : undefined;

        let cacheItem = idCacheKey && cache.get(idCacheKey);

        if (!cacheItem) {
            cacheItem = new Promise<IAttributeMetadataObject>((resolve) => resolve(attribute));

            if (idCacheKey) {
                cache.set(idCacheKey, cacheItem);
            }
        }

        return cacheItem;
    };

    private cacheAttributeDataSetMeta = (attributeRef: ObjRef, dataSet: IMetadataObject) => {
        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).dataSetsMeta;

        const idCacheKey = isIdentifierRef(attributeRef) ? attributeRef.identifier : undefined;

        let cacheItem = idCacheKey && cache.get(idCacheKey);

        if (!cacheItem) {
            cacheItem = new Promise<IMetadataObject>((resolve) => resolve(dataSet));

            if (idCacheKey) {
                cache.set(idCacheKey, cacheItem);
            }
        }

        return cacheItem;
    };

    public override elements(): IElementsQueryFactory {
        const decorated = this.decorated.elements();
        return cachingEnabled(this.ctx.config.maxAttributeElementResultsPerWorkspace)
            ? new CachedElementsQueryFactory(decorated, this.ctx, this.workspace)
            : decorated;
    }
}

//AUTOMATIONS CACHING

function getOrCreateAutomationsCache(ctx: CachingContext, workspace: string): AutomationCacheEntry {
    const cache = ctx.caches.workspaceAutomations!;
    let cacheEntry = cache.get(workspace);

    if (!cacheEntry) {
        cacheEntry = {
            automations: new LRUCache<string, Promise<IAutomationMetadataObject[]>>({
                max: ctx.config.maxAutomationsWorkspaces!,
            }),
            queries: new LRUCache<string, Promise<IAutomationsQueryResult>>({
                max: ctx.config.maxAutomationsWorkspaces!,
            }),
        };
        cache.set(workspace, cacheEntry);
    }

    return cacheEntry;
}

class CachedAutomationsQueryFactory extends DecoratedAutomationsQuery {
    private settings: {
        size: number;
        page: number;
        author: string | null;
        recipient: string | null;
        externalRecipient: string | null;
        user: string | null;
        dashboard: string | null;
        status: string | null;
        filter: { title?: string };
        sort: NonNullable<unknown>;
        type: AutomationType | undefined;
        totalCount: number | undefined;
        authorFilterType: AutomationFilterType;
        recipientFilterType: AutomationFilterType;
        dashboardFilterType: AutomationFilterType;
        statusFilterType: AutomationFilterType;
    } = {
        size: 100,
        page: 0,
        author: null,
        recipient: null,
        externalRecipient: null,
        user: null,
        dashboard: null,
        status: null,
        filter: {},
        sort: {},
        type: undefined,
        totalCount: undefined,
        authorFilterType: "exact",
        recipientFilterType: "exact",
        dashboardFilterType: "exact",
        statusFilterType: "exact",
    };

    constructor(
        decorated: IAutomationsQuery,
        private readonly ctx: CachingContext,
        private readonly workspace: string,
        private readonly options: IGetAutomationsQueryOptions = {},
    ) {
        super(decorated);
    }

    override withSize(size: number): IAutomationsQuery {
        this.settings.size = size;
        super.withSize(size);
        return this;
    }

    override withPage(page: number): IAutomationsQuery {
        this.settings.page = page;
        super.withPage(page);
        return this;
    }

    override withFilter(filter: { title?: string }): IAutomationsQuery {
        this.settings.filter = { ...filter };
        this.settings.totalCount = undefined;
        super.withFilter(filter);
        return this;
    }

    override withSorting(sort: string[]): IAutomationsQuery {
        this.settings.sort = { sort };
        super.withSorting(sort);
        return this;
    }

    override withType(type: AutomationType): IAutomationsQuery {
        this.settings.type = type;
        super.withType(type);
        return this;
    }

    override withAuthor(author: string, filterType = "exact" as AutomationFilterType): IAutomationsQuery {
        this.settings.author = author;
        super.withAuthor(author, filterType);
        return this;
    }

    override withRecipient(
        recipient: string,
        filterType = "exact" as AutomationFilterType,
    ): IAutomationsQuery {
        this.settings.recipient = recipient;
        super.withRecipient(recipient, filterType);
        return this;
    }

    override withExternalRecipient(externalRecipient: string): IAutomationsQuery {
        this.settings.externalRecipient = externalRecipient;
        super.withExternalRecipient(externalRecipient);
        return this;
    }

    override withUser(user: string): IAutomationsQuery {
        this.settings.user = user;
        super.withUser(user);
        return this;
    }

    override withDashboard(
        dashboard: string,
        filterType = "exact" as AutomationFilterType,
    ): IAutomationsQuery {
        this.settings.dashboard = dashboard;
        super.withDashboard(dashboard, filterType);
        return this;
    }

    override withStatus(status: string, filterType = "exact" as AutomationFilterType): IAutomationsQuery {
        this.settings.status = status;
        super.withStatus(status, filterType);
        return this;
    }

    public override query(): Promise<IAutomationsQueryResult> {
        const cache = getOrCreateAutomationsCache(this.ctx, this.workspace);
        // the options change what the results contain, so they are part of the key
        const key = stringify({ ...this.settings, options: this.options }) || "undefined";

        const result = cache.queries.get(key);

        if (!result) {
            const promise = super.query().catch((e) => {
                cache.queries.delete(key);
                throw e;
            });

            cache.queries.set(key, promise);
            return promise;
        }

        return result;
    }

    override async queryAll(): Promise<IAutomationMetadataObject[]> {
        const firstQuery = await this.query();
        return firstQuery.all();
    }
}

class WithAutomationsCaching extends DecoratedWorkspaceAutomationsService {
    constructor(
        decorated: IWorkspaceAutomationService,
        private readonly ctx: CachingContext,
        private readonly workspace: string,
    ) {
        super(decorated);
    }

    public override getAutomations(options?: IGetAutomationsOptions): Promise<IAutomationMetadataObject[]> {
        const cache = getOrCreateAutomationsCache(this.ctx, this.workspace).automations;
        const key = stringify(options) || "undefined";

        const result = cache.get(key);

        if (!result) {
            const promise = super.getAutomations(options).catch((e) => {
                cache.delete(key);
                throw e;
            });

            cache.set(key, promise);
            return promise;
        }

        return result;
    }

    public override async createAutomation(
        automation: IAutomationMetadataObjectDefinition,
        options?: IGetAutomationOptions,
        rawExportExecutions?: AutomationRawExportExecutions,
    ): Promise<IAutomationMetadataObject> {
        const cache = getOrCreateAutomationsCache(this.ctx, this.workspace);
        const result = await super.createAutomation(automation, options, rawExportExecutions);
        cache.automations.clear();
        cache.queries.clear();
        return result;
    }

    public override async updateAutomation(
        automation: IAutomationMetadataObject,
        options?: IGetAutomationOptions,
        rawExportExecutions?: AutomationRawExportExecutions,
    ): Promise<IAutomationMetadataObject> {
        const cache = getOrCreateAutomationsCache(this.ctx, this.workspace);
        const result = await super.updateAutomation(automation, options, rawExportExecutions);
        cache.automations.clear();
        cache.queries.clear();
        return result;
    }

    public override async deleteAutomation(id: string): Promise<void> {
        const cache = getOrCreateAutomationsCache(this.ctx, this.workspace);
        await super.deleteAutomation(id);
        cache.automations.clear();
        cache.queries.clear();
    }

    public override async deleteAutomations(ids: string[]): Promise<void> {
        const cache = getOrCreateAutomationsCache(this.ctx, this.workspace);
        await super.deleteAutomations(ids);
        cache.automations.clear();
        cache.queries.clear();
    }

    public override async unsubscribeAutomation(id: string): Promise<void> {
        const cache = getOrCreateAutomationsCache(this.ctx, this.workspace);
        await super.unsubscribeAutomation(id);
        cache.automations.clear();
        cache.queries.clear();
    }

    public override async unsubscribeAutomations(ids: string[]): Promise<void> {
        const cache = getOrCreateAutomationsCache(this.ctx, this.workspace);
        await super.unsubscribeAutomations(ids);
        cache.automations.clear();
        cache.queries.clear();
    }

    public override async pauseAutomation(id: string): Promise<void> {
        const cache = getOrCreateAutomationsCache(this.ctx, this.workspace);
        await super.pauseAutomation(id);
        cache.automations.clear();
        cache.queries.clear();
    }

    public override async pauseAutomations(ids: string[]): Promise<void> {
        const cache = getOrCreateAutomationsCache(this.ctx, this.workspace);
        await super.pauseAutomations(ids);
        cache.automations.clear();
        cache.queries.clear();
    }

    public override async resumeAutomation(id: string): Promise<void> {
        const cache = getOrCreateAutomationsCache(this.ctx, this.workspace);
        await super.resumeAutomation(id);
        cache.automations.clear();
        cache.queries.clear();
    }

    public override async resumeAutomations(ids: string[]): Promise<void> {
        const cache = getOrCreateAutomationsCache(this.ctx, this.workspace);
        await super.resumeAutomations(ids);
        cache.automations.clear();
        cache.queries.clear();
    }

    override getAutomationsQuery(options?: IGetAutomationsQueryOptions): IAutomationsQuery {
        return new CachedAutomationsQueryFactory(
            super.getAutomationsQuery(options),
            this.ctx,
            this.workspace,
            options,
        );
    }
}

//
// INSIGHTS CACHING
//

function insightCacheKey(ref: ObjRef, options?: IGetInsightOptions): string {
    const fingerprint = stringify(options ?? {}) || "undefined";
    return new SparkMD5().append(serializeObjRef(ref)).append(fingerprint).end();
}

function getOrCreateInsightsCache(ctx: CachingContext, workspace: string): InsightsCacheEntry {
    const cache = ctx.caches.workspaceInsights!;
    let cacheEntry = cache.get(workspace);

    if (!cacheEntry) {
        cacheEntry = {
            insights: new LRUCache<string, Promise<IInsight>>({
                max: ctx.config.maxInsightsPerWorkspace!,
            }),
        };
        cache.set(workspace, cacheEntry);
    }

    return cacheEntry;
}

class WithInsightsCaching extends DecoratedWorkspaceInsightsService {
    constructor(
        decorated: IWorkspaceInsightsService,
        private readonly ctx: CachingContext,
        workspace: string,
    ) {
        super(decorated, workspace);
    }

    public override getInsight = (ref: ObjRef, options?: IGetInsightOptions): Promise<IInsight> => {
        const cache = getOrCreateInsightsCache(this.ctx, this.workspace).insights;
        const cacheKey = insightCacheKey(ref, options);

        let insight = cache.get(cacheKey);

        if (!insight) {
            insight = this.decorated.getInsight(ref, options).catch((e) => {
                cache.delete(cacheKey);
                throw e;
            });

            cache.set(cacheKey, insight);
        }

        return insight;
    };

    // Insight mutations are not cached, but they must invalidate the read cache so that edits
    // made during a session are never served stale (the SDK has no separate invalidation signal).
    public override async createInsight(
        insight: IInsightDefinitionWithOptionalIdentity,
        generateId?: boolean,
    ): Promise<IInsight> {
        try {
            return await super.createInsight(insight, generateId);
        } finally {
            this.invalidateCache();
        }
    }

    public override async updateInsight(insight: IInsight): Promise<IInsight> {
        try {
            return await super.updateInsight(insight);
        } finally {
            this.invalidateCache();
        }
    }

    public override async updateInsightMeta(
        insight: Partial<IMetadataObjectBase> & IMetadataObjectIdentity,
    ): Promise<IInsight> {
        try {
            return await super.updateInsightMeta(insight);
        } finally {
            this.invalidateCache();
        }
    }

    public override async setCertification(
        ref: ObjRef,
        certification?: IObjectCertificationWrite,
    ): Promise<void> {
        try {
            await super.setCertification(ref, certification);
        } finally {
            this.invalidateCache();
        }
    }

    public override async deleteInsight(ref: ObjRef): Promise<void> {
        try {
            await super.deleteInsight(ref);
        } finally {
            this.invalidateCache();
        }
    }

    private invalidateCache = (): void => {
        getOrCreateInsightsCache(this.ctx, this.workspace).insights.clear();
    };
}

function cachedInsights(ctx: CachingContext): InsightsDecoratorFactory {
    return (original, workspace) => new WithInsightsCaching(original, ctx, workspace);
}

// A cached insight carries the caller's own permissions, so a sharing change must not serve it stale.
class WithInsightPermissionsInvalidation extends DecoratedWorkspaceObjectPermissionsService {
    constructor(
        decorated: IWorkspaceObjectPermissionsService,
        private readonly ctx: CachingContext,
        private readonly workspace: string,
    ) {
        super(decorated);
    }

    public override async manageObjectPermissions(
        target: IObjectPermissionsObject,
        grantees: IGranularAccessGrantee[],
    ): Promise<void> {
        try {
            await super.manageObjectPermissions(target, grantees);
        } finally {
            if (target.kind === "insight") {
                getOrCreateInsightsCache(this.ctx, this.workspace).insights.clear();
            }
        }
    }
}

function insightPermissionsInvalidation(ctx: CachingContext): ObjectPermissionsDecoratorFactory {
    return (original, workspace) => new WithInsightPermissionsInvalidation(original, ctx, workspace);
}

//
// ANALYTICS AS CODE
//

// A deploy replaces the whole LDM and all analytical objects.
// Child workspaces inherit them, so clear the caches of all workspaces, not only this one.
class WithAnalyticsAsCodeInvalidation implements IWorkspaceAnalyticsAsCodeService {
    constructor(
        private readonly decorated: IWorkspaceAnalyticsAsCodeService,
        private readonly ctx: CachingContext,
    ) {}

    public async deploy(
        documents: AnalyticsAsCodeDocument[],
        options?: IAnalyticsAsCodeDeployOptions,
    ): Promise<void> {
        try {
            await this.decorated.deploy(documents, options);
        } finally {
            const { caches } = this.ctx;
            caches.execution?.clear();
            caches.workspaceCatalogs?.clear();
            caches.workspaceAttributes?.clear();
            caches.workspaceAutomations?.clear();
            caches.workspaceInsights?.clear();
            caches.workspaceFacts?.clear();
            caches.workspaceMeasures?.clear();
            caches.workspaceDatasets?.clear();
        }
    }
}

function analyticsAsCodeInvalidation(ctx: CachingContext): AnalyticsAsCodeDecoratorFactory {
    return (original) => new WithAnalyticsAsCodeInvalidation(original, ctx);
}

//
// FACTS CACHING
//

function factsIncludeKeySuffix(opts?: { include?: ["dataset"] }): string {
    return opts?.include?.length ? `:${opts.include.join(",")}` : "";
}

function getOrCreateFactsCache(ctx: CachingContext, workspace: string): FactsCacheEntry {
    const cache = ctx.caches.workspaceFacts!;
    let cacheEntry = cache.get(workspace);

    if (!cacheEntry) {
        cacheEntry = {
            facts: new LRUCache<string, Promise<IFactMetadataObject>>({
                max: ctx.config.maxFactsPerWorkspace!,
            }),
            factDatasetsMeta: new LRUCache<string, Promise<IMetadataObject>>({
                max: ctx.config.maxFactsPerWorkspace!,
            }),
        };
        cache.set(workspace, cacheEntry);
    }

    return cacheEntry;
}

class WithFactsCaching extends DecoratedWorkspaceFactsService {
    constructor(
        decorated: IWorkspaceFactsService,
        private readonly ctx: CachingContext,
        private readonly workspace: string,
    ) {
        super(decorated);
    }

    public override getFact = (
        ref: ObjRef,
        opts?: { include?: ["dataset"] },
    ): Promise<IFactMetadataObject> => {
        const cache = getOrCreateFactsCache(this.ctx, this.workspace).facts;

        const suffix = factsIncludeKeySuffix(opts);
        const idCacheKey = isIdentifierRef(ref) ? `${ref.identifier}${suffix}` : undefined;
        const uriCacheKey = isUriRef(ref) ? `${ref.uri}${suffix}` : undefined;

        let cacheItem = firstDefined([idCacheKey, uriCacheKey].map((key) => key && cache.get(key)));

        if (!cacheItem) {
            cacheItem = super.getFact(ref, opts).catch((e) => {
                if (idCacheKey) {
                    cache.delete(idCacheKey);
                }
                if (uriCacheKey) {
                    cache.delete(uriCacheKey);
                }
                throw e;
            });

            if (idCacheKey) {
                cache.set(idCacheKey, cacheItem);
            }

            if (uriCacheKey) {
                cache.set(uriCacheKey, cacheItem);
            }
        }

        return cacheItem;
    };

    public override getFactDatasetMeta = (ref: ObjRef): Promise<IMetadataObject> => {
        const cache = getOrCreateFactsCache(this.ctx, this.workspace).factDatasetsMeta;

        const idCacheKey = isIdentifierRef(ref) ? ref.identifier : undefined;
        const uriCacheKey = isUriRef(ref) ? ref.uri : undefined;

        let cacheItem = firstDefined([idCacheKey, uriCacheKey].map((key) => key && cache.get(key)));

        if (!cacheItem) {
            cacheItem = super.getFactDatasetMeta(ref).catch((e) => {
                if (idCacheKey) {
                    cache.delete(idCacheKey);
                }
                if (uriCacheKey) {
                    cache.delete(uriCacheKey);
                }
                throw e;
            });

            if (idCacheKey) {
                cache.set(idCacheKey, cacheItem);
            }

            if (uriCacheKey) {
                cache.set(uriCacheKey, cacheItem);
            }
        }

        return cacheItem;
    };
}

//
// MEASURES CACHING
//

function getOrCreateMeasuresCache(ctx: CachingContext, workspace: string): MeasureCacheEntry {
    const cache = ctx.caches.workspaceMeasures!;
    let cacheEntry = cache.get(workspace);

    if (!cacheEntry) {
        cacheEntry = {
            expressionTokens: new LRUCache<string, Promise<IMeasureExpressionToken[]>>({
                max: ctx.config.maxMeasuresPerWorkspace!,
            }),
            referencingObjects: new LRUCache<string, Promise<IMeasureReferencing>>({
                max: ctx.config.maxMeasuresPerWorkspace!,
            }),
        };
        cache.set(workspace, cacheEntry);
    }

    return cacheEntry;
}

class WithMeasuresCaching extends DecoratedWorkspaceMeasuresService {
    constructor(
        decorated: IWorkspaceMeasuresService,
        private readonly ctx: CachingContext,
        private readonly workspace: string,
    ) {
        super(decorated);
    }

    public override getMeasureExpressionTokens = (ref: ObjRef): Promise<IMeasureExpressionToken[]> => {
        const cache = getOrCreateMeasuresCache(this.ctx, this.workspace).expressionTokens;

        const idCacheKey = isIdentifierRef(ref) ? ref.identifier : undefined;
        const uriCacheKey = isUriRef(ref) ? ref.uri : undefined;

        let cacheItem = firstDefined([idCacheKey, uriCacheKey].map((key) => key && cache.get(key)));

        if (!cacheItem) {
            cacheItem = super.getMeasureExpressionTokens(ref).catch((e) => {
                if (idCacheKey) {
                    cache.delete(idCacheKey);
                }
                if (uriCacheKey) {
                    cache.delete(uriCacheKey);
                }
                throw e;
            });

            if (idCacheKey) {
                cache.set(idCacheKey, cacheItem);
            }

            if (uriCacheKey) {
                cache.set(uriCacheKey, cacheItem);
            }
        }

        return cacheItem;
    };

    public override getMeasureReferencingObjects = (measureRef: ObjRef): Promise<IMeasureReferencing> => {
        const cache = getOrCreateMeasuresCache(this.ctx, this.workspace).referencingObjects;

        const idCacheKey = isIdentifierRef(measureRef) ? measureRef.identifier : undefined;
        const uriCacheKey = isUriRef(measureRef) ? measureRef.uri : undefined;

        let cacheItem = firstDefined([idCacheKey, uriCacheKey].map((key) => key && cache.get(key)));

        if (!cacheItem) {
            cacheItem = super.getMeasureReferencingObjects(measureRef).catch((e) => {
                if (idCacheKey) {
                    cache.delete(idCacheKey);
                }
                if (uriCacheKey) {
                    cache.delete(uriCacheKey);
                }
                throw e;
            });

            if (idCacheKey) {
                cache.set(idCacheKey, cacheItem);
            }

            if (uriCacheKey) {
                cache.set(uriCacheKey, cacheItem);
            }
        }

        return cacheItem;
    };
}

function cachedMeasures(ctx: CachingContext): MeasuresDecoratorFactory {
    return (original, workspace) => new WithMeasuresCaching(original, ctx, workspace);
}

//
// Datasets caching
//

function getOrCreateDatasetsCache(ctx: CachingContext, workspace: string): DatasetCacheEntry {
    const cache = ctx.caches.workspaceDatasets!;
    let cacheEntry = cache.get(workspace);

    if (!cacheEntry) {
        cacheEntry = {
            datasets: new LRUCache<string, Promise<IDataSetMetadataObject>>({
                max: ctx.config.maxDatasetsPerWorkspace!,
            }),
        };
        cache.set(workspace, cacheEntry);
    }

    return cacheEntry;
}

class WithDatasetsCaching extends DecoratedWorkspaceDatasetsService {
    constructor(
        decorated: IWorkspaceDatasetsService,
        private readonly ctx: CachingContext,
        private readonly workspace: string,
    ) {
        super(decorated);
    }

    // Pattern 1: scalar read keyed by ref identifier/uri (mirrors getAttributeByDisplayForm).
    public override getDataset = (ref: ObjRef): Promise<IDataSetMetadataObject> => {
        const cache = getOrCreateDatasetsCache(this.ctx, this.workspace).datasets;

        const idCacheKey = isIdentifierRef(ref) ? ref.identifier : undefined;
        const uriCacheKey = isUriRef(ref) ? ref.uri : undefined;

        let cacheItem = firstDefined([idCacheKey, uriCacheKey].map((key) => key && cache.get(key)));

        if (!cacheItem) {
            cacheItem = super.getDataset(ref).catch((e) => {
                if (idCacheKey) {
                    cache.delete(idCacheKey);
                }
                if (uriCacheKey) {
                    cache.delete(uriCacheKey);
                }
                throw e;
            });

            if (idCacheKey) {
                cache.set(idCacheKey, cacheItem);
            }

            if (uriCacheKey) {
                cache.set(uriCacheKey, cacheItem);
            }
        }

        return cacheItem;
    };

    // Pattern 2 (the pilot): bulk read that de-duplicates in-flight requests. A single underlying
    // load promise is issued for the missing refs and the per-ref promises derived from it are
    // registered in the cache synchronously, before awaiting, so concurrent callers share them.
    public override getDataSets = async (refs: ObjRef[]): Promise<IDataSetMetadataObject[]> => {
        const cache = getOrCreateDatasetsCache(this.ctx, this.workspace).datasets;

        // Grab references to the cache results as soon as possible in case they would get evicted
        // while loading the ones missing from the cache.
        const entries = refs.map((ref) => {
            const idCacheKey = isIdentifierRef(ref) ? ref.identifier : undefined;
            const uriCacheKey = isUriRef(ref) ? ref.uri : undefined;
            const cacheHit = firstDefined([idCacheKey, uriCacheKey].map((key) => key && cache.get(key)));

            return {
                ref,
                idCacheKey,
                uriCacheKey,
                promise: cacheHit as Promise<IDataSetMetadataObject> | undefined,
            };
        });

        const missing = entries.filter((entry) => !entry.promise);

        if (missing.length > 0) {
            // Single underlying request shared by every missing ref.
            const loadPromise = this.decorated.getDataSets(missing.map((entry) => entry.ref));
            // Attach a no-op handler so the shared promise never produces an unhandled rejection;
            // the per-ref promises below carry the real error handling.
            loadPromise.catch(() => undefined);

            missing.forEach((entry) => {
                const perRefPromise = loadPromise.then((loaded) => {
                    const match = loaded.find((dataSet) => refMatchesMdObject(entry.ref, dataSet, "dataSet"));

                    // The backend may omit refs it could not resolve (inconsistent relations).
                    // Evict the omitted ref so it is not cached and gets reloaded next time.
                    if (!match) {
                        if (entry.idCacheKey) {
                            cache.delete(entry.idCacheKey);
                        }
                        if (entry.uriCacheKey) {
                            cache.delete(entry.uriCacheKey);
                        }
                    }

                    return match;
                });

                // Evict on error so a rejected promise is never left cached.
                const guarded = perRefPromise.catch((e) => {
                    if (entry.idCacheKey) {
                        cache.delete(entry.idCacheKey);
                    }
                    if (entry.uriCacheKey) {
                        cache.delete(entry.uriCacheKey);
                    }
                    throw e;
                }) as Promise<IDataSetMetadataObject>;

                if (entry.idCacheKey) {
                    cache.set(entry.idCacheKey, guarded);
                }
                if (entry.uriCacheKey) {
                    cache.set(entry.uriCacheKey, guarded);
                }

                entry.promise = guarded;
            });
        }

        // Derive the output from what actually resolved, preserving the input ordering and
        // dropping refs that the backend omitted. Omitted refs resolve to `undefined` (see the
        // `match` lookup above), so genuine backend rejections still propagate and are not masked.
        const resolved = await Promise.all(entries.map((entry) => entry.promise!));

        return resolved.filter((dataSet): dataSet is IDataSetMetadataObject => dataSet !== undefined);
    };
}

function cachedDatasets(ctx: CachingContext): DatasetsDecoratorFactory {
    return (original, workspace) => new WithDatasetsCaching(original, ctx, workspace);
}

//
// ORGANIZATION EXPORT TEMPLATES CACHING
//

class WithOrganizationExportTemplatesCaching extends DecoratedOrganizationExportTemplatesService {
    constructor(
        decorated: IOrganizationExportTemplatesService,
        private readonly ctx: CachingContext,
        private readonly organizationId: string,
    ) {
        super(decorated);
    }

    public override getExportTemplates(): Promise<IExportTemplate[]> {
        const cache = this.ctx.caches.organizationExportTemplates!;
        const key = this.organizationId;

        const result = cache.get(key);

        if (!result) {
            const promise: Promise<IExportTemplate[]> = super.getExportTemplates().catch((e) => {
                // Only evict our own failed promise — a newer in-flight request may already own the
                // key (after invalidation or LRU eviction) and must not be dropped.
                if (cache.get(key) === promise) {
                    cache.delete(key);
                }
                throw e;
            });

            cache.set(key, promise);
            return promise;
        }

        return result;
    }

    public override async createExportTemplate(
        template: IExportTemplateDefinition,
    ): Promise<IExportTemplate> {
        const result = await super.createExportTemplate(template);
        this.invalidateCache();
        return result;
    }

    public override async patchExportTemplate(
        ref: ObjRef,
        template: Partial<IExportTemplateDefinition>,
    ): Promise<IExportTemplate> {
        const result = await super.patchExportTemplate(ref, template);
        this.invalidateCache();
        return result;
    }

    public override async deleteExportTemplate(ref: ObjRef): Promise<void> {
        await super.deleteExportTemplate(ref);
        this.invalidateCache();
    }

    private invalidateCache(): void {
        this.ctx.caches.organizationExportTemplates?.delete(this.organizationId);
    }
}

function cachedOrganizationExportTemplates(ctx: CachingContext): OrganizationExportTemplatesDecoratorFactory {
    return (original, organizationId) =>
        new WithOrganizationExportTemplatesCaching(original, ctx, organizationId);
}

//
// WORKSPACE EXPORT TEMPLATES CACHING
//

class WithWorkspaceExportTemplatesCaching extends DecoratedWorkspaceExportTemplatesService {
    constructor(
        decorated: IWorkspaceExportTemplatesService,
        private readonly ctx: CachingContext,
        private readonly workspace: string,
    ) {
        super(decorated);
    }

    public override getExportTemplates(): Promise<IExportTemplate[]> {
        const cache = this.ctx.caches.workspaceExportTemplates!;
        const key = this.workspace;

        const result = cache.get(key);

        if (!result) {
            const promise: Promise<IExportTemplate[]> = super.getExportTemplates().catch((e) => {
                // Only evict our own failed promise — a newer in-flight request may already own the
                // key (after invalidation or LRU eviction) and must not be dropped.
                if (cache.get(key) === promise) {
                    cache.delete(key);
                }
                throw e;
            });

            cache.set(key, promise);
            return promise;
        }

        return result;
    }

    // oxlint-disable-next-line sonarjs/no-identical-functions -- intentionally mirrors the org-scope caching decorator
    public override async createExportTemplate(
        template: IExportTemplateDefinition,
    ): Promise<IExportTemplate> {
        const result = await super.createExportTemplate(template);
        this.invalidateCache();
        return result;
    }

    // oxlint-disable-next-line sonarjs/no-identical-functions -- intentionally mirrors the org-scope caching decorator
    public override async patchExportTemplate(
        ref: ObjRef,
        template: Partial<IExportTemplateDefinition>,
    ): Promise<IExportTemplate> {
        const result = await super.patchExportTemplate(ref, template);
        this.invalidateCache();
        return result;
    }

    public override async deleteExportTemplate(ref: ObjRef): Promise<void> {
        await super.deleteExportTemplate(ref);
        this.invalidateCache();
    }

    private invalidateCache(): void {
        // Clear every workspace entry, not just this.workspace: a workspace template list can include
        // templates inherited from a parent workspace, so a write here (or in a parent) can affect the
        // cached lists of descendant workspaces too. Writes are rare, so over-invalidating is cheap.
        this.ctx.caches.workspaceExportTemplates?.clear();
    }
}

function cachedWorkspaceExportTemplates(ctx: CachingContext): WorkspaceExportTemplatesDecoratorFactory {
    return (original, workspace) => new WithWorkspaceExportTemplatesCaching(original, ctx, workspace);
}

//
//
//

function collectionItemsFilterKey(config: ICollectionItemsConfig): string {
    return (
        stringify({
            collectionId: config.collectionId,
            bbox: config.bbox,
        }) || "collectionItems"
    );
}

function buildFeatureIndexByIdentifiers(features: IGeoJsonFeature[]): {
    index: Map<string, IGeoJsonFeature[]>;
    unmatched: IGeoJsonFeature[];
} {
    const index = new Map<string, IGeoJsonFeature[]>();
    const unmatched: IGeoJsonFeature[] = [];

    for (const feature of features) {
        const identifier = geoFeatureId(feature);

        if (!identifier) {
            unmatched.push(feature);
            continue;
        }

        const existingIndexEntry = index.get(identifier);
        if (existingIndexEntry) {
            existingIndexEntry.push(feature);
        } else {
            index.set(identifier, [feature]);
        }
    }

    return { index, unmatched };
}

function cachedExecutions(ctx: CachingContext): ExecutionDecoratorFactory {
    return (original: IExecutionFactory) =>
        new DecoratedExecutionFactory(original, (execution) => new WithExecutionCaching(execution, ctx));
}

function cachedCatalog(ctx: CachingContext): CatalogDecoratorFactory {
    return (original: IWorkspaceCatalogFactory) => new WithCatalogCaching(original, ctx);
}

function cachedSecuritySettings(ctx: CachingContext): SecuritySettingsDecoratorFactory {
    return (original: ISecuritySettingsService) => new WithSecuritySettingsCaching(original, ctx);
}

function cachedWorkspaceSettings(ctx: CachingContext): WorkspaceSettingsDecoratorFactory {
    return (original, workspace) => new WithWorkspaceSettingsCaching(original, ctx, workspace);
}

function userSettingsInvalidation(ctx: CachingContext): UserSettingsDecoratorFactory {
    return (original) => new WithUserSettingsInvalidation(original, ctx);
}

function cachedAttributes(ctx: CachingContext): AttributesDecoratorFactory {
    return (original, workspace) => new WithAttributesCaching(original, ctx, workspace);
}

class WithComputedAttributesCaching extends DecoratedWorkspaceComputedAttributesService {
    constructor(
        decorated: IWorkspaceComputedAttributesService,
        private readonly ctx: CachingContext,
        private readonly workspace: string,
    ) {
        super(decorated);
    }

    // Writes invalidate wholesale rather than per-key: the cache key carries option variants
    // (loadUserData), and computed-attribute writes are rare management actions, so one refetch
    // beats chasing every key shape. Same stance as the automations caching above.
    private invalidateComputedAttributes = (): void => {
        const cacheEntry = getOrCreateAttributeCache(this.ctx, this.workspace);
        cacheEntry.computedAttributes.clear();
        cacheEntry.computedAttributeExpressionTokens.clear();
    };

    public override createComputedAttribute = async (
        computedAttribute: IComputedAttributeMetadataObjectDefinition,
    ): Promise<IComputedAttributeMetadataObject> => {
        const result = await super.createComputedAttribute(computedAttribute);
        this.invalidateComputedAttributes();
        return result;
    };

    public override updateComputedAttribute = async (
        computedAttribute: IComputedAttributeMetadataObject,
    ): Promise<IComputedAttributeMetadataObject> => {
        const result = await super.updateComputedAttribute(computedAttribute);
        this.invalidateComputedAttributes();
        return result;
    };

    public override updateComputedAttributeMeta = async (
        computedAttribute: Partial<IMetadataObjectBase> & IMetadataObjectIdentity,
    ): Promise<IComputedAttributeMetadataObject> => {
        const result = await super.updateComputedAttributeMeta(computedAttribute);
        this.invalidateComputedAttributes();
        return result;
    };

    public override deleteComputedAttribute = async (ref: ObjRef): Promise<void> => {
        await super.deleteComputedAttribute(ref);
        this.invalidateComputedAttributes();
    };

    public override getComputedAttribute = async (
        ref: ObjRef,
        options: IGetComputedAttributeOptions = {},
    ): Promise<IComputedAttributeMetadataObject> => {
        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).computedAttributes;

        // The ref is serialized rather than reduced to its identifier: a computed attribute and a
        // label may share an id, and this cache must not conflate them. `loadUserData` changes the
        // shape of the result, so it is part of the key too.
        const cacheKey = `${serializeObjRef(ref)}${options.loadUserData ? ":userData" : ""}`;

        let cacheItem = cache.get(cacheKey);

        if (!cacheItem) {
            cacheItem = super.getComputedAttribute(ref, options).catch((e) => {
                cache.delete(cacheKey);
                throw e;
            });

            cache.set(cacheKey, cacheItem);
        }

        return cacheItem;
    };

    public override getComputedAttributeExpressionTokens = async (
        ref: ObjRef,
    ): Promise<IMeasureExpressionToken[]> => {
        const cache = getOrCreateAttributeCache(this.ctx, this.workspace).computedAttributeExpressionTokens;
        const cacheKey = serializeObjRef(ref);

        let cacheItem = cache.get(cacheKey);

        if (!cacheItem) {
            cacheItem = super.getComputedAttributeExpressionTokens(ref).catch((e) => {
                cache.delete(cacheKey);
                throw e;
            });

            cache.set(cacheKey, cacheItem);
        }

        return cacheItem;
    };
}

function cachedComputedAttributes(ctx: CachingContext): ComputedAttributesDecoratorFactory {
    return (original, workspace) => new WithComputedAttributesCaching(original, ctx, workspace);
}

function cachedAutomations(ctx: CachingContext): AutomationsDecoratorFactory {
    return (original, workspace) => new WithAutomationsCaching(original, ctx, workspace);
}

function cachedFacts(ctx: CachingContext): FactsDecoratorFactory {
    return (original, workspace) => new WithFactsCaching(original, ctx, workspace);
}

//
// Geo caching
//

const MAX_GEO_STYLE_CACHE_ENTRIES = 10;

class WithGeoCaching implements IGeoService {
    constructor(
        private readonly decorated: IGeoService,
        private readonly ctx: CachingContext,
    ) {}

    public getDefaultStyle(params?: IGeoStyleParams): Promise<IGeoStyleSpecification> {
        const cache = this.ctx.caches.geo!;
        const key = `default:${params?.language ?? ""}`;
        let result = cache.stylesByParams.get(key);

        if (!result) {
            result = this.decorated.getDefaultStyle(params).catch((e: unknown) => {
                cache.stylesByParams.delete(key);
                throw e;
            });
            cache.stylesByParams.set(key, result);
        }

        return result;
    }

    public getDefaultStyleSpriteIcons(): Promise<string[]> {
        const cache = this.ctx.caches.geo!;
        let result = cache.defaultStyleSpriteIcons;

        if (!result) {
            result = this.decorated.getDefaultStyleSpriteIcons().catch((e) => {
                cache.defaultStyleSpriteIcons = undefined;
                throw e;
            });
            cache.defaultStyleSpriteIcons = result;
        }

        return result;
    }

    public getStyles(): Promise<IGeoStyleListItem[]> {
        const cache = this.ctx.caches.geo!;
        let result = cache.stylesList;

        if (!result) {
            result = this.decorated.getStyles().catch((e) => {
                cache.stylesList = undefined;
                throw e;
            });
            cache.stylesList = result;
        }

        return result;
    }

    public getStyleById(styleId: string, params?: IGeoStyleParams): Promise<IGeoStyleSpecification> {
        const cache = this.ctx.caches.geo!;
        const key = `style:${styleId}:${params?.language ?? ""}`;
        let result = cache.stylesByParams.get(key);

        if (!result) {
            result = this.decorated.getStyleById(styleId, params).catch((e: unknown) => {
                cache.stylesByParams.delete(key);
                throw e;
            });
            cache.stylesByParams.set(key, result);
        }

        return result;
    }

    public getAsset(url: string, options?: IGeoAssetOptions): Promise<IGeoAsset> {
        // Deliberately not cached. Assets are binary, numerous and already cached by the map
        // renderer and by the browser HTTP cache; holding them here would grow without bound.
        return this.decorated.getAsset(url, options);
    }

    public collections() {
        return this.decorated.collections();
    }
}

function cachedGeo(ctx: CachingContext): GeoDecoratorFactory {
    return (original: IGeoService) => new WithGeoCaching(original, ctx);
}

function cachingEnabled(desiredSize: number | undefined): boolean {
    return desiredSize !== undefined && desiredSize > 0;
}

function cacheControl(ctx: CachingContext): CacheControl {
    const control: CacheControl = {
        resetExecutions: () => {
            ctx.caches.execution?.clear();
        },

        resetCatalogs: () => {
            ctx.caches.workspaceCatalogs?.clear();
        },

        resetSecuritySettings: () => {
            ctx.caches.securitySettings?.clear();
        },

        resetAttributes: () => {
            ctx.caches.workspaceAttributes?.clear();
        },

        resetFacts: () => {
            ctx.caches.workspaceFacts?.clear();
        },

        resetDatasets: () => {
            ctx.caches.workspaceDatasets?.clear();
        },

        resetWorkspaceSettings: () => {
            ctx.caches.workspaceSettings?.clear();
        },

        resetGeoStyles: () => {
            ctx.caches.geo?.stylesByParams.clear();
            if (ctx.caches.geo) {
                ctx.caches.geo.defaultStyleSpriteIcons = undefined;
            }
        },

        resetExportTemplates: () => {
            ctx.caches.organizationExportTemplates?.clear();
            ctx.caches.workspaceExportTemplates?.clear();
        },

        resetInsights: () => {
            ctx.caches.workspaceInsights?.clear();
        },

        resetMeasures: () => {
            ctx.caches.workspaceMeasures?.clear();
        },

        resetAutomations: () => {
            ctx.caches.workspaceAutomations?.clear();
        },

        resetAll: () => {
            control.resetExecutions();
            control.resetCatalogs();
            control.resetSecuritySettings();
            control.resetAttributes();
            control.resetFacts();
            control.resetDatasets();
            control.resetWorkspaceSettings();
            control.resetGeoStyles();
            control.resetExportTemplates();
            control.resetInsights();
            control.resetMeasures();
            control.resetAutomations();
        },
    };

    return control;
}

//
// Public interface
//

/**
 * Cache control can be used to interact with the caching layer - at the moment to reset the contents of the
 * different top-level caches.
 *
 * @public
 */
export type CacheControl = {
    /**
     * Resets all execution caches.
     *
     * NOTE: this only resets the top-level caches. If your code holds onto execution results returned by
     * caching backend, those have additional sub-caches which _will not_ be impacted by this call.
     */
    resetExecutions: () => void;

    /**
     * Resets all catalog caches.
     */
    resetCatalogs: () => void;

    /**
     * Resets all organization security settings caches.
     */
    resetSecuritySettings: () => void;

    /**
     * Resets all workspace attribute caches.
     */
    resetAttributes: () => void;

    /**
     * Resets all workspace facts caches.
     */
    resetFacts: () => void;

    /**
     * Resets all workspace dataset caches.
     */
    resetDatasets: () => void;

    /**
     * Resets all workspace settings caches.
     */
    resetWorkspaceSettings: () => void;

    /**
     * Resets the cached geo style.
     */
    resetGeoStyles: () => void;

    /**
     * Resets the export templates cache.
     */
    resetExportTemplates: () => void;

    /**
     * Resets all workspace insight caches.
     */
    resetInsights: () => void;

    /**
     * Resets all workspace measures caches.
     */
    resetMeasures: () => void;

    /**
     * Resets all workspace automation caches.
     */
    resetAutomations: () => void;

    /**
     * Convenience method to reset all caches (calls all the particular resets).
     */
    resetAll: () => void;
};

/**
 * Specifies where should the caching decorator apply and to what size should caches grow.
 *
 * @public
 */
export type CachingConfiguration = {
    /**
     * Maximum number of executions which will have their results cached. The execution fingerprint is used
     * as cache key - the caching is thus subject to some limitations. See `defFingerprint` function for more
     * information.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. Unbounded
     * executions cache is dangerous in applications with long-lived sessions that can create many unique executions -
     * memory usage will only go up.
     *
     * When non-positive number is specified, then no caching will be done.
     *
     * Note: When specified, this takes precedence over `maxExecutionsAge`.
     */
    maxExecutions?: number;

    /**
     * Maximum age of cached execution results. The value is in milliseconds.
     *
     * Items are not pro-actively pruned out as they age, but if you try to get an item that is too old,
     * it'll drop it and make a new request to the backend. The purpose of the cache setting is not mainly
     * to limit its size to prevent memory usage grow but to ensure that cached execution results are
     * refreshed periodically to reflect any data changes on the backend.
     *
     * Only used when `maxExecutions` is not specified.
     *
     * When non-positive number is specified, then no caching will be done.
     */
    maxExecutionsAge?: number;

    /**
     * Maximum number of execution result's pages to cache PER result. The window offset and limit are used as cache key.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. Unbounded
     * result window cache is dangerous in applications that read result windows in 'random' fashion.
     *
     * When non-positive number is specified, then no caching of result windows will be done.
     *
     * Note: this option has no effect if execution caching is disabled.
     */
    maxResultWindows?: number;

    /**
     * Maximum number of cached geo collection items per execution result.
     *
     * @remarks
     * This limits how many unique combinations of collection filters and attribute values can be stored when
     * caching responses from {@link @gooddata/sdk-backend-spi#IDataView.readCollectionItems}. Once the number of
     * cached entries grows beyond this size, least recently used entries will be evicted.
     *
     * When non-positive number is specified, caching of collection items will be disabled.
     */
    maxGeoCollectionItemsPerResult?: number;

    /**
     * Maximum number of workspaces for which to cache catalogs. The workspace identifier is used as cache key. For
     * each workspace, there will be a cache entry holding `maxCatalogOptions` entries.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. Unbounded
     * catalogs cache may be OK in applications where number of workspaces is small - the cache will be limited
     * naturally and will not grow uncontrollably.
     *
     * When non-positive number is specified, then no caching of result windows will be done.
     */
    maxCatalogs?: number;

    /**
     * Catalog can be viewed in many different ways - determined by the options specified during load. This option
     * indicates how many unique options to cache results for.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. How dangerous
     * this is depends on how many catalog load options combinations your application allows to create. Recommended
     * approach is to load entire catalog of all items once and reuse it. If there is chance that your app can create
     * many unique options, then it is better to bound this.
     *
     * Setting non-positive number here is invalid. If you want to turn off catalog caching, tweak the `maxCatalogs`.
     */
    maxCatalogOptions?: number;

    /**
     * Specify function to call once the caching is set up. If present, the function will be called
     * with an instance of {@link CacheControl} which you can use to interact with the caches.
     *
     * @param cacheControl - cache control instance
     */
    onCacheReady?: (cacheControl: CacheControl) => void;

    /**
     * Maximum number of organizations that will have its security settings cached. The scope string built by
     * particular backend implementation from organization ID will be used as cache key.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. Unbounded
     * security settings organization cache is dangerous in applications with long-lived sessions that can
     * create many unique requests and memory usage will only go up.
     *
     * When non-positive number is specified, then no caching will be done.
     */
    maxSecuritySettingsOrgs?: number;

    /**
     * Maximum number of URLs per organization that will have its validation result cached. The URL
     * and validation context is used to form a cache key.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. Unbounded
     * security settings organization URL cache is dangerous in applications with long-lived sessions that can
     * create many unique requests and memory usage will only go up.
     *
     * Setting non-positive number here is invalid. If you want to turn off organization security settings caching,
     * tweak the `maxSecuritySettingsOrgs`.
     */
    maxSecuritySettingsOrgUrls?: number;

    /**
     * Maximum age of cached organization's URL validation results. The value is in milliseconds.
     *
     * Items are not pro-actively pruned out as they age, but if you try to get an item that is too old,
     * it'll drop it and make a new request to the backend. The purpose of the cache setting is not mainly
     * to limit its size to prevent memory usage grow (tweak `maxSecuritySettingsOrgUrls` for that)
     * but to propagate URL whitelist changes on backend to the long-lived application sessions.
     *
     * Setting non-positive number here is invalid. If you want to turn off organization security settings
     * caching, tweak the `maxSecuritySettingsOrgs`.
     */
    maxSecuritySettingsOrgUrlsAge?: number;

    /**
     * Maximum number of workspaces for which to cache selected {@link @gooddata/sdk-backend-spi#IWorkspaceAttributesService} calls.
     * The workspace identifier is used as cache key.
     * For each workspace, there will be a cache entry holding `maxAttributeDisplayFormsPerWorkspace` entries for attribute display form-related calls.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. Unbounded
     * cache may be OK in applications where number of workspaces is small - the cache will be limited
     * naturally and will not grow uncontrollably.
     *
     * When non-positive number is specified, then no caching will be done.
     */
    maxAttributeWorkspaces?: number;

    /**
     * Maximum number of workspaces for which to cache selected {@link @gooddata/sdk-backend-spi#IWorkspaceAutomationsService} calls.
     * The workspace identifier is used as cache key.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. Unbounded
     * cache may be OK in applications where number of workspaces is small - the cache will be limited
     * naturally and will not grow uncontrollably.
     *
     * When non-positive number is specified, then no caching will be done.
     */
    maxAutomationsWorkspaces?: number;

    /**
     * Maximum number of insights to cache per workspace.
     *
     * Only the read-only, idempotent {@link @gooddata/sdk-backend-spi#IWorkspaceInsightsService.getInsight}
     * call is cached. The insight reference (plus any options that change the response) is used as cache key.
     * This mainly serves to de-duplicate in-flight requests so that concurrent dashboard widgets referencing
     * the same insight share a single network request.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen.
     *
     * When non-positive number is specified, then no caching of insights will be done.
     */
    maxInsightsPerWorkspace?: number;

    /**
     * Maximum number of workspaces for which to cache selected {@link @gooddata/sdk-backend-spi#IWorkspaceFactsService} calls.
     * The workspace identifier is used as cache key.
     * For each workspace, there will be a cache entry holding `maxFactsPerWorkspace` entries for fact-related calls.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. Unbounded
     * cache may be OK in applications where number of workspaces is small - the cache will be limited
     * naturally and will not grow uncontrollably.
     *
     * When non-positive number is specified, then no caching will be done.
     */
    maxFactsWorkspaces?: number;

    /**
     * Maximum number of facts to cache per workspace.
     *
     * This limit applies independently to the cache of facts (`getFact`) and the cache of fact dataset
     * metadata (`getFactDatasetMeta`).
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. Unbounded
     * facts cache may be OK in applications where number of facts is small and/or they are requested
     * infrequently - the cache will be limited naturally and will not grow uncontrollably.
     *
     * Setting non-positive number here is invalid. If you want to turn off facts caching,
     * tweak the `maxFactsWorkspaces` value.
     */
    maxFactsPerWorkspace?: number;

    /**
     * Maximum number of workspaces for which to cache selected {@link @gooddata/sdk-backend-spi#IWorkspaceMeasuresService} calls.
     * The workspace identifier is used as cache key.
     * For each workspace, there will be a cache entry holding `maxMeasuresPerWorkspace` entries.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. Unbounded
     * cache may be OK in applications where number of workspaces is small - the cache will be limited
     * naturally and will not grow uncontrollably.
     *
     * When non-positive number is specified, then no caching will be done.
     */
    maxMeasuresWorkspaces?: number;

    /**
     * Maximum number of measures to cache per workspace.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. Unbounded
     * measures cache may be OK in applications where number of measures is small and/or they are requested
     * infrequently - the cache will be limited naturally and will not grow uncontrollably.
     *
     * Setting non-positive number here is invalid. If you want to turn off measures caching,
     * tweak the `maxMeasuresWorkspaces` value.
     */
    maxMeasuresPerWorkspace?: number;

    /**
     * Maximum number of workspaces for which to cache selected {@link @gooddata/sdk-backend-spi#IWorkspaceDatasetsService} calls.
     * The workspace identifier is used as cache key.
     * For each workspace, there will be a cache entry holding `maxDatasetsPerWorkspace` entries for dataset metadata reads.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. Unbounded
     * cache may be OK in applications where number of workspaces is small - the cache will be limited
     * naturally and will not grow uncontrollably.
     *
     * When non-positive number is specified, then no caching will be done.
     */
    maxDatasetWorkspaces?: number;

    /**
     * Maximum number of datasets to cache per workspace.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. Unbounded
     * dataset cache may be OK in applications where number of datasets is small and/or they are requested
     * infrequently - the cache will be limited naturally and will not grow uncontrollably.
     *
     * Setting non-positive number here is invalid. If you want to turn off dataset caching,
     * tweak the `maxDatasetWorkspaces` value.
     */
    maxDatasetsPerWorkspace?: number;

    /**
     * Maximum number of organizations for which to cache organization-level export templates.
     * Organization export templates are organization-level, so typically a single entry suffices.
     *
     * When non-positive number is specified, then no caching will be done.
     */
    maxExportTemplatesOrgs?: number;

    /**
     * Maximum number of workspaces for which to cache workspace-level export templates.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When non-positive number is specified, then no caching will be done.
     *
     * For backward compatibility this value is also used as a fallback for
     * {@link CachingConfiguration.maxExportTemplatesOrgs} when the latter is unset — it used to be
     * the deprecated alias that sized the organization export-templates cache.
     */
    maxExportTemplatesWorkspaces?: number;

    /**
     * Maximum number of attribute display forms to cache per workspace.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. Unbounded
     * attribute display form cache may be OK in applications where number of attribute display forms is small
     * and/or they are requested infrequently - the cache will be limited naturally and will not grow uncontrollably.
     *
     * Setting non-positive number here is invalid. If you want to turn off attribute display form
     * caching, tweak the `maxAttributeWorkspaces` value.
     */
    maxAttributeDisplayFormsPerWorkspace?: number;

    /**
     * Maximum number of attributes to cache per workspace.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. Unbounded
     * attribute cache may be OK in applications where number of attributes is small and/or they are requested
     * infrequently - the cache will be limited naturally and will not grow uncontrollably.
     *
     * Setting non-positive number here is invalid. If you want to turn off attribute caching,
     * tweak the `maxAttributeWorkspaces` value.
     */
    maxAttributesPerWorkspace?: number;

    /**
     * Maximum number of common attribute results to cache per workspace.
     *
     * This bounds the cache used by `getCommonAttributes` and `getCommonAttributesBatch`, keyed by the
     * (order-independent) set of input attribute references.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen.
     *
     * Setting non-positive number here is invalid. If you want to turn off common attribute caching,
     * tweak the `maxAttributeWorkspaces` value.
     */
    maxCommonAttributesPerWorkspace?: number;

    /**
     * Maximum number of connected attribute results to cache per workspace.
     *
     * This bounds the cache used by `getConnectedAttributesByDisplayForm`, keyed by the display form
     * reference identifier/uri.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen.
     *
     * Setting non-positive number here is invalid. If you want to turn off connected attribute caching,
     * tweak the `maxAttributeWorkspaces` value.
     */
    maxConnectedAttributesPerWorkspace?: number;

    /**
     * Maximum number of attribute element results to cache per workspace.
     *
     * Note that not all the queries are cached (e.g. queries with `filter` value).
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. Unbounded
     * attribute elements cache may be OK in applications where number of attributes and/or their elements is small
     * and/or they are requested infrequently - the cache will be limited naturally and will not grow uncontrollably.
     *
     * The `maxAttributeWorkspaces` value must be positive, otherwise this setting is ignored.
     * When non-positive number is specified, then no caching of attribute element results will be done.
     */
    maxAttributeElementResultsPerWorkspace?: number;

    /**
     * Maximum number of elements in an element list that may be searched locally.
     *
     * A query with a `filter` normally always goes to the backend. When the elements of the same attribute
     * were already loaded in full and there are no more than this many of them, the filter is instead applied
     * to that list in memory, which spares the backend a request per keystroke. Clearing the filter is
     * answered from the same list. Above this many elements the query goes to the backend as before.
     *
     * The number of lists kept is bounded by `maxAttributeElementResultsPerWorkspace`, and local filtering is
     * only done when that cache is enabled too.
     *
     * When no maximum number is specified, or the specified number is non-positive, then no local filtering
     * will be done.
     */
    maxAttributeElementsForLocalFiltering?: number;

    /**
     * Maximum number of settings for a workspace and for a user to cache per workspace.
     *
     * When limit is reached, cache entries will be evicted using LRU policy.
     *
     * When no maximum number is specified, the cache will be unbounded and no evictions will happen. Unbounded
     * workspace settings cache is dangerous in applications that change query the settings of many different
     * workspaces - this will cache quite large objects for each workspace and can make the memory usage go up.
     *
     * When non-positive number is specified, then no caching of result windows will be done.
     */
    maxWorkspaceSettings?: number;

    /**
     * When true, cache geo assets returned by `backend.geo()`.
     *
     * The geo style is the same for all workspaces within a single backend instance. Cached style
     * entries are keyed by the requested style ID and kept in a small LRU cache.
     * The default sprite icon list is cached as a single shared promise. This is useful to avoid
     * repeated network calls when multiple geo charts are rendered on the same page.
     *
     * @remarks
     * Default is false. Set to true to enable caching.
     */
    cacheGeoStyles?: boolean;
};

function assertPositiveOrUndefined(value: number | undefined, valueName: string) {
    invariant(
        value === undefined || value > 0,
        `${valueName} to cache must be positive or undefined, got: ${value}`,
    );
}

/**
 * These are the recommended settings for the backend caching.
 *
 * @remarks
 * For more information on what the options mean see {@link CachingConfiguration}.
 *
 * @public
 */
export const RecommendedCachingConfiguration: CachingConfiguration = {
    maxExecutions: 10,
    maxResultWindows: 5,
    maxGeoCollectionItemsPerResult: 200,
    maxCatalogs: 1,
    maxCatalogOptions: 50,
    maxSecuritySettingsOrgs: 3,
    maxSecuritySettingsOrgUrls: 100,
    maxSecuritySettingsOrgUrlsAge: 300_000, // 5 minutes
    maxAttributeWorkspaces: 1,
    maxAttributeDisplayFormsPerWorkspace: 500,
    maxAttributesPerWorkspace: 500,
    maxCommonAttributesPerWorkspace: 500,
    maxConnectedAttributesPerWorkspace: 500,
    maxAttributeElementResultsPerWorkspace: 100,
    maxAttributeElementsForLocalFiltering: 500,
    maxWorkspaceSettings: 1,
    maxAutomationsWorkspaces: 1,
    maxInsightsPerWorkspace: 50,
    maxFactsWorkspaces: 1,
    maxFactsPerWorkspace: 500,
    maxMeasuresWorkspaces: 1,
    maxMeasuresPerWorkspace: 100,
    maxDatasetWorkspaces: 1,
    maxDatasetsPerWorkspace: 500,
    maxExportTemplatesOrgs: 1,
    maxExportTemplatesWorkspaces: 1,
    cacheGeoStyles: true,
};

/**
 * Adds caching layer on top of an existing analytical backend instance. It is currently possible to cache
 * results of executions and the workspace LDM catalog.
 *
 * @remarks see {@link CachingConfiguration} properties for more information.
 * @param realBackend - real backend to decorate with caching
 * @param config - caching configuration. {@link RecommendedCachingConfiguration} can be used
 * @public
 */
export function withCaching(
    realBackend: IAnalyticalBackend,
    config: CachingConfiguration,
): IAnalyticalBackend {
    assertPositiveOrUndefined(config.maxExecutions, "maxExecutions");
    assertPositiveOrUndefined(config.maxExecutionsAge, "maxExecutionsAge");
    assertPositiveOrUndefined(config.maxCatalogOptions, "maxCatalogOptions");
    assertPositiveOrUndefined(config.maxGeoCollectionItemsPerResult, "maxGeoCollectionItemsPerResult");
    assertPositiveOrUndefined(config.maxSecuritySettingsOrgUrls, "maxSecuritySettingsOrgUrls");
    assertPositiveOrUndefined(config.maxSecuritySettingsOrgUrlsAge, "maxSecuritySettingsOrgUrlsAge");

    const execCaching = cachingEnabled(config.maxExecutionsAge) || cachingEnabled(config.maxExecutions);
    const catalogCaching = cachingEnabled(config.maxCatalogs);
    const securitySettingsCaching = cachingEnabled(config.maxSecuritySettingsOrgs);
    const attributeCaching = cachingEnabled(config.maxAttributeWorkspaces);
    const workspaceSettingsCaching = cachingEnabled(config.maxWorkspaceSettings);
    const automationsCaching = cachingEnabled(config.maxAutomationsWorkspaces);
    const insightsCaching = cachingEnabled(config.maxInsightsPerWorkspace);
    const factsCaching = cachingEnabled(config.maxFactsWorkspaces);
    const measuresCaching = cachingEnabled(config.maxMeasuresWorkspaces);
    const datasetsCaching = cachingEnabled(config.maxDatasetWorkspaces);
    // Backward compatibility: `maxExportTemplatesWorkspaces` used to be the (deprecated) alias that
    // sized the org export-templates cache. It now primarily drives workspace caching, but callers
    // that only set the old name must keep getting org caching until the alias is removed.
    const orgExportTemplatesMax = config.maxExportTemplatesOrgs ?? config.maxExportTemplatesWorkspaces;
    const exportTemplatesCaching = cachingEnabled(orgExportTemplatesMax);
    const workspaceExportTemplatesCaching = cachingEnabled(config.maxExportTemplatesWorkspaces);
    const geoCaching = config.cacheGeoStyles === true;

    // Determine execution cache configuration: count-based (maxExecutions) takes precedence over time-based (maxExecutionsAge)
    const executionCacheOptions = cachingEnabled(config.maxExecutions)
        ? { max: config.maxExecutions! }
        : { max: 500, ttl: config.maxExecutionsAge! };

    const ctx: CachingContext = {
        caches: {
            execution: execCaching ? new LRUCache(executionCacheOptions) : undefined,
            workspaceCatalogs: catalogCaching ? new LRUCache({ max: config.maxCatalogs! }) : undefined,
            securitySettings: securitySettingsCaching
                ? new LRUCache({ max: config.maxSecuritySettingsOrgs! })
                : undefined,
            workspaceAttributes: attributeCaching
                ? new LRUCache({ max: config.maxAttributeWorkspaces! })
                : undefined,
            workspaceSettings: workspaceSettingsCaching
                ? new LRUCache({ max: config.maxWorkspaceSettings! })
                : undefined,
            workspaceAutomations: automationsCaching
                ? new LRUCache({ max: config.maxAutomationsWorkspaces! })
                : undefined,
            workspaceInsights: insightsCaching
                ? new LRUCache({ max: config.maxInsightsPerWorkspace! })
                : undefined,
            workspaceFacts: factsCaching ? new LRUCache({ max: config.maxFactsWorkspaces! }) : undefined,
            workspaceMeasures: measuresCaching
                ? new LRUCache({ max: config.maxMeasuresWorkspaces! })
                : undefined,
            workspaceDatasets: datasetsCaching
                ? new LRUCache({ max: config.maxDatasetWorkspaces! })
                : undefined,
            organizationExportTemplates: exportTemplatesCaching
                ? new LRUCache({ max: orgExportTemplatesMax! })
                : undefined,
            workspaceExportTemplates: workspaceExportTemplatesCaching
                ? new LRUCache({ max: config.maxExportTemplatesWorkspaces! })
                : undefined,
            geo: geoCaching
                ? {
                      stylesByParams: new LRUCache({ max: MAX_GEO_STYLE_CACHE_ENTRIES }),
                      defaultStyleSpriteIcons: undefined,
                  }
                : undefined,
        },
        config,
        capabilities: realBackend.capabilities,
    };

    const execution = execCaching ? cachedExecutions(ctx) : (v: any) => v;
    const catalog = catalogCaching ? cachedCatalog(ctx) : (v: any) => v;
    const securitySettings = securitySettingsCaching ? cachedSecuritySettings(ctx) : (v: any) => v;
    const attributes = attributeCaching ? cachedAttributes(ctx) : (v: any) => v;
    // computed attributes ride the same workspaceAttributes cache root, so they follow attributeCaching
    const computedAttributes = attributeCaching ? cachedComputedAttributes(ctx) : (v: any) => v;
    const automations = automationsCaching ? cachedAutomations(ctx) : (v: any) => v;
    const insights = insightsCaching ? cachedInsights(ctx) : (v: any) => v;
    const objectPermissions = insightsCaching ? insightPermissionsInvalidation(ctx) : undefined;
    const facts = factsCaching ? cachedFacts(ctx) : (v: any) => v;
    const measures = measuresCaching ? cachedMeasures(ctx) : (v: any) => v;
    const datasets = datasetsCaching ? cachedDatasets(ctx) : (v: any) => v;
    const organizationExportTemplates = exportTemplatesCaching
        ? cachedOrganizationExportTemplates(ctx)
        : undefined;
    const workspaceExportTemplates = workspaceExportTemplatesCaching
        ? cachedWorkspaceExportTemplates(ctx)
        : undefined;
    const workspaceSettings = workspaceSettingsCaching ? cachedWorkspaceSettings(ctx) : (v: any) => v;
    const userSettings = workspaceSettingsCaching ? userSettingsInvalidation(ctx) : undefined;
    const geo = geoCaching ? cachedGeo(ctx) : undefined;
    const analyticsAsCode = analyticsAsCodeInvalidation(ctx);

    if (config.onCacheReady) {
        config.onCacheReady(cacheControl(ctx));
    }

    return decoratedBackend(realBackend, {
        execution,
        catalog,
        securitySettings,
        attributes,
        computedAttributes,
        workspaceSettings,
        userSettings,
        automations,
        insights,
        facts,
        measures,
        datasets,
        organizationExportTemplates,
        workspaceExportTemplates,
        geo,
        objectPermissions,
        analyticsAsCode,
    });
}

function skipMissingReferences(
    requestedRefs: ObjRef[],
    refsToLoad: ObjRef[],
    refsLoadedFromServer: ObjRef[],
) {
    const missingRefs = refsToLoad.filter(
        (ref) => !refsLoadedFromServer.some((loadedRef) => areObjRefsEqual(loadedRef, ref)),
    );

    return requestedRefs.filter(
        (inputRef) => !missingRefs.some((missingRef) => areObjRefsEqual(missingRef, inputRef)),
    );
}
