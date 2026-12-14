// (C) 2026 GoodData Corporation

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { createInternalIntl } from "../../../localization/createInternalIntl.js";
import { type IInsightMenuItem } from "../types.js";

import { getDefaultInsightMenuItems } from "./getDefaultInsightMenuItems.js";
import { type IUseInsightMenuConfig } from "./types.js";

const intl = createInternalIntl();

const noop = () => {};

const baseConfig: IUseInsightMenuConfig = {
    exportXLSXDisabled: false,
    exportCSVDisabled: false,
    exportCSVRawDisabled: false,
    isExporting: false,
    scheduleExportDisabled: true,
    scheduleExportManagementDisabled: true,
    exportPdfPresentationDisabled: false,
    exportPowerPointPresentationDisabled: false,
    exportPngImageDisabled: false,
    exportPdfTabularDisabled: false,
    onExportXLSX: noop,
    onExportCSV: noop,
    onExportRawCSV: noop,
    onScheduleExport: noop,
    onScheduleManagementExport: noop,
    onAlertingManagementOpen: noop,
    onExportPowerPointPresentation: noop,
    onExportPdfPresentation: noop,
    onExportPngImage: noop,
    onExportPdfTabular: noop,
    isExportRawVisible: true,
    isExportVisible: true,
    isExportPngImageVisible: true,
    isExportPdfTabularVisible: true,
    isScheduleExportVisible: false,
    isScheduleExportManagementVisible: false,
    isDataError: false,
    isAlertingVisible: true,
    isAlertManagementVisible: true,
    alertingDisabled: true,
    alertingDisabledReason: "noDestinations",
    canCreateAutomation: false,
};

describe("getDefaultInsightMenuItems without alert destinations", () => {
    afterEach(cleanup);

    it("should link the alerts management tooltip to Alerts & exports settings in a new tab", () => {
        const items: IInsightMenuItem[] = getDefaultInsightMenuItems(intl, baseConfig);
        const alerts = items.find((item) => "itemId" in item && item.itemId === "AlertsManagement");
        expect(alerts && "tooltip" in alerts && alerts.tooltip).toBeDefined();

        render(<>{alerts && "tooltip" in alerts ? alerts.tooltip : null}</>);

        const link = screen.getByRole("link");
        expect(link).toHaveAttribute("href", "/organization/settings/configuration/alerts-and-exports");
        expect(link).toHaveAttribute("target", "_blank");
    });
});
