// (C) 2026 GoodData Corporation

import { type PropsWithChildren } from "react";

import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import { type IDashboardLayout, type IInsightWidget, idRef } from "@gooddata/sdk-model";
import { BackendProvider, WorkspaceProvider } from "@gooddata/sdk-ui";

import { InternalIntlWrapper } from "../../internal/utils/internalIntlProvider.js";

import { automation, dashboardExport, widgetExport } from "./attachments.test.helpers.js";
import { AutomationAttachments } from "./AutomationAttachments.js";
import { useAttachmentsDashboardLayoutLoader } from "./useAttachmentsDashboardLayoutLoader.js";

const insightWidget = (id: string, insight: string): IInsightWidget => ({
    type: "insight",
    insight: idRef(insight, "insight"),
    ref: idRef(id),
    uri: id,
    identifier: id,
    title: id,
    description: "",
    ignoreDashboardFilters: [],
    drills: [],
});

const layout: IDashboardLayout = {
    type: "IDashboardLayout",
    sections: [
        {
            type: "IDashboardLayoutSection",
            items: [insightWidget("w-ok", "ins-ok"), insightWidget("w-restricted", "ins-restricted")].map(
                (widget) => ({
                    type: "IDashboardLayoutItem" as const,
                    size: { xl: { gridWidth: 6 } },
                    widget,
                }),
            ),
        },
    ],
};

const okInsight = {
    insight: {
        identifier: "ins-ok",
        uri: "ins-ok",
        ref: idRef("ins-ok", "insight"),
        title: "ins-ok",
        visualizationUrl: "local:column",
        buckets: [],
        filters: [],
        sorts: [],
        properties: {},
    },
};

const backend = {
    workspace: () => ({
        dashboards: () => ({
            getDashboardWithReferences: vi.fn(() =>
                Promise.resolve({
                    dashboard: { tabs: [{ localIdentifier: "tab", title: "Overview", layout }] },
                    references: {
                        insights: [okInsight],
                        unavailable: [
                            { ref: idRef("ins-restricted", "insight"), type: "insight", reason: "forbidden" },
                        ],
                    },
                }),
            ),
        }),
    }),
} as unknown as IAnalyticalBackend;

const Attachments = () => {
    const loadDashboardLayout = useAttachmentsDashboardLayoutLoader();
    return (
        <AutomationAttachments
            automation={automation([
                dashboardExport("PDF"),
                widgetExport("w-ok", "Return vs benchmark", "PNG"),
                widgetExport("w-ok", "Return vs benchmark", "XLSX"),
                widgetExport("w-restricted", "Gap by sector", "PNG"),
                widgetExport("w-restricted", "Gap by sector", "XLSX"),
            ])}
            loadDashboardLayout={loadDashboardLayout}
        />
    );
};

describe("AutomationAttachments with a widget whose visualization the user may not read", () => {
    it("does not name that widget", async () => {
        const user = userEvent.setup();
        render(<Attachments />, {
            wrapper: ({ children }: PropsWithChildren) => (
                <BackendProvider backend={backend}>
                    <InternalIntlWrapper>
                        <WorkspaceProvider workspace="workspace">{children}</WorkspaceProvider>
                    </InternalIntlWrapper>
                </BackendProvider>
            ),
        });

        await user.click(screen.getByRole("button", { name: /attachments/i }));
        const dialog = await screen.findByRole("dialog");
        expect(await within(dialog).findByText(/Return vs benchmark/)).toBeTruthy();

        expect(within(dialog).queryByText(/Gap by sector/)).toBeNull();
        expect(dialog.querySelector('[title*="Gap by sector"]')).toBeNull();

        const item = within(dialog).getByText("You don't have access").closest("li")!;
        expect(within(item).getByRole("button", { name: /2 formats/i })).toBeTruthy();
        expect(within(dialog).getByText(/Attachments \(5\)/)).toBeTruthy();
    });
});
