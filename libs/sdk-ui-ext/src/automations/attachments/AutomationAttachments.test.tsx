// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { type IAutomationMetadataObject, idRef } from "@gooddata/sdk-model";
import { WorkspaceProvider } from "@gooddata/sdk-ui";
import { UiAsyncTable, UiFocusTrap } from "@gooddata/sdk-ui-kit";

import { InternalIntlWrapper } from "../../internal/utils/internalIntlProvider.js";

import { type IAttachmentsDashboardLayout } from "./attachments.js";
import { automation, dashboardExport, widgetExport } from "./attachments.test.helpers.js";
import { AutomationAttachments } from "./AutomationAttachments.js";
import { type AttachmentsDashboardLayoutLoader } from "./useAttachmentsDashboardLayoutLoader.js";

const wrapper = ({ children }: { children?: ReactNode }) => (
    <InternalIntlWrapper>
        <WorkspaceProvider workspace="workspace">{children}</WorkspaceProvider>
    </InternalIntlWrapper>
);

const dashboardSchedule = automation([dashboardExport("PDF")]);

const portfolioPack = automation([
    dashboardExport("PDF"),
    widgetExport("w2", "Gap by sector", "PNG"),
    widgetExport("w2", "Gap by sector", "XLSX"),
    widgetExport("w1", "Return vs benchmark", "PNG"),
    widgetExport("w1", "Return vs benchmark", "XLSX"),
]);

const layoutWithTabs: IAttachmentsDashboardLayout = {
    tabs: [
        { id: "t1", title: "Overview", widgetIds: ["w1"] },
        { id: "t2", title: "Regions", widgetIds: ["w2"] },
    ],
    widgetVisualizationTypes: {},
    visualizationTypes: {},
    restrictedWidgetIds: [],
    restrictedInsightIds: [],
};

const layoutWithUntitledTab: IAttachmentsDashboardLayout = {
    tabs: [
        { id: "t1", title: "Overview", widgetIds: ["w1"] },
        { id: "t2", title: "", widgetIds: ["w2"] },
    ],
    widgetVisualizationTypes: {},
    visualizationTypes: {},
    restrictedWidgetIds: [],
    restrictedInsightIds: [],
};

const layoutWithBlankTab: IAttachmentsDashboardLayout = {
    ...layoutWithUntitledTab,
    tabs: [
        { id: "t1", title: "Overview", widgetIds: ["w1"] },
        { id: "t2", title: "   ", widgetIds: ["w2"] },
    ],
};

const layoutWithoutTabs: IAttachmentsDashboardLayout = {
    tabs: [{ id: "", title: "", widgetIds: ["w1", "w2"] }],
    widgetVisualizationTypes: {},
    visualizationTypes: {},
    restrictedWidgetIds: [],
    restrictedInsightIds: [],
};

const FORMAT_NAMES = "Snapshot (.png), Formatted data (.xlsx)";
const TWO_FORMATS = `2 formats: ${FORMAT_NAMES}`;

const loaderOf = (layout: IAttachmentsDashboardLayout) =>
    vi.fn<AttachmentsDashboardLayoutLoader>(() => Promise.resolve(layout));

const renderAttachments = (
    item: IAutomationMetadataObject,
    loadDashboardLayout = loaderOf(layoutWithoutTabs),
) => {
    render(<AutomationAttachments automation={item} loadDashboardLayout={loadDashboardLayout} />, {
        wrapper,
    });
    return { user: userEvent.setup(), loadDashboardLayout };
};

const headings = (list: HTMLElement) =>
    within(list)
        .getAllByRole("heading")
        .map((heading) => heading.textContent);

const itemsOf = (list: HTMLElement, group: string) =>
    within(within(list).getByRole("list", { name: group }))
        .getAllByRole("listitem")
        .map((item) => item.textContent);

