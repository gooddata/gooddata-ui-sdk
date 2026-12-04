// (C) 2019-2026 GoodData Corporation

import { v4 as uuidv4 } from "uuid";

import {
    type FiltersByTab,
    type IDashboardExportImageOptions,
    type IDashboardExportPdfOptions,
    type IDashboardExportPresentationOptions,
    type IDashboardExportRawOptions,
    type IDashboardReferences,
    type IDashboardWithReferences,
    type IDashboardsQuery,
    type IExportResult,
    type IGetDashboardOptions,
    type IGetDashboardPluginOptions,
    type IGetScheduledMailOptions,
    type IRawExportCustomOverrides,
    type IWidgetAlertCount,
    type IWidgetReferences,
    type IWorkspaceDashboardsService,
    type IWorkspaceInsightsService,
    NotSupported,
    type SupportedDashboardReferenceTypes,
    type SupportedWidgetReferenceTypes,
    UnexpectedResponseError,
    walkLayout,
} from "@gooddata/sdk-backend-spi";
import {
    type FilterContextItem,
    type IDashboard,
    type IDashboardBase,
    type IDashboardDefinition,
    type IDashboardFilterView,
    type IDashboardObjectIdentity,
    type IDashboardPermissions,
    type IDashboardPlugin,
    type IDashboardPluginDefinition,
    type IDateFilter,
    type IExecutionDefinition,
    type IExistingDashboard,
    type IFilter,
    type IFilterContext,
    type IFilterContextDefinition,
    type IInsight,
    type IListedDashboard,
    type IObjectCertificationWrite,
    type IScheduledMail,
    type IScheduledMailDefinition,
    type IWidget,
    type IWidgetAlert,
    type IWidgetAlertDefinition,
    type ObjRef,
    areObjRefsEqual,
    idRef,
    isFilterContextDefinition,
    isIdentifierRef,
    isInsightWidget,
    isInsightWidgetDefinition,
    isKpiWidgetDefinition,
} from "@gooddata/sdk-model";
import { _cloneDeep, _isEmpty, _isEqual } from "@gooddata/util";

import { type DashboardRecording, type RecordingIndex } from "./types.js";

function isDashboardRecording(obj: unknown): obj is DashboardRecording {
    return !_isEmpty(obj) && (obj as any).obj !== undefined;
}

export class RecordedDashboards implements IWorkspaceDashboardsService {
    private localDashboards: IDashboard[] = [];

    public constructor(
        public readonly workspace: string,
        private readonly insights: IWorkspaceInsightsService,
        private readonly recordings: RecordingIndex,
        private readonly filterViews: IDashboardFilterView[],
    ) {}

    private findRecordingOrLocalDashboard(ref: ObjRef): DashboardRecording | IDashboard | undefined {
        const recordedDashboard = Object.values(this.recordings.metadata?.dashboards ?? {}).find(
            (recording) => {
                const {
                    obj: { dashboard },
                } = recording;

                return isIdentifierRef(ref)
                    ? ref.identifier === dashboard.identifier
                    : ref.uri === dashboard.uri;
            },
        );

        if (recordedDashboard) {
            return recordedDashboard;
        }

        return this.localDashboards.find((dashboard) => {
            return isIdentifierRef(ref) ? ref.identifier === dashboard.identifier : ref.uri === dashboard.uri;
        });
    }

    private addOrUpdateLocalDashboard(dashboard: IDashboard): void {
        const ref = dashboard.ref;
        const idx = this.localDashboards.findIndex((dashboard) => {
            return isIdentifierRef(ref) ? ref.identifier === dashboard.identifier : ref.uri === dashboard.uri;
        });

        if (idx >= 0) {
            this.localDashboards.splice(idx, 1, dashboard);
        } else {
            this.localDashboards.push(dashboard);
        }
    }

    public getDashboards = (): Promise<IListedDashboard[]> => {
        const result = Object.values(this.recordings.metadata?.dashboards ?? {}).map((recording) => {
            const {
                obj: { dashboard },
            } = recording;
            return {
                ref: dashboard.ref,
                uri: dashboard.uri,
                identifier: dashboard.identifier,
                title: dashboard.title,
                created: dashboard.created,
                description: dashboard.description,
                updated: dashboard.updated,
                tags: dashboard.tags ?? [],
            } as IListedDashboard;
        });

        return Promise.resolve(result);
    };

