// (C) 2021-2026 GoodData Corporation

import { createSelector } from "@reduxjs/toolkit";

import { type IRawExportCustomOverride, type IRawExportCustomOverrides } from "@gooddata/sdk-backend-spi";
import {
    type ICatalogAttribute,
    type ICatalogMeasure,
    type IInsight,
    type IInsightDefinition,
    type IInsightWidget,
    type ObjRef,
    areObjRefsEqual,
    attributeAlias,
    attributeDisplayFormRef,
    attributeLocalId,
    insightAttributes,
    insightMeasures,
    insightRef,
    isDrillToInsight,
    measureAlias,
    measureItem,
    measureLocalId,
    measureTitle,
} from "@gooddata/sdk-model";
import { ignoreTitlesForSimpleMeasures } from "@gooddata/sdk-ui";

import { type ObjRefMap, newInsightMap } from "../../../_staging/metadata/objRefMap.js";
import { createMemoizedSelector } from "../_infra/selectors.js";
import { selectBackendCapabilities } from "../backendCapabilities/backendCapabilitiesSelectors.js";
import {
    selectCatalogAttributesWithComputed,
    selectCatalogDateDatasets,
    selectCatalogMeasures,
} from "../catalog/catalogSelectors.js";
import { selectLocale } from "../config/configSelectors.js";
import { selectAllTabsInsightWidgetContexts, selectWidgetByRef } from "../tabs/layout/layoutSelectors.js";
import { type DashboardSelector, type DashboardState } from "../types.js";

import { insightsAdapter } from "./insightsEntityAdapter.js";

const entitySelectors = insightsAdapter.getSelectors((state: DashboardState) => state.insights);

/**
 * Selects all insights used on the dashboard.
 *
 * @remarks
 * Note: if you are aiming to lookup insights using an ObjRef, then you should instead use the map returned
 * by {@link selectInsightsMap}. If you are aiming to lookup a single insight by its ref, use {@link selectInsightByRef}.
 * Using these selectors is both faster and safer as they take ObjRef type into account and look up the insight
 * depending on the type of the ref.
 *
 * See {@link selectInsightsMap} or {@link selectInsightByRef} for a faster and safer ways to get
 * an insight by its ObjRef.
 * @public
 */
export const selectInsights = entitySelectors.selectAll;

/**
 * Selects refs of all insights used on the dashboard.
 *
 * @alpha
 */
export const selectInsightRefs: DashboardSelector<ObjRef[]> = createSelector(selectInsights, (insights) => {
    return insights.map(insightRef);
});

const addUniqueInsightRef = (insightRefs: ObjRef[], ref: ObjRef) => {
    if (!insightRefs.some((existingRef) => areObjRefsEqual(existingRef, ref))) {
        insightRefs.push(ref);
    }
};

/**
 * Selects refs of insights referenced by dashboard state (widgets, visualization switcher visualizations, and drills).
 *
 * @internal
 */
export const selectDashboardInsightRefs: DashboardSelector<ObjRef[]> = createSelector(
    selectAllTabsInsightWidgetContexts,
    (contexts) => {
        const insightRefs: ObjRef[] = [];

        contexts.forEach(({ widget }) => {
            addUniqueInsightRef(insightRefs, widget.insight);
            widget.drills.forEach((drill) => {
                if (isDrillToInsight(drill)) {
                    addUniqueInsightRef(insightRefs, drill.target);
                }
            });
        });

        return insightRefs;
    },
);

/**
 * Selects all insights and returns them in a mapping of obj ref to the insight object.
 *
 * @alpha
 */
export const selectInsightsMap: DashboardSelector<ObjRefMap<IInsight>> = createSelector(
    selectInsights,
    selectBackendCapabilities,
    (insights, capabilities) => {
        return newInsightMap(insights, capabilities.hasTypeScopedIdentifiers);
    },
);

/**
 * Selects insights referenced by dashboard state (widgets, visualization switcher visualizations, and drills).
 *
 * @internal
 */
export const selectInsightsUsedOnDashboard: DashboardSelector<IInsight[]> = createSelector(
    selectDashboardInsightRefs,
    selectInsightsMap,
    selectInsights,
    (insightRefs, insightsMap, insights) => {
        return insightRefs
            .map((ref) => {
                return (
                    insightsMap.get(ref) ??
                    insights.find((currentInsight) => {
                        return currentInsight.insight.ref
                            ? areObjRefsEqual(currentInsight.insight.ref, ref)
                            : false;
                    })
                );
            })
            .filter((insight): insight is IInsight => {
                return Boolean(insight);
            });
    },
);

