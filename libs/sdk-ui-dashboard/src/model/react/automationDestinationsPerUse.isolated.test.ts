// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type INotificationChannelMetadataObject } from "@gooddata/sdk-model";

import { SimpleDashboardIdentifier } from "../../tests/SimpleDashboard.test.helpers.js";
import { type DashboardTester, preloadedTesterFactory } from "../DashboardTester.js";
import { selectConfig } from "../store/config/configSelectors.js";
import { configActions } from "../store/config/index.js";
import { notificationChannelsActions } from "../store/notificationChannels/index.js";
import { permissionsActions } from "../store/permissions/index.js";
import { selectPermissions } from "../store/permissions/permissionsSelectors.js";
import { type DashboardState } from "../store/types.js";
import {
    IN_PLATFORM_CHANNEL,
    S3_CHANNEL,
    SMTP_CHANNEL,
    WEBHOOK_CHANNEL,
} from "../tests/NotificationChannels.test.helpers.js";

import { useDashboardScheduledEmailsData } from "./useDasboardScheduledEmails/useDashboardScheduledEmailsData.js";
import { useDashboardAlertsData } from "./useDashboardAlerting/useDashboardAlertsData.js";

// the hooks run their real selectors over the state of a loaded dashboard
const store = vi.hoisted((): { state?: DashboardState } => ({}));

vi.mock("./DashboardStoreProvider.js", () => ({
    useDashboardSelector: <T>(selector: (state: DashboardState) => T): T => {
        if (!store.state) {
            throw new Error("the dashboard state is not set");
        }
        return selector(store.state);
    },
}));

let tester: DashboardTester;

beforeEach(async () => {
    await preloadedTesterFactory((loaded) => {
        tester = loaded;
    }, SimpleDashboardIdentifier);
});

function withDestinations(
    channels: INotificationChannelMetadataObject[],
    options: { canManageWorkspace: boolean; enableExportToDocumentStorage?: boolean },
) {
    const config = selectConfig(tester.state());
    tester.dispatch(
        configActions.setConfig({
            ...config,
            settings: {
                ...config.settings,
                enableExportToDocumentStorage: options.enableExportToDocumentStorage ?? false,
            },
        }),
    );
    tester.dispatch(
        permissionsActions.setPermissions({
            ...selectPermissions(tester.state()),
            canManageProject: options.canManageWorkspace,
            canCreateAutomation: true,
        }),
    );
    tester.dispatch(notificationChannelsActions.setNotificationChannels(channels));
    // the count request asks for the same types as the list
    tester.dispatch(notificationChannelsActions.setNotificationChannelsCount(channels.length));
    store.state = tester.state();
}

function renderMenuData() {
    return {
        schedules: renderHook(() => useDashboardScheduledEmailsData({})).result.current,
        alerts: renderHook(() => useDashboardAlertsData({})).result.current,
    };
}

describe("automation destinations per use", () => {
    it.each([false, true])(
        "offers scheduled exports but no alerts when all destinations are S3 (export to document storage: %s)",
        (enableExportToDocumentStorage) => {
            withDestinations([S3_CHANNEL], { canManageWorkspace: false, enableExportToDocumentStorage });

            const { schedules, alerts } = renderMenuData();

            expect(schedules.isScheduledEmailingVisible).toBe(true);
            expect(schedules.isScheduledManagementEmailingVisible).toBe(true);
            expect(alerts.isAlertingVisible).toBe(false);
            expect(alerts.isAlertManagementVisible).toBe(false);
        },
    );

    it("offers neither without any destination, as today", () => {
        withDestinations([], { canManageWorkspace: false });

        const { schedules, alerts } = renderMenuData();

        expect(schedules.isScheduledEmailingVisible).toBe(false);
        expect(alerts.isAlertingVisible).toBe(false);
    });

    it("lists S3 destinations for schedules but never for alerts, both by title, A to Z, not in the API order", () => {
        withDestinations([WEBHOOK_CHANNEL, S3_CHANNEL, IN_PLATFORM_CHANNEL, SMTP_CHANNEL], {
            canManageWorkspace: false,
            enableExportToDocumentStorage: true,
        });

        const { schedules, alerts } = renderMenuData();

        // the alert dialog starts a new alert on the first one
        expect(alerts.notificationChannels.map((channel) => channel.title)).toEqual([
            SMTP_CHANNEL.title,
            IN_PLATFORM_CHANNEL.title,
            WEBHOOK_CHANNEL.title,
        ]);
        expect(schedules.notificationChannels.map((channel) => channel.title)).toEqual([
            SMTP_CHANNEL.title,
            S3_CHANNEL.title,
            IN_PLATFORM_CHANNEL.title,
            WEBHOOK_CHANNEL.title,
        ]);
        expect(alerts.isAlertingVisible).toBe(true);
    });
});
