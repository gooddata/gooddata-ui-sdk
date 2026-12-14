// (C) 2021-2026 GoodData Corporation

import {
    type EnhancedStore,
    type Middleware,
    type Reducer,
    combineReducers,
    configureStore,
} from "@reduxjs/toolkit";
import { defaultImport } from "default-import";
import { keyBy } from "lodash-es";
import { enableBatching } from "redux-batched-actions";
import defaultReduxSaga, { type Saga, type SagaIterator, type Task } from "redux-saga";
import { call, fork } from "redux-saga/effects";
import { v4 as uuidv4 } from "uuid";

import { objRefToString } from "@gooddata/sdk-model";
import { _merge } from "@gooddata/util";

import { type RenderMode } from "../../types.js";
import { type DashboardCommandType } from "../commands/base.js";
import { type DashboardEventHandler } from "../eventHandlers/eventHandler.js";
import { type DashboardEventType } from "../events/base.js";
import { AllQueryServices } from "../queryServices/index.js";
import { type DashboardContext, type PrivateDashboardContext } from "../types/commonTypes.js";

import { getDashboardContext } from "./_infra/contexts.js";
import { createQueryProcessingModule } from "./_infra/queryProcessing.js";
import { type IDashboardQueryService } from "./_infra/queryService.js";
import { rootCommandHandler } from "./_infra/rootCommandHandler.js";
import { createRootEventEmitter } from "./_infra/rootEventEmitter.js";
import { accessibleDashboardsSliceReducer } from "./accessibleDashboards/index.js";
import { automationsSliceReducer } from "./automations/index.js";
import { backendCapabilitiesSliceReducer } from "./backendCapabilities/index.js";
import { catalogSliceReducer } from "./catalog/index.js";
import { configSliceReducer } from "./config/index.js";
import { dashboardPermissionsSliceReducer } from "./dashboardPermissions/index.js";
import { drillSliceReducer } from "./drill/index.js";
import { drillTargetsReducer } from "./drillTargets/index.js";
import { entitlementsSliceReducer } from "./entitlements/index.js";
import { executedSliceReducer } from "./executed/index.js";
import { executionResultsSliceReducer } from "./executionResults/index.js";
import { filterViewsSliceReducer } from "./filterViews/index.js";
import { inaccessibleDashboardsSliceReducer } from "./inaccessibleDashboards/index.js";
import { insightsSliceReducer } from "./insights/index.js";
import { listedDashboardsSliceReducer } from "./listedDashboards/index.js";
import { loadingSliceReducer } from "./loading/index.js";
import { metaSliceReducer } from "./meta/index.js";
import { notificationChannelsSliceReducer } from "./notificationChannels/index.js";
import { permissionsSliceReducer } from "./permissions/index.js";
import { renderModeSliceReducer } from "./renderMode/index.js";
import { restrictedDataSliceReducer } from "./restrictedData/index.js";
import { savingSliceReducer } from "./saving/index.js";
import { showWidgetAsTableSliceReducer } from "./showWidgetAsTable/index.js";
import { tabsSliceReducer } from "./tabs/index.js";
import { type DashboardDispatch, type DashboardState } from "./types.js";
import { uiSliceReducer } from "./ui/index.js";
import { unavailableObjectsSliceReducer } from "./unavailableObjects/index.js";
import { userSliceReducer } from "./user/index.js";

// There are known compatibility issues between CommonJS (CJS) and ECMAScript modules (ESM).
// In ESM, default exports of CJS modules are wrapped in default properties instead of being exposed directly.
// https://github.com/microsoft/TypeScript/issues/52086#issuecomment-1385978414
const createSagaMiddleware = defaultImport(defaultReduxSaga);

