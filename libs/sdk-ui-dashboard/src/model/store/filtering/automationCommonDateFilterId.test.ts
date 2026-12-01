// (C) 2026 GoodData Corporation

// @vitest-environment node

import { beforeEach, describe, expect, it } from "vitest";

import { SimpleDashboardIdentifier } from "../../../tests/SimpleDashboard.test.helpers.js";
import { type DashboardTester, preloadedTesterFactory } from "../../DashboardTester.js";
import { tabsActions } from "../tabs/index.js";

import {
    selectAutomationAvailableDashboardFilters,
    selectAutomationCommonDateFilterId,
} from "./dashboardFilterSelectors.js";

describe("selectAutomationCommonDateFilterId on a dashboard that hides its date filter", () => {
    let Tester: DashboardTester;

    beforeEach(async () => {
        await preloadedTesterFactory((tester) => {
            Tester = tester;
        }, SimpleDashboardIdentifier);
    });

    it("names the common date filter an automation stores although the dashboard hides it", () => {
        const commonDateFilterId = selectAutomationCommonDateFilterId(Tester.state());

        Tester.dispatch(tabsActions.setDateFilterConfigMode("hidden"));

        expect(commonDateFilterId).toBeDefined();
        expect(selectAutomationAvailableDashboardFilters(Tester.state())).not.toContainEqual(
            expect.objectContaining({
                dateFilter: expect.objectContaining({ localIdentifier: commonDateFilterId }),
            }),
        );
        expect(selectAutomationCommonDateFilterId(Tester.state())).toBe(commonDateFilterId);
    });
});