/**
 * Selects draft insights referenced by dashboard state (widgets, visualization switcher visualizations, and drills).
 *
 * @internal
 */
export const selectDraftInsightsUsedOnDashboard: DashboardSelector<IInsight[]> = createSelector(
    selectInsightsUsedOnDashboard,
    (insights) => {
        return insights.filter((insight) => insight.insight.isDraft);
    },
);

/**
 * Selects insight used on a dashboard by its ref.
 *
 * @alpha
 */
export const selectInsightByRef: (ref: ObjRef | undefined) => DashboardSelector<IInsight | undefined> =
    createMemoizedSelector((ref: ObjRef | undefined) => {
        return createSelector(selectInsightsMap, (insights) => {
            return ref && insights.get(ref);
        });
    });

/**
 * Selects insight used on a dashboard by widget ref.
 *
 * @alpha
 */
export const selectInsightByWidgetRef: (ref: ObjRef | undefined) => DashboardSelector<IInsight | undefined> =
    createMemoizedSelector((ref: ObjRef | undefined) => {
        return createSelector(selectWidgetByRef(ref), selectInsightsMap, (widget, insights) => {
            const ref = (widget as IInsightWidget)?.insight;
            return ref && insights.get(ref);
        });
    });

/**
 * Measure titles sent as raw-export overrides.
 *
 * An alias wins. Otherwise the title follows {@link ignoreTitlesForSimpleMeasures}, the same
 * rule charts use: an unaliased simple measure that is not ad-hoc takes the current catalogue
 * title, so a metric renamed after the insight was saved exports under that title. That clearing
 * applies only when the catalogue has a current title. A metric left out of the dashboard
 * catalogue, for example by object-availability tags, keeps the title stored on the insight.
 * Stored titles also stay for ad-hoc, derived, and arithmetic measures, and for every measure when
 * the insight has a measure-level date filter.
 */
function resolveRawExportMeasureOverrides(
    insight: IInsightDefinition,
    catalogMeasures: ICatalogMeasure[],
): Record<string, IRawExportCustomOverride> {
    const storedTitles = new Map(
        insightMeasures(insight).map((measure) => [measureLocalId(measure), measureTitle(measure)]),
    );

    return insightMeasures(ignoreTitlesForSimpleMeasures(insight)).reduce(
        (overrides, measure) => {
            const localId = measureLocalId(measure);

            // Alias wins over the stored title. Derived measures without a rename are covered
            // here as well, once fillMissingTitles has run.
            const titleFromInsightMeasure = measureAlias(measure) || measureTitle(measure);
            if (titleFromInsightMeasure) {
                overrides[localId] = {
                    title: titleFromInsightMeasure,
                };
                return overrides;
            }

            // ignoreTitlesForSimpleMeasures clears the stored title of an unaliased simple measure
            // so this lookup can supply the metric's current title. The dashboard catalogue can omit
            // that metric; keep the title stored on the original insight in that case.
            const catalogMeasure = catalogMeasures.find((m) =>
                areObjRefsEqual(m.measure.ref, measureItem(measure)),
            );
            const title = catalogMeasure?.measure.title || storedTitles.get(localId);
            if (title) {
                overrides[localId] = {
                    title,
                };
            }

            return overrides;
        },
        {} as Record<string, IRawExportCustomOverride>,
    );
}

/**
 * Selects raw export custom measure overrides for insight by ref.
 *
 * @privateRemarks
 * For a given insight (identified by its ref), this selector will return a mapping of measure localId to
 * the custom title that should be used when raw exporting the insight.
 * The order of precedence is:
 * 1. If the measure has an alias in the insight definition, use that.
 * 2. If the measure still has a title after ignoreTitlesForSimpleMeasures, use that.
 *    An insight with a measure-level date filter skips that clearing.
 * 3. If the metric is in the catalogue, use its current title.
 * 4. Use the title stored on the original insight. A metric missing from the catalogue keeps it.
 *
 * @alpha
 * @deprecated This selector does not fill in missing titles for derived and arithmetic measures.
 */
const selectRawExportMeasureOverridesForInsightByRef: (
    ref: ObjRef | undefined,
) => DashboardSelector<IRawExportCustomOverrides["measures"] | undefined> = createMemoizedSelector(
    (ref: ObjRef | undefined) => {
        return createSelector(
            selectInsightByRef(ref),
            selectCatalogMeasures,
            selectLocale,
            (insight, catalogMeasures, _locale) => {
                if (!insight) {
                    return undefined;
                }

                return resolveRawExportMeasureOverrides(insight, catalogMeasures);
            },
        );
    },
);

