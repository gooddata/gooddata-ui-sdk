// (C) 2026 GoodData Corporation

import { type RefObject, useEffect, useRef } from "react";

import { useDispatch, useSelector } from "react-redux";

import { type IWidget, type ObjRef, idRef, serializeObjRef } from "@gooddata/sdk-model";
import {
    type DashboardSelector,
    type DashboardSelectorEvaluator,
    type DashboardState,
    newDisplayFormMap,
    selectActiveTab,
    selectAllFiltersForWidgetByRefAcrossTabs,
    selectAllTabsWidgetContexts,
    selectAttributeFilterDisplayFormsMap,
    selectCatalogAttributesWithComputed,
    selectCatalogDateDatasets,
    selectDashboardAiDefinition,
    selectDashboardAiLiveFilters,
    selectDashboardId,
    selectDashboardTitle,
    selectFilterContextFilters,
    selectInsightsMap,
    selectIsNewDashboard,
    selectVisualizationSwitcherActiveVisualizations,
    selectWeekStart,
} from "@gooddata/sdk-ui-dashboard";
import { dashboardFilterToFilterContextItem } from "@gooddata/sdk-ui-dashboard/internal";
import { _isEqual } from "@gooddata/util";

import { contextSetupEnabledSelector } from "../../store/chatWindow/chatWindowSelectors.js";
import { setAmbientUserContextAction } from "../../store/chatWindow/chatWindowSlice.js";
import { mergeContexts } from "../build.js";
import {
    buildDashboardContext,
    buildDashboardReferences,
    buildFiltersContext,
    buildWidgetsContext,
} from "../dashboard.js";

const selectExecutionResultEntities: DashboardSelector<DashboardState["executionResults"]["entities"]> = (
    state,
) => state.executionResults.entities;

type AppliedContext = {
    context: ReturnType<typeof buildFromDashboard>;
    contextSetupEnabled: boolean;
    dispatch: ReturnType<typeof useDispatch>;
};

export function useDashboardAmbientContext(dashboardSelector?: DashboardSelectorEvaluator | null) {
    const dispatch = useDispatch();
    const contextSetupEnabled = useSelector(contextSetupEnabledSelector);
    const used = useRef(false);
    const applied = useRef<AppliedContext | undefined>(undefined);

    useEffect(() => {
        if (!dashboardSelector) {
            applied.current = undefined;
            setContext(dispatch, undefined, used, dashboardSelector);
            return;
        }
        // Hosts typically create a new evaluator on every dashboard state notification
        const context = buildFromDashboard(dashboardSelector);
        if (
            applied.current?.contextSetupEnabled === contextSetupEnabled &&
            applied.current.dispatch === dispatch &&
            _isEqual(applied.current.context, context)
        ) {
            return;
        }
        applied.current = { context, contextSetupEnabled, dispatch };
        setContext(dispatch, context, used, dashboardSelector);
    }, [dashboardSelector, contextSetupEnabled, dispatch]);
}

function setContext(
    dispatch: ReturnType<typeof useDispatch>,
    context: ReturnType<typeof buildFromDashboard>,
    used: RefObject<boolean>,
    dashboardSelector?: DashboardSelectorEvaluator | null,
) {
    if (context) {
        dispatch(setAmbientUserContextAction({ userContext: context }));
        used.current = true;
    }
    if (!context && (used.current || dashboardSelector === null)) {
        dispatch(setAmbientUserContextAction({ userContext: undefined }));
        used.current = false;
    }
}

function buildFromDashboard(dashboardSelector: DashboardSelectorEvaluator) {
    const dashboardId = selectWithDefault(dashboardSelector, selectDashboardId, "new-dashboard");
    const dashboardTitle = selectWithDefault(dashboardSelector, selectDashboardTitle, "");
    const isNewDashboard = selectWithDefault(dashboardSelector, selectIsNewDashboard, false);

    const filterContextItems = selectWithDefault(dashboardSelector, selectFilterContextFilters, []);
    const displayForms = selectWithDefault(
        dashboardSelector,
        selectAttributeFilterDisplayFormsMap,
        newDisplayFormMap([]),
    );

    const weekStart = selectWithDefault(dashboardSelector, selectWeekStart, "Sunday");

    const widgetContexts = selectWithDefault(dashboardSelector, selectAllTabsWidgetContexts, []);
    const widgetsMap = new Map<ObjRef, IWidget>();
    const widgetFiltersMap = new Map<string, ReturnType<typeof buildFiltersContext>>();

    for (const context of widgetContexts) {
        widgetsMap.set(context.widget.ref, context.widget as IWidget);
        const [commonDateFilters, otherFilters] = selectWithDefault(
            dashboardSelector,
            selectAllFiltersForWidgetByRefAcrossTabs(context.widget.ref),
            [[], []],
        );
        widgetFiltersMap.set(
            serializeObjRef(context.widget.ref),
            buildFiltersContext(
                [...commonDateFilters, ...otherFilters]
                    .map((f) => dashboardFilterToFilterContextItem(f, true))
                    .filter((f) => !!f),
                displayForms,
                weekStart,
            ),
        );
    }

    const activeTab = selectWithOptional(dashboardSelector, selectActiveTab);
    const insightsMap = selectWithOptional(dashboardSelector, selectInsightsMap);
    const catalogAttributes = selectWithDefault(dashboardSelector, selectCatalogAttributesWithComputed, []);
    const dateDatasets = selectWithDefault(dashboardSelector, selectCatalogDateDatasets, []);
    const aiDefinition = selectWithOptional(dashboardSelector, selectDashboardAiDefinition);
    const liveFilters = selectWithOptional(dashboardSelector, selectDashboardAiLiveFilters);
    const visualizationSwitcherActiveVisualizations = selectWithDefault(
        dashboardSelector,
        selectVisualizationSwitcherActiveVisualizations,
        {},
    );

    const resultsEnvelopes = selectWithDefault(dashboardSelector, selectExecutionResultEntities, {});
    const results = Object.entries(resultsEnvelopes).reduce((acc, [key, value]) => {
        acc.set(key, value.executionResult?.resultId() ?? undefined);
        return acc;
    }, new Map<string, string | undefined>());

    const filters = buildFiltersContext(filterContextItems ?? [], displayForms, weekStart);
    const { widgets } = buildWidgetsContext(
        widgetsMap,
        results,
        visualizationSwitcherActiveVisualizations,
        insightsMap,
        widgetFiltersMap,
    );
    const references = buildDashboardReferences(widgets, insightsMap, catalogAttributes, dateDatasets);

    return mergeContexts(
        buildDashboardContext(
            {
                ref: idRef(dashboardId, "analyticalDashboard"),
                isNew: isNewDashboard,
                title: dashboardTitle,
                widgets,
                filters,
                ...(references ? { references } : {}),
                ...(activeTab ? { activeTabId: activeTab.localIdentifier } : {}),
            },
            aiDefinition,
            liveFilters,
        ),
    );
}

function selectWithDefault<T>(
    dashboardSelector: DashboardSelectorEvaluator,
    selector: DashboardSelector<T>,
    defaultValue: NonNullable<T>,
): NonNullable<T> {
    try {
        return dashboardSelector(selector) ?? defaultValue;
    } catch {
        return defaultValue;
    }
}

function selectWithOptional<T>(
    dashboardSelector: DashboardSelectorEvaluator,
    selector: DashboardSelector<T>,
): T | undefined {
    try {
        return dashboardSelector(selector);
    } catch {
        return undefined;
    }
}