    public getDashboardsQuery(): IDashboardsQuery {
        throw new NotSupported("not supported");
    }

    public getDashboard = (ref: ObjRef, filterContextRef?: ObjRef): Promise<IDashboard> => {
        if (filterContextRef) {
            throw new NotSupported("recorded backend does not support filter context override");
        }

        const recording = this.findRecordingOrLocalDashboard(ref);

        if (!recording) {
            return Promise.reject(new UnexpectedResponseError("Not Found", 404, {}));
        }

        if (isDashboardRecording(recording)) {
            return Promise.resolve(recording.obj.dashboard);
        }

        return Promise.resolve(recording);
    };

    public getDashboardWidgetAlertsForCurrentUser = (_ref: ObjRef): Promise<IWidgetAlert[]> => {
        return Promise.resolve([]);
    };

    public getDashboardWithReferences = async (
        ref: ObjRef,
        filterContextRef?: ObjRef,
        _options?: IGetDashboardOptions,
        types: SupportedDashboardReferenceTypes[] = ["insight"],
    ): Promise<IDashboardWithReferences> => {
        if (filterContextRef) {
            throw new NotSupported("recorded backend does not support filter context override");
        }

        const recording = this.findRecordingOrLocalDashboard(ref);

        if (!recording) {
            return Promise.reject(new UnexpectedResponseError("Not Found", 404, {}));
        }

        if (isDashboardRecording(recording)) {
            const { dashboard, references } = recording.obj;

            return Promise.resolve({
                dashboard: dashboard,
                references: removeUnneededReferences(references, types),
            });
        }

        const insightsPromise: Array<Promise<IInsight>> = [];

        if (types.includes("insight")) {
            walkLayout(recording.layout!, {
                widgetCallback: (widget) => {
                    if (isInsightWidgetDefinition(widget) || isInsightWidget(widget)) {
                        insightsPromise.push(this.insights.getInsight(widget.insight));
                    }
                },
            });
        }

        const insights = await Promise.all(insightsPromise);

        return Promise.resolve({
            dashboard: recording,
            references: {
                insights,
                plugins: [],
            },
        });
    };

    public getExportDataByExportId = async (
        _exportId: string,
        _type: "visual" | "slides" | undefined,
        _tabId?: string,
    ): Promise<{
        filterContext?: IFilterContext;
        title?: string;
        hideWidgetTitles?: boolean;
        exportMetadata?: Record<string, string>;
        timezoneId?: string;
    } | null> => {
        return Promise.resolve(null);
    };

    public getDashboardReferencedObjects = (
        dashboard: IDashboard,
        types: SupportedDashboardReferenceTypes[] = ["insight", "dashboardPlugin"],
    ): Promise<IDashboardReferences> => {
        const fullDashboard = this.getDashboardWithReferences(dashboard.ref, undefined, undefined, types);

        return fullDashboard.then((dashboard) => dashboard.references);
    };

    public createDashboard = (
        dashboard: IDashboardDefinition,
        generateNewObjectId = true,
    ): Promise<IDashboard> => {
        const dashboardToSave = {
            ...dashboard,
            ref: generateNewObjectId ? undefined : dashboard.ref,
        };
        const emptyDashboard: IDashboardDefinition = {
            type: "IDashboard",
            description: "",
            filterContext: undefined,
            title: "",
            shareStatus: "private",
            isUnderStrictControl: true,
            ref: dashboardToSave.ref,
        };

        return this.updateDashboard(emptyDashboard as IDashboard, dashboardToSave);
    };