// oxlint-disable-next-line typescript-eslint/no-redundant-type-constituents
const nonSerializableEventsAndCommands: (DashboardEventType | DashboardCommandType | string)[] = [
    "GDC.DASH/EVT.COMMAND.STARTED",
    "GDC.DASH/EVT.COMMAND.FAILED",
    "GDC.DASH/EVT.QUERY.FAILED",
    "@@GDC.DASH.SAVE_NEW",
    "@@GDC.DASH.SAVE_BUILDED",
    "@@GDC.DASH.SAVE_EXISTING",
    "@@GDC.DASH.SAVE_AS",
    // Execution events have errors, execution definitions etc. in them
    "GDC.DASH/EVT.WIDGET.EXECUTION_STARTED",
    "GDC.DASH/EVT.WIDGET.EXECUTION_SUCCEEDED",
    "GDC.DASH/EVT.WIDGET.EXECUTION_FAILED",
    // Custom events may contain whatever
    "GDC.DASH/CMD.EVENT.TRIGGER",
    // Drill commands & events contain non-serializable dataView
    "GDC.DASH/CMD.DRILL",
    "GDC.DASH/CMD.EXECUTION_RESULT.UPSERT",
    "GDC.DASH/EVT.DRILL.REQUESTED",
    "GDC.DASH/EVT.DRILL.RESOLVED",
    "GDC.DASH/CMD.DRILL.DRILL_DOWN",
    "GDC.DASH/EVT.DRILL.DRILL_DOWN.REQUESTED",
    "GDC.DASH/EVT.DRILL.DRILL_DOWN.RESOLVED",
    "GDC.DASH/CMD.DRILL.DRILL_TO_INSIGHT",
    "GDC.DASH/EVT.DRILL.DRILL_TO_INSIGHT.REQUESTED",
    "GDC.DASH/EVT.DRILL.DRILL_TO_INSIGHT.RESOLVED",
    "GDC.DASH/CMD.DRILL.DRILL_TO_DASHBOARD",
    "GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.REQUESTED",
    "GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED",
    "GDC.DASH/CMD.DRILL.DRILL_TO_ATTRIBUTE_URL",
    "GDC.DASH/EVT.DRILL.DRILL_TO_ATTRIBUTE_URL.REQUESTED",
    "GDC.DASH/EVT.DRILL.DRILL_TO_ATTRIBUTE_URL.RESOLVED",
    "GDC.DASH/CMD.DRILL.DRILL_TO_CUSTOM_URL",
    "GDC.DASH/EVT.DRILL.DRILL_TO_CUSTOM_URL.REQUESTED",
    "GDC.DASH/EVT.DRILL.DRILL_TO_CUSTOM_URL.RESOLVED",
    "GDC.DASH/CMD.DRILL.DRILL_TO_LEGACY_DASHBOARD",
    "GDC.DASH/EVT.DRILL.DRILL_TO_LEGACY_DASHBOARD.REQUESTED",
    "GDC.DASH/EVT.DRILL.DRILL_TO_LEGACY_DASHBOARD.RESOLVED",
    "GDC.DASH/CMD.DRILL.CROSS_FILTERING",
    "GDC.DASH/EVT.DRILL.CROSS_FILTERING.REQUESTED",
    "GDC.DASH/EVT.DRILL.CROSS_FILTERING.RESOLVED",
    "GDC.DASH/CMD.DRILL.KEY_DRIVER_ANALYSIS",
    "GDC.DASH/EVT.DRILL.KEY_DRIVER_ANALYSIS.REQUESTED",
    "GDC.DASH/EVT.DRILL.KEY_DRIVER_ANALYSIS.RESOLVED",
    "GDC.DASH/CMD.DRILL.DRILLABLE_ITEMS.CHANGE",
    "GDC.DASH/EVT.DRILL.DRILLABLE_ITEMS.CHANGED",
    "meta/setDrillableItems",
    "layout/updateWidgetIdentities",
    "executionResults/upsertExecutionResult",
    "loadingSlice/setLoadingError",
    "savingSlice/setSavingError",
    "automations/setAutomationsError",
];

/*
 * This explicit typing is unfortunate but cannot find better way. Normally the typings get inferred from store,
 * however since this code creates store dynamically such thing is not possible.
 *
 * Beware.. even if we get the inference working through the use of some throw-away internal, the
 * api-extractor will have problems if just the inferred types gets exported unless the value
 * from which it is inferred is exported as well.
 */

/**
 * @internal
 */
export type DashboardStore = EnhancedStore<DashboardState>;

export interface IDashboardStoreEventing {
    /**
     * Specify event handlers to register during the initialization.
     */
    initialEventHandlers?: DashboardEventHandler[];

    /**
     * Specify callback that will be called each time the state changes.
     */
    onStateChange?: (state: DashboardState, dispatch: DashboardDispatch) => void;

    /**
     * Specify callback that will be called when the dashboard eventing subsystem initializes and
     * it is possible to register new or unregister existing event handlers.
     *
     * @remarks
     * Note: these callbacks allow modification of event handlers on an existing, initialized dashboard. See
     * {@link IDashboardEventing.eventHandlers} prop if you want to register handlers _before_ the dashboard
     * initialization starts.
     */
    onEventingInitialized?: (
        registerEventHandler: (handler: DashboardEventHandler) => void,
        unregisterEventHandler: (handler: DashboardEventHandler) => void,
    ) => void;
}

export interface IDashboardStoreConfig {
    /**
     * Specifies context that will be hammered into the saga middleware.
     *
     * @remarks
     * All sagas can then access the values from the context.
     *
     * Remember: `DashboardContext` is part of the public API. Do not store internals in here. If need
     * to have internals in the context, then use the privateContext.
     *
     * This context is automatically passed to all command handlers, query processors and background workers.
     * If you need to obtain the context from some other place, use the `getDashboardContext` generator
     */
    dashboardContext: DashboardContext;