/**
 * Selects raw export custom measure overrides for insight.
 *
 * @privateRemarks
 * For a given insight, this selector will return a mapping of measure localId to
 * the custom title that should be used when raw exporting the insight.
 * The order of precedence is:
 * 1. If the measure has an alias in the insight definition, use that.
 * 2. If the measure still has a title after ignoreTitlesForSimpleMeasures, use that.
 *    An insight with a measure-level date filter skips that clearing.
 * 3. If the metric is in the catalogue, use its current title.
 * 4. Use the title stored on the original insight. A metric missing from the catalogue keeps it.
 *
 * @alpha
 */
const selectRawExportMeasureOverridesForInsight: (
    insight: IInsightDefinition | undefined,
) => DashboardSelector<IRawExportCustomOverrides["measures"] | undefined> = createMemoizedSelector(
    (insight: IInsightDefinition | undefined) => {
        return createSelector(selectCatalogMeasures, (catalogMeasures) => {
            if (!insight) {
                return undefined;
            }

            // the insight needs to have missing titles for derived and arithmetic measures already filled
            return resolveRawExportMeasureOverrides(insight, catalogMeasures);
        });
    },
);

/**
 * Display forms of catalog attributes including computed attributes. Computed attributes are not part of
 * the plain catalog attributes, so without them their titles are missing and raw export headers fall back
 * to local ids.
 */
const selectDisplayFormsWithComputed = createSelector(selectCatalogAttributesWithComputed, (attributes) =>
    attributes.flatMap((attribute) => [...attribute.displayForms, ...attribute.geoPinDisplayForms]),
);

/**
 * For geo display forms (latitude, longitude, area, pin), resolves the parent attribute's
 * default display form title instead of the geo-specific display form title.
 * Returns the original title for non-geo display forms.
 */
function resolveDisplayFormTitle(
    catalogDisplayFormTitle: string,
    catalogDisplayFormType: string | undefined,
    catalogDisplayFormAttributeRef: ObjRef,
    catalogAttributes: ICatalogAttribute[],
): string {
    if (typeof catalogDisplayFormType === "string" && catalogDisplayFormType.startsWith("GDC.geo.")) {
        const parentCatalogAttribute = catalogAttributes.find((ca) =>
            areObjRefsEqual(ca.attribute.ref, catalogDisplayFormAttributeRef),
        );
        if (parentCatalogAttribute) {
            return parentCatalogAttribute.defaultDisplayForm.title;
        }
    }
    return catalogDisplayFormTitle;
}

/**
 * Selects raw export custom display form overrides for insight by ref.
 *
 * @privateRemarks
 * For a given insight (identified by its ref), this selector will return a mapping of attribute localId to
 * the custom title that should be used when raw exporting the insight.
 * The order of precedence is:
 * 1. If the attribute has an alias in the insight definition, use that.
 * 2. Use the title of the attribute from the catalog, trying normal attributes first and then date datasets.
 *    For geo display forms, the parent attribute's default display form title is used instead.
 *
 * @alpha
 */
const selectRawExportDisplayFormOverridesForInsight: (
    insight: IInsightDefinition | undefined,
) => DashboardSelector<IRawExportCustomOverrides["displayForms"] | undefined> = createMemoizedSelector(
    (insight: IInsightDefinition | undefined) => {
        return createSelector(
            selectDisplayFormsWithComputed,
            selectCatalogDateDatasets,
            selectCatalogAttributesWithComputed,
            (catalogAttributeDisplayForms, catalogDateDatasets, catalogAttributes) => {
                if (!insight) {
                    return undefined;
                }

                return insightAttributes(insight).reduce(
                    (overrides, attribute) => {
                        const localId = attributeLocalId(attribute);

                        // first, try getting the title from the insight itself
                        const titleFromInsightAttribute = attributeAlias(attribute);
                        if (titleFromInsightAttribute) {
                            overrides[localId] = {
                                title: titleFromInsightAttribute,
                            };
                            return overrides;
                        }

                        // otherwise, get it from the catalog.
                        // first try the attributes
                        const catalogDisplayForm = catalogAttributeDisplayForms.find((a) =>
                            areObjRefsEqual(a.ref, attributeDisplayFormRef(attribute)),
                        );
                        if (catalogDisplayForm) {
                            overrides[localId] = {
                                title: resolveDisplayFormTitle(
                                    catalogDisplayForm.title,
                                    catalogDisplayForm.displayFormType,
                                    catalogDisplayForm.attribute,
                                    catalogAttributes,
                                ),
                            };
                            return overrides;
                        }

                        // then try the date datasets
                        catalogDateDatasets.forEach((dateDataset) => {
                            const catalogDateAttribute = dateDataset.dateAttributes.find((a) =>
                                areObjRefsEqual(a.defaultDisplayForm.ref, attributeDisplayFormRef(attribute)),
                            );
                            if (catalogDateAttribute) {
                                overrides[localId] = {
                                    title: catalogDateAttribute.defaultDisplayForm.title,
                                };
                            }
                        });

                        return overrides;
                    },
                    {} as Record<string, IRawExportCustomOverride>,
                );
            },
        );
    },
);
/**
 * Selects raw export custom display form overrides for insight by ref.
 *
 * @privateRemarks
 * For a given insight (identified by its ref), this selector will return a mapping of attribute localId to
 * the custom title that should be used when raw exporting the insight.
 * The order of precedence is:
 * 1. If the attribute has an alias in the insight definition, use that.
 * 2. Use the title of the attribute from the catalog, trying normal attributes first and then date datasets.
 *    For geo display forms, the parent attribute's default display form title is used instead.
 *
 * @alpha
 */
