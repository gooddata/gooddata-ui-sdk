// (C) 2026 GoodData Corporation

import { beforeEach, describe, expect, it } from "vitest";

import { ReferenceMd } from "@gooddata/reference-workspace";
import { type IDashboardFilterReference, idRef, isDashboardDateFilterReference } from "@gooddata/sdk-model";

import {
    disableInsightWidgetDateFilter,
    ignoreDateFilterOnInsightWidget,
    ignoreFilterOnInsightWidget,
    unignoreDateFilterOnInsightWidget,
} from "../../commands/insight.js";
import { type DashboardTester, preloadedTesterFactory } from "../../DashboardTester.js";
import { tabsActions } from "../../store/tabs/index.js";
import { selectAnalyticalWidgetByRef } from "../../store/tabs/layout/layoutSelectors.js";
import {
    ComplexDashboardFilters,
    ComplexDashboardIdentifier,
    ComplexDashboardWidgets,
} from "../../tests/ComplexDashboard.test.helpers.js";

describe("change insight widget filter settings handler", () => {
    describe("period of a date dataset", () => {
        const closed = ReferenceMd.DateDatasets.Closed.ref;
        // the heatmap has a date dataset and ignores no dashboard filter
        const widgetRef = ComplexDashboardWidgets.ThirdSection.Heatmap.ref;
        const ignoredPeriod: IDashboardFilterReference = { type: "dateFilterReference", dataSet: closed };

        let Tester: DashboardTester;

        const ignoredDateFilters = () =>
            selectAnalyticalWidgetByRef(widgetRef)(Tester.state())?.ignoreDashboardFilters.filter(
                isDashboardDateFilterReference,
            );

        beforeEach(async () => {
            await preloadedTesterFactory((tester) => {
                Tester = tester;
            }, ComplexDashboardIdentifier);
            Tester.dispatch(
                tabsActions.upsertDateFilter({
                    type: "parameterized",
                    parameter: idRef("fy_2026", "parameter"),
                    dataSet: closed,
                }),
            );
            await Tester.dispatchAndWaitFor(
                ignoreDateFilterOnInsightWidget(widgetRef, closed),
                "GDC.DASH/EVT.INSIGHT_WIDGET.FILTER_SETTINGS_CHANGED",
            );
        });

        it("should ignore the period by its date dataset", () => {
            expect(ignoredDateFilters()).toEqual([ignoredPeriod]);
        });

        it("should keep the period ignored when an attribute filter gets ignored", async () => {
            await Tester.dispatchAndWaitFor(
                ignoreFilterOnInsightWidget(widgetRef, ComplexDashboardFilters.FirstAttribute.idRef),
                "GDC.DASH/EVT.INSIGHT_WIDGET.FILTER_SETTINGS_CHANGED",
            );

            expect(ignoredDateFilters()).toEqual([ignoredPeriod]);
        });

        it("should keep the period ignored when the date filter of the widget is disabled", async () => {
            await Tester.dispatchAndWaitFor(
                disableInsightWidgetDateFilter(widgetRef),
                "GDC.DASH/EVT.INSIGHT_WIDGET.FILTER_SETTINGS_CHANGED",
            );

            expect(ignoredDateFilters()).toEqual([ignoredPeriod]);
        });

        it("should stop ignoring the period", async () => {
            await Tester.dispatchAndWaitFor(
                unignoreDateFilterOnInsightWidget(widgetRef, closed),
                "GDC.DASH/EVT.INSIGHT_WIDGET.FILTER_SETTINGS_CHANGED",
            );

            expect(ignoredDateFilters()).toEqual([]);
        });
    });
});