    /**
     * Specify private context that will be hammered into the saga middleware.
     *
     * @remarks
     * Private context may contain internal global configuration / customization that needs to be available
     * in the different parts of the model.
     *
     * The private context is not passed around by the infrastructure. To obtain it, use the `getPrivateContext`
     * generator.
     */
    privateContext?: PrivateDashboardContext;

    /**
     * Specify redux middleware to register into the store.
     */
    additionalMiddleware?: Middleware<any>;

    /**
     * Eventing configuration to apply during store initialization.
     */
    eventing?: IDashboardStoreEventing;

    /**
     * Specify query service implementations.
     *
     * @remarks
     * These will be used to override the default implementations and add new services.
     */
    queryServices?: IDashboardQueryService<any, any>[];

    /**
     * Specify background workers implementations.
     *
     * @remarks
     * Workers are redux-saga iterators that run on the background, they can listen to dashboard events and fire dashboard commands.
     * All the provided workers will run in parallel on the background.
     * Background workers are processed last in the chain of all command and event processing.
     */
    backgroundWorkers: ((context: DashboardContext) => SagaIterator<void>)[];

    /**
     * @internal
     *
     * Specify which render mode will be used for initial rendering.
     *
     * @remarks
     * If you do not specify initialRenderMode, the dashboard component will be display in view mode.
     */
    initialRenderMode: RenderMode;

    /**
     * Preload redux store with particular state. Useful in component testing.
     */
    preloadedState?: DashboardState;
}

function* rootSaga(
    eventEmitter: Saga,
    commandHandler: Saga,
    queryProcessor: Saga,
    backgroundWorkers: ((context: DashboardContext) => SagaIterator<void>)[],
): SagaIterator<void> {
    const dashboardContext: DashboardContext = yield call(getDashboardContext);

    try {
        yield fork(eventEmitter);
        yield fork(commandHandler);
        yield fork(queryProcessor);
        for (const worker of backgroundWorkers) {
            yield fork(worker, dashboardContext);
        }
    } catch (e) {
        console.error("Root saga failed", e);
    }
}

/**
 * Fully configured and initialized dashboard store realized by redux and with redux-sagas.
 */
export interface IReduxedDashboardStore {
    store: DashboardStore;
    registerEventHandler: (handler: DashboardEventHandler) => void;
    unregisterEventHandler: (handler: DashboardEventHandler) => void;
    rootSagaTask: Task;
    /**
     * Starts the root saga if it is no longer running, preserving the existing store and event handlers.
     */
    startRootSaga: () => void;
}

/**
 * This middleware ensures that actions occurring in the dashboard have their meta enriched with appropriate
 * information:
 *  - all actions have an acceptedTimestamp - this represents the moment the action was recognized by the redux machinery
 *  - command actions also have a uuid - this is mainly used to implement the undo/redo logic
 *
 * Moving forward, there might be even more types of information added here.
 *
 * Note that for the time-related properties to make sense, this middleware should be registered as the first of all the middlewares if possible.
 */
const actionMetaFillingMiddleware: Middleware = () => (next) => (action: any) => {
    const nowTimestamp = +new Date();
    action.meta = {
        ...action.meta,
        acceptedTimestamp: nowTimestamp,
    };

    if (action.type.startsWith("GDC.DASH/CMD.")) {
        // see: https://www.reddit.com/r/reactjs/comments/7cfgzr/redux_modifying_action_payload_in_middleware/dppknrh?utm_source=share&utm_medium=web2x&context=3
        action.meta = {
            ...action.meta,
            uuid: uuidv4(),
        };
    }

    return next(action);
};

function mergeQueryServices(
    original: IDashboardQueryService<any, any>[],
    extras: IDashboardQueryService<any, any>[] = [],
): IDashboardQueryService<any, any>[] {
    return Object.values(
        _merge(
            {},
            keyBy(original, (service) => service.name),
            keyBy(extras, (service) => service.name),
        ),
    );
}