describe("AutomationAttachments", () => {
    it("shows the number of files as a button that opens their list", async () => {
        const { user, loadDashboardLayout } = renderAttachments(dashboardSchedule);

        const count = screen.getByRole("button", { name: "1 attachment. Show attachments" });
        expect(count).toHaveTextContent("1");
        expect(count).toHaveAttribute("aria-haspopup", "dialog");
        expect(count).toHaveAttribute("aria-expanded", "false");

        await user.click(count);

        const dialog = await screen.findByRole("dialog", { name: "Attachments (1)" });
        expect(count).toHaveAttribute("aria-expanded", "true");
        expect(headings(dialog)).toEqual(["Dashboard"]);
        expect(itemsOf(dialog, "Dashboard")).toEqual(["Portfolio overview(.pdf)"]);
        expect(loadDashboardLayout).not.toHaveBeenCalled();
    });

    it("lists the dashboard and then the widgets in the dashboard's layout order", async () => {
        const { user, loadDashboardLayout } = renderAttachments(portfolioPack);

        await user.click(screen.getByRole("button", { name: "5 attachments. Show attachments" }));

        const dialog = await screen.findByRole("dialog", { name: "Attachments (5)" });
        await waitFor(() => expect(headings(dialog)).toEqual(["Dashboard", "Widgets"]));
        expect(itemsOf(dialog, "Widgets")).toEqual(["Return vs benchmark(2)", "Gap by sector(2)"]);
        expect(within(dialog).getAllByRole("button", { name: TWO_FORMATS })).toHaveLength(2);
        expect(loadDashboardLayout).toHaveBeenCalledExactlyOnceWith("workspace", "dash");
    });

    it("names a line with no stored title and no file name as untitled", async () => {
        const stored = widgetExport("w1", "x", "PNG");
        const item = automation([
            { ...stored, title: "", requestPayload: { ...stored.requestPayload, fileName: "" } },
        ]);
        const { user } = renderAttachments(item);

        await user.click(screen.getByRole("button", { name: "1 attachment. Show attachments" }));

        const dialog = await screen.findByRole("dialog", { name: "Attachments (1)" });
        await waitFor(() => expect(itemsOf(dialog, "Widgets")).toEqual(["Untitled(.png)"]));
    });

    it("shows the format names when the number of formats gets keyboard focus", async () => {
        const { user } = renderAttachments(portfolioPack);

        await user.click(screen.getByRole("button", { name: "5 attachments. Show attachments" }));
        const dialog = await screen.findByRole("dialog", { name: "Attachments (5)" });
        const [formats] = await within(dialog).findAllByRole("button", { name: TWO_FORMATS });
        expect(screen.queryByText(FORMAT_NAMES)).not.toBeInTheDocument();

        await user.tab();

        expect(formats).toHaveFocus();
        expect(await screen.findByText(FORMAT_NAMES)).toBeInTheDocument();
    });

    it("closes only the format names on Escape when they were opened by hover", async () => {
        const { user } = renderAttachments(portfolioPack);

        await user.click(screen.getByRole("button", { name: "5 attachments. Show attachments" }));
        const dialog = await screen.findByRole("dialog", { name: "Attachments (5)" });
        const [formats] = await within(dialog).findAllByRole("button", { name: TWO_FORMATS });
        const close = within(dialog).getByRole("button", { name: "Close" });
        await waitFor(() => expect(close).toHaveFocus());
        await user.hover(formats);
        await screen.findByText(FORMAT_NAMES);

        await user.keyboard("{Escape}");

        await waitFor(() => expect(screen.queryByText(FORMAT_NAMES)).not.toBeInTheDocument());
        expect(dialog).toBeInTheDocument();
        expect(close).toHaveFocus();

        await user.keyboard("{Escape}");

        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });

    it("keeps Tab inside the list when it opens from a dialog that traps focus", async () => {
        render(
            <UiFocusTrap>
                <button type="button">Dialog control</button>
                <AutomationAttachments
                    automation={portfolioPack}
                    loadDashboardLayout={loaderOf(layoutWithoutTabs)}
                />
            </UiFocusTrap>,
            { wrapper },
        );
        const user = userEvent.setup();

        await user.click(screen.getByRole("button", { name: "5 attachments. Show attachments" }));
        const dialog = await screen.findByRole("dialog", { name: "Attachments (5)" });
        const [first, second] = await within(dialog).findAllByRole("button", { name: TWO_FORMATS });

        await user.tab();
        expect(first).toHaveFocus();
        await user.tab();
        expect(second).toHaveFocus();
        await user.tab();
        expect(within(dialog).getByRole("button", { name: "Close" })).toHaveFocus();
    });

    it("shows the format names when the number of formats is hovered", async () => {
        const { user } = renderAttachments(portfolioPack);

        await user.click(screen.getByRole("button", { name: "5 attachments. Show attachments" }));
        const dialog = await screen.findByRole("dialog", { name: "Attachments (5)" });
        const [formats] = await within(dialog).findAllByRole("button", { name: TWO_FORMATS });

        await user.hover(formats);

        expect(await screen.findByText(FORMAT_NAMES)).toBeInTheDocument();
    });

    it("closes the format names on the first Escape and the list on the second", async () => {
        const { user } = renderAttachments(portfolioPack);

        await user.click(screen.getByRole("button", { name: "5 attachments. Show attachments" }));
        const dialog = await screen.findByRole("dialog", { name: "Attachments (5)" });
        const [formats] = await within(dialog).findAllByRole("button", { name: TWO_FORMATS });
        await user.tab();
        await screen.findByText(FORMAT_NAMES);

        await user.keyboard("{Escape}");

        await waitFor(() => expect(screen.queryByText(FORMAT_NAMES)).not.toBeInTheDocument());
        expect(dialog).toBeInTheDocument();
        expect(formats).toHaveFocus();

        await user.keyboard("{Escape}");

        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });

    it("groups the widgets under the names of their tabs", async () => {
        const { user } = renderAttachments(portfolioPack, loaderOf(layoutWithTabs));

        await user.click(screen.getByRole("button", { name: "5 attachments. Show attachments" }));

        const dialog = await screen.findByRole("dialog", { name: "Attachments (5)" });
        await waitFor(() => expect(headings(dialog)).toEqual(["Dashboard", "Overview", "Regions"]));
        expect(itemsOf(dialog, "Regions")).toHaveLength(1);
    });

    it("names the group of a tab without a title as in the tab bar", async () => {
        const { user } = renderAttachments(portfolioPack, loaderOf(layoutWithUntitledTab));

        await user.click(screen.getByRole("button", { name: "5 attachments. Show attachments" }));

        const dialog = await screen.findByRole("dialog", { name: "Attachments (5)" });
        await waitFor(() => expect(headings(dialog)).toEqual(["Dashboard", "Overview", "Untitled tab"]));
        expect(itemsOf(dialog, "Untitled tab")).toHaveLength(1);
    });

    it("names the group of a tab with a blank title like item lines with a blank title", async () => {
        const { user } = renderAttachments(portfolioPack, loaderOf(layoutWithBlankTab));

        await user.click(screen.getByRole("button", { name: "5 attachments. Show attachments" }));

        const dialog = await screen.findByRole("dialog", { name: "Attachments (5)" });
        await waitFor(() => expect(headings(dialog)).toEqual(["Dashboard", "Overview", "Untitled tab"]));
        expect(itemsOf(dialog, "Untitled tab")).toHaveLength(1);
    });

    it("names the widget of a widget schedule", async () => {
        const { user } = renderAttachments(automation([widgetExport("w1", "Return vs benchmark", "PNG")]));

        await user.click(screen.getByRole("button", { name: "1 attachment. Show attachments" }));

        const dialog = await screen.findByRole("dialog", { name: "Attachments (1)" });
        await waitFor(() => expect(headings(dialog)).toEqual(["Widgets"]));
        expect(itemsOf(dialog, "Widgets")).toEqual(["Return vs benchmark(.png)"]);
    });

    it("lists the widgets by name when the dashboard cannot be read", async () => {
        const failingLoader = vi.fn<AttachmentsDashboardLayoutLoader>(() =>
            Promise.reject(new Error("gone")),
        );
        vi.spyOn(console, "error").mockImplementation(() => {});
        const { user } = renderAttachments(portfolioPack, failingLoader);

        await user.click(screen.getByRole("button", { name: "5 attachments. Show attachments" }));

        const dialog = await screen.findByRole("dialog", { name: "Attachments (5)" });
        await waitFor(() => expect(headings(dialog)).toEqual(["Dashboard", "Widgets"]));
        expect(itemsOf(dialog, "Widgets").map((text) => text?.split("(")[0])).toEqual([
            "Gap by sector",
            "Return vs benchmark",
        ]);
    });

    it("closes on Escape and returns focus to the count", async () => {
        const { user } = renderAttachments(dashboardSchedule);
        const count = screen.getByRole("button", { name: "1 attachment. Show attachments" });

        await user.click(count);
        await screen.findByRole("dialog", { name: "Attachments (1)" });
        await user.keyboard("{Escape}");

        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(count).toHaveFocus();
        expect(count).toHaveAttribute("aria-expanded", "false");
    });

    it("shows a plain count for a schedule with objects the user may not read", () => {
        renderAttachments(
            automation([dashboardExport("PDF")], {
                unavailable: [{ ref: idRef("vis", "insight"), type: "insight", reason: "forbidden" }],
            }),
        );

        expect(screen.getByText("1")).toBeInTheDocument();
        expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("renders nothing for a schedule without export definitions", () => {
        const { container } = render(
            <AutomationAttachments
                automation={automation([])}
                loadDashboardLayout={loaderOf(layoutWithoutTabs)}
            />,
            { wrapper },
        );

        expect(container).toBeEmptyDOMElement();
    });
});

describe("AutomationAttachments in the automations table", () => {
    const renderTable = () => {
        const onItemClick = vi.fn<(item: IAutomationMetadataObject) => void>();
        render(
            <UiAsyncTable<IAutomationMetadataObject>
                items={[dashboardSchedule]}
                totalItemsCount={1}
                columns={[
                    { key: "title", getTextContent: (item) => item.title },
                    {
                        renderButton: (item) => (
                            <AutomationAttachments
                                automation={item}
                                loadDashboardLayout={loaderOf(layoutWithoutTabs)}
                            />
                        ),
                    },
                ]}
                onItemClick={onItemClick}
            />,
            { wrapper },
        );
        return { user: userEvent.setup(), onItemClick, grid: screen.getByRole("grid") };
    };

    it("opens the list on a click without opening the schedule of that row", async () => {
        const { user, onItemClick } = renderTable();

        await user.click(screen.getByRole("button", { name: "1 attachment. Show attachments" }));
        await user.click(await screen.findByText("Portfolio overview"));
        await user.click(screen.getByRole("button", { name: "Close" }));

        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(onItemClick).not.toHaveBeenCalled();
    });

    it("returns focus to the table when the list closes", async () => {
        const { user, grid } = renderTable();

        await user.click(screen.getByRole("button", { name: "1 attachment. Show attachments" }));
        await screen.findByRole("dialog", { name: "Attachments (1)" });
        await user.keyboard("{Escape}");

        await waitFor(() => expect(grid).toHaveFocus());
    });

    it("opens the list from the keyboard and returns focus to the table", async () => {
        const { user, onItemClick, grid } = renderTable();

        await user.tab();
        await user.keyboard("{ArrowRight}{ArrowRight}{Enter}");
        await screen.findByRole("dialog", { name: "Attachments (1)" });
        await user.keyboard("{Escape}");

        await waitFor(() => expect(grid).toHaveFocus());
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(onItemClick).not.toHaveBeenCalled();
    });
});