    public updateDashboard = async (
        dashboard: IDashboard,
        updatedDashboard: IDashboardDefinition,
    ): Promise<IDashboard> => {
        if (!areObjRefsEqual(dashboard.ref, updatedDashboard.ref)) {
            throw new Error("Cannot update dashboard with different refs!");
        } else if (_isEqual(dashboard, updatedDashboard)) {
            return Promise.resolve(dashboard);
        }

        let savedDashboard: Partial<IDashboard> = _cloneDeep(updatedDashboard) as Partial<IDashboard>;

        if (!savedDashboard.ref) {
            const newId = uuidv4();

            savedDashboard = {
                ...savedDashboard,
                identifier: newId,
                uri: newId,
                ref: idRef(newId),
                created: "2021-01-01 01:01:00",
                updated: "2021-01-01 01:01:00",
            };
        }

        if (isFilterContextDefinition(savedDashboard.filterContext)) {
            const newId = uuidv4();
            // use either existing identity and default to new identity
            const { identifier = newId, uri = newId, ref = idRef(newId) } = savedDashboard.filterContext;

            savedDashboard = {
                ...savedDashboard,
                filterContext: {
                    ...savedDashboard.filterContext,
                    identifier,
                    uri,
                    ref,
                },
            };
        }

        // Walk root layout to assign widget identities
        if (savedDashboard.layout) {
            walkLayout(savedDashboard.layout, {
                widgetCallback: (widget) => {
                    if (isKpiWidgetDefinition(widget) || isInsightWidgetDefinition(widget)) {
                        const newId = uuidv4();

                        (widget as any).identifier = newId;
                        (widget as any).uri = newId;
                        (widget as any).ref = idRef(newId);
                    }
                },
            });
        }

        // Walk tab layouts to assign widget identities (when tabs are enabled)
        if (savedDashboard.tabs) {
            savedDashboard.tabs.forEach((tab) => {
                if (tab.layout) {
                    walkLayout(tab.layout, {
                        widgetCallback: (widget) => {
                            if (isKpiWidgetDefinition(widget) || isInsightWidgetDefinition(widget)) {
                                const newId = uuidv4();

                                (widget as any).identifier = newId;
                                (widget as any).uri = newId;
                                (widget as any).ref = idRef(newId);
                            }
                        },
                    });

                    // Also assign filter context identity for each tab
                    if (isFilterContextDefinition(tab.filterContext)) {
                        const newId = uuidv4();
                        const { identifier = newId, uri = newId, ref = idRef(newId) } = tab.filterContext;

                        tab.filterContext = {
                            ...tab.filterContext,
                            identifier,
                            uri,
                            ref,
                        };
                    }
                }
            });
        }

        this.addOrUpdateLocalDashboard(savedDashboard as IDashboard);

        return Promise.resolve(savedDashboard as IDashboard);
    };

    updateDashboardMeta(_: IDashboardObjectIdentity & Partial<IDashboardBase>): Promise<IDashboard> {
        throw new NotSupported("recorded backend does not support this call");
    }

    setCertification(_ref: ObjRef, _certification?: IObjectCertificationWrite): Promise<void> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public deleteDashboard(_ref: ObjRef): Promise<void> {
        return Promise.resolve();
    }

    //
    //
    //

    public getWidgetAlertsCountForWidgets(_refs: ObjRef[]): Promise<IWidgetAlertCount[]> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public getWidgetReferencedObjects(
        _widget: IWidget,
        _types?: SupportedWidgetReferenceTypes[],
    ): Promise<IWidgetReferences> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public getAllWidgetAlertsForCurrentUser(): Promise<IWidgetAlert[]> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public getResolvedFiltersForWidget(_widget: IWidget, _filters: IFilter[]): Promise<IFilter[]> {
        return Promise.resolve([
            {
                negativeAttributeFilter: {
                    localIdentifier: "naf_01",
                    displayForm: {
                        uri: "/example/md/mock/123",
                    },
                    notIn: {
                        uris: ["/example/md/mock/124"],
                    },
                },
            },
        ]);
    }

    public getResolvedFiltersForWidgetWithMultipleDateFilters(
        widget: IWidget,
        commonDateFilters: IDateFilter[],
        otherFilters: IFilter[],
    ): Promise<IFilter[]> {
        return this.getResolvedFiltersForWidget(widget, [...commonDateFilters, ...otherFilters]);
    }