export function createDashboardRootReducer({
    queryCache = (state = {}) => state,
}: { queryCache?: Reducer } = {}) {
    return combineReducers({
        loading: loadingSliceReducer,
        saving: savingSliceReducer,
        executed: executedSliceReducer,
        backendCapabilities: backendCapabilitiesSliceReducer,
        config: configSliceReducer,
        entitlements: entitlementsSliceReducer,
        permissions: permissionsSliceReducer,
        tabs: tabsSliceReducer,
        insights: insightsSliceReducer,
        drillTargets: drillTargetsReducer,
        catalog: catalogSliceReducer,
        user: userSliceReducer,
        meta: metaSliceReducer,
        drill: drillSliceReducer,
        listedDashboards: listedDashboardsSliceReducer,
        accessibleDashboards: accessibleDashboardsSliceReducer,
        inaccessibleDashboards: inaccessibleDashboardsSliceReducer,
        unavailableObjects: unavailableObjectsSliceReducer,
        executionResults: executionResultsSliceReducer,
        restrictedData: restrictedDataSliceReducer,
        renderMode: renderModeSliceReducer,
        ui: uiSliceReducer,
        dashboardPermissions: dashboardPermissionsSliceReducer,
        showWidgetAsTable: showWidgetAsTableSliceReducer,
        notificationChannels: notificationChannelsSliceReducer,
        automations: automationsSliceReducer,
        filterViews: filterViewsSliceReducer,
        _queryCache: queryCache,
    });
}

/**
 * Creates a new store for a dashboard.
 *
 * @param config - runtime configuration to apply on the middlewares and the store
 */
export function createDashboardStore(config: IDashboardStoreConfig): IReduxedDashboardStore {
    const queryProcessing = createQueryProcessingModule(
        mergeQueryServices(AllQueryServices, config.queryServices),
    );
    const privateContext = config.privateContext ?? {};
    const sagaMiddleware = createSagaMiddleware({
        context: {
            dashboardContext: config.dashboardContext,
            privateContext,
        },
    });

    const rootReducer = createDashboardRootReducer({ queryCache: queryProcessing.queryCacheReducer });
    const store = configureStore({
        reducer: enableBatching(rootReducer),
        middleware: (getDefaultMiddleware) => {
            return getDefaultMiddleware({
                thunk: false,
                /*
                 * All events that fly through the store have the dashboard context in the `ctx` prop. This is
                 * for the receiver of the event (who may be well off redux).
                 *
                 * Additionally, some events - namely those reporting on error scenarios may include the actual
                 * error instance in them.
                 */
                serializableCheck: {
                    ignoredActions: nonSerializableEventsAndCommands,
                    // events always include ctx
                    // various envelopes allow sending explicit callback functions that will be fired
                    // while processing the enveloped content. the envelopes are purely for 'promisification' of
                    // command or query handling, they have no impact on state; it is no problem that they
                    // have such content in them
                    ignoredActionPaths: ["ctx", "onStart", "onError", "onSuccess"],
                    ignoredPaths: [
                        // drillableItems can be functions (header predicates)
                        "drill.drillableItems",
                        // executions can have Errors stored, also some decorated execution results are non-serializable too
                        "executionResults",
                        "automations.error",
                        "loading.error",
                        "saving.error",
                    ],
                    // prolong the check limit, otherwise this will flood the logs on CI with non-actionable warnings
                    warnAfter: 4096,
                },
                immutableCheck: {
                    warnAfter: 4096,
                },
            })
                .prepend(actionMetaFillingMiddleware)
                .concat(
                    ...(config.additionalMiddleware ? [config.additionalMiddleware] : []),
                    sagaMiddleware as Middleware,
                );
        },
        devTools: {
            name: `Dashboard component state: ${config.dashboardContext.workspace?.substring(0, 5)} - ${
                config.dashboardContext.dashboardRef
                    ? objRefToString(config.dashboardContext.dashboardRef).substring(0, 5)
                    : ""
            }`,
        },
        preloadedState: config.preloadedState,
    });

    const { eventing = {} } = config;

    let rootSagaTask: Task | undefined;

    if (eventing.onStateChange) {
        store.subscribe(() => {
            if (!rootSagaTask?.isCancelled()) {
                eventing.onStateChange?.(store.getState(), store.dispatch);
            }
        });
    }

    const rootEventEmitter = createRootEventEmitter(eventing.initialEventHandlers, store.dispatch);
    eventing.onEventingInitialized?.(rootEventEmitter.registerHandler, rootEventEmitter.unregisterHandler);

    const runRootSaga = () => {
        rootSagaTask = undefined;
        rootSagaTask = sagaMiddleware.run(
            rootSaga,
            rootEventEmitter.eventEmitterSaga,
            rootCommandHandler,
            queryProcessing.rootQueryProcessor,
            config.backgroundWorkers,
        );
        return rootSagaTask;
    };

    const dashboardStore: IReduxedDashboardStore = {
        store,
        registerEventHandler: rootEventEmitter.registerHandler,
        unregisterEventHandler: rootEventEmitter.unregisterHandler,
        rootSagaTask: runRootSaga(),
        startRootSaga: () => {
            if (!dashboardStore.rootSagaTask.isRunning()) {
                dashboardStore.rootSagaTask = runRootSaga();
            }
        },
    };
    return dashboardStore;
}