const selectRawExportDisplayFormOverridesForInsightByRef: (
    ref: ObjRef | undefined,
) => DashboardSelector<IRawExportCustomOverrides["displayForms"] | undefined> = createMemoizedSelector(
    (ref: ObjRef | undefined) => {
        return createSelector(
            selectInsightByRef(ref),
            selectDisplayFormsWithComputed,
            selectCatalogDateDatasets,
            selectCatalogAttributesWithComputed,
            (insight, catalogAttributeDisplayForms, catalogDateDatasets, catalogAttributes) => {
                if (!insight) {
                    return undefined;
                }

                return insightAttributes(insight).reduce(
                    (overrides, attribute) => {
                        const localId = attributeLocalId(attribute);

                        // first, try getting the title from the insight itself
                        const titleFromInsightAttribute = attributeAlias(attribute);
                        if (titleFromInsightAttribute) {
                            overrides[localId] = {
                                title: titleFromInsightAttribute,
                            };
                            return overrides;
                        }

                        // otherwise, get it from the catalog.
                        // first try the attributes
                        const catalogDisplayForm = catalogAttributeDisplayForms.find((a) =>
                            areObjRefsEqual(a.ref, attributeDisplayFormRef(attribute)),
                        );
                        if (catalogDisplayForm) {
                            overrides[localId] = {
                                title: resolveDisplayFormTitle(
                                    catalogDisplayForm.title,
                                    catalogDisplayForm.displayFormType,
                                    catalogDisplayForm.attribute,
                                    catalogAttributes,
                                ),
                            };
                            return overrides;
                        }

                        // then try the date datasets
                        catalogDateDatasets.forEach((dateDataset) => {
                            const catalogDateAttribute = dateDataset.dateAttributes.find((a) =>
                                areObjRefsEqual(a.defaultDisplayForm.ref, attributeDisplayFormRef(attribute)),
                            );
                            if (catalogDateAttribute) {
                                overrides[localId] = {
                                    title: catalogDateAttribute.defaultDisplayForm.title,
                                };
                            }
                        });

                        return overrides;
                    },
                    {} as Record<string, IRawExportCustomOverride>,
                );
            },
        );
    },
);

/**
 * Selects raw export custom overrides for insight by ref.
 *
 * @deprecated The insights reached by refs don't have missing titles for derived and arithmetic measures filled in.
 * @alpha
 */
export const selectRawExportOverridesForInsightByRef: (
    ref: ObjRef | undefined,
) => DashboardSelector<IRawExportCustomOverrides | undefined> = createMemoizedSelector(
    (ref: ObjRef | undefined) => {
        return createSelector(
            selectRawExportMeasureOverridesForInsightByRef(ref),
            selectRawExportDisplayFormOverridesForInsightByRef(ref),
            (measureOverrides, displayFormOverrides) => {
                return {
                    measures: measureOverrides,
                    displayForms: displayFormOverrides,
                };
            },
        );
    },
);

/**
 * Selects raw export custom overrides for insight. Note that it's recommended to use
 * fillMissingTitles to fill in missing titles for derived and arithmetic measures.
 *
 * @alpha
 */
export const selectRawExportOverridesForInsight: (
    insight: IInsightDefinition | undefined,
) => DashboardSelector<IRawExportCustomOverrides | undefined> = createMemoizedSelector(
    (insight: IInsightDefinition | undefined) => {
        return createSelector(
            selectRawExportMeasureOverridesForInsight(insight),
            selectRawExportDisplayFormOverridesForInsight(insight),
            (measureOverrides, displayFormOverrides) => {
                return {
                    measures: measureOverrides,
                    displayForms: displayFormOverrides,
                };
            },
        );
    },
);