    public getScheduledMailsForDashboard(
        _ref: ObjRef,
        _options?: IGetScheduledMailOptions,
    ): Promise<IScheduledMail[]> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public getScheduledMailsCountForDashboard(_ref: ObjRef): Promise<number> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public exportDashboardToPdf(
        _ref: ObjRef,
        _filters?: FilterContextItem[],
        _filtersByTab?: FiltersByTab,
        _options?: IDashboardExportPdfOptions,
    ): Promise<IExportResult> {
        return Promise.resolve({
            uri: "/example/export.pdf",
            objectUrl: "blob:/01345454545454",
            fileName: "export.pdf",
        });
    }

    public exportDashboardToPresentation(
        _ref: ObjRef,
        _format: "PDF" | "PPTX",
        _filters?: FilterContextItem[],
        _filtersByTab?: FiltersByTab,
        _options?: IDashboardExportPresentationOptions,
    ): Promise<IExportResult> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public exportDashboardToImage(
        _ref: ObjRef,
        _filters?: FilterContextItem[],
        _filtersByTab?: FiltersByTab,
        _options?: IDashboardExportImageOptions,
    ): Promise<IExportResult> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public exportDashboardToTabular(_ref: ObjRef): Promise<IExportResult> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public exportDashboardToCSVRaw(
        _definition: IExecutionDefinition,
        _fileName: string,
        _customOverrides?: IRawExportCustomOverrides,
        _options?: IDashboardExportRawOptions,
    ): Promise<IExportResult> {
        throw new NotSupported("recorded backend does not support this call");
    }

    //
    // unsupported from down here
    //

    public createScheduledMail(
        _scheduledMail: IScheduledMailDefinition,
        _exportFilterContext?: IFilterContextDefinition,
    ): Promise<IScheduledMail> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public updateScheduledMail(_ref: ObjRef): Promise<void> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public deleteScheduledMail(_ref: ObjRef): Promise<void> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public createWidgetAlert(_alert: IWidgetAlertDefinition): Promise<IWidgetAlert> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public deleteWidgetAlert(_ref: ObjRef): Promise<void> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public deleteWidgetAlerts(_refs: ObjRef[]): Promise<void> {
        return Promise.resolve();
    }

    public updateWidgetAlert(_alert: IWidgetAlert | IWidgetAlertDefinition): Promise<IWidgetAlert> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public createDashboardPlugin(_plugin: IDashboardPluginDefinition): Promise<IDashboardPlugin> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public deleteDashboardPlugin(_ref: ObjRef): Promise<void> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public getDashboardPlugin(
        _ref: ObjRef,
        _options?: IGetDashboardPluginOptions,
    ): Promise<IDashboardPlugin> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public getDashboardPlugins(_options?: IGetDashboardPluginOptions): Promise<IDashboardPlugin[]> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public getDashboardPermissions(): Promise<IDashboardPermissions> {
        return Promise.resolve({
            canEditDashboard: true,
            canEditLockedDashboard: true,
            canShareDashboard: true,
            canShareLockedDashboard: true,
            canViewDashboard: true,
        });
    }

    public validateDashboardsExistence(_dashboardRefs: ObjRef[]): Promise<IExistingDashboard[]> {
        return Promise.resolve([]);
    }

    public getFilterViewsForCurrentUser(dashboardRef: ObjRef): Promise<IDashboardFilterView[]> {
        return Promise.resolve(
            this.filterViews.filter((filterView) => areObjRefsEqual(filterView.dashboard, dashboardRef)),
        );
    }

    public createFilterView(_filterView: IDashboardFilterView): Promise<IDashboardFilterView> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public deleteFilterView(_ref: ObjRef): Promise<void> {
        throw new NotSupported("recorded backend does not support this call");
    }

    public setFilterViewAsDefault(_ref: ObjRef, _isDefault: boolean): Promise<void> {
        throw new NotSupported("recorded backend does not support this call");
    }
}

function removeUnneededReferences(
    references: IDashboardReferences,
    types: SupportedDashboardReferenceTypes[],
): IDashboardReferences {
    return {
        insights: types.includes("insight") ? references.insights : [],
        plugins: types.includes("dashboardPlugin") ? references.plugins : [],
    };
}
