// (C) 2026 GoodData Corporation

import { expect } from "@playwright/test";

import { authedRouteFetch, injectAuthHeader } from "@gooddata/sdk-e2e-utils";

import { API_TOKEN, test } from "../config.js";
import { visit } from "../helpers.js";

test.beforeEach(async ({ page }) => {
    await injectAuthHeader(page, API_TOKEN);
});

const TAB_COUNT = 14;

type DashboardContent = Record<string, unknown> & {
    tabs?: Array<Record<string, unknown>>;
    layout?: unknown;
    filterContextRef?: unknown;
};

test.describe("Dashboard tabs in a container narrower than the viewport (STL-3984)", {}, () => {
    test(
        "should fit the dashboard into its container and keep header buttons visible with many tabs",
        { tag: ["@pre-merge-integrated"] },
        async ({ page }) => {
            await page.setViewportSize({ width: 1600, height: 900 });

            // Serve the dashboard with many long-named tabs, without writing to the backend.
            await page.route(
                (url) => /\/analyticalDashboards\/[^/]+$/.test(url.pathname),
                async (route) => {
                    const response = await authedRouteFetch(route, API_TOKEN);
                    const body = (await response.json()) as {
                        data?: { attributes?: { content?: DashboardContent } };
                    };
                    const content = body.data?.attributes?.content;
                    if (content) {
                        const template = content.tabs?.[0] ?? {
                            layout: content.layout,
                            filterContextRef: content.filterContextRef,
                        };
                        content.tabs = Array.from({ length: TAB_COUNT }, (_, i) => ({
                            ...template,
                            localIdentifier: `many_tabs_${i}`,
                            title: `Quarterly revenue overview ${i + 1}`,
                        }));
                    }
                    await route.fulfill({ response, json: body });
                },
            );

            await visit(page, "dashboard/dashboard-narrow-container");

            const host = page.locator(".e2e-narrow-host");
            const content = page.locator(".gd-dash-content").first();
            await expect(page.locator(".gd-dash-tabs").first()).toBeVisible();

            const hostBox = await host.evaluate((el) => ({
                right: el.getBoundingClientRect().right,
                clientWidth: el.clientWidth,
                scrollWidth: el.scrollWidth,
            }));
            const contentWidth = await content.evaluate((el) => el.getBoundingClientRect().width);

            // The dashboard fits the container: no horizontal overflow in the host.
            expect(hostBox.scrollWidth - hostBox.clientWidth).toBeLessThanOrEqual(1);
            expect(contentWidth).toBeLessThanOrEqual(hostBox.clientWidth + 1);

            // The "All tabs" button is inside the container.
            const allTabsButton = page.locator(".gd-ui-kit-tabs__dropdown-wrapper button").first();
            await expect(allTabsButton).toBeVisible();
            const buttonRight = await allTabsButton.evaluate((el) => el.getBoundingClientRect().right);
            expect(buttonRight).toBeLessThanOrEqual(hostBox.right + 1);

            // A header action (Share or Edit) is visible and inside the container.
            const headerAction = page.locator(".s-header-share-button, .s-edit_button").first();
            await expect(headerAction).toBeVisible();
            const actionRight = await headerAction.evaluate((el) => el.getBoundingClientRect().right);
            expect(actionRight).toBeLessThanOrEqual(hostBox.right + 1);
        },
    );
});
